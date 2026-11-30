"use client";
/**
 * The voice engine.
 *
 * Speed design:
 *  - Browser speech recognition streams partial captions in ~100 ms; the
 *    caller runs the instant extractor on every partial, so fields fill while
 *    the applicant is still speaking.
 *  - In parallel, the raw audio is recorded. When a Sarvam key is set, the
 *    audio is sent once on stop for an accurate final transcript.
 *  - A Web Audio analyser drives the waveform at 60 fps from real mic levels.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { getProviders, transcribe } from "../api";

export type VoiceState = "idle" | "starting" | "listening" | "understanding" | "error";

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function voiceSupport() {
  return {
    recognition: !!getRecognitionCtor(),
    mic: typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia,
  };
}

export interface VoiceResult {
  transcript: string;
  engine: "gemini" | "sarvam" | "browser";
  ms: number;
  /** Language detected by the server engine (BCP-47), when it reports one. */
  language?: string;
  /** The recorded audio of this utterance (when MediaRecorder is available). */
  audio?: Blob;
}

export interface UseVoiceOptions {
  /** Browser speech-recognition language (e.g. "ta-IN"). */
  lang?: string;
  /** Language sent to the server speech engine; "auto" lets it detect. Defaults to `lang`. */
  sttLanguage?: string;
  /** Called with the running transcript (final + interim) on every update. */
  onPartial?: (text: string) => void;
  /** Called once with the best final transcript. */
  onFinal?: (r: VoiceResult) => void;
}

const ERROR_TEXT: Record<string, string> = {
  "not-allowed": "माइक की अनुमति नहीं मिली — ब्राउज़र में माइक allow करें",
  "audio-capture": "कोई माइक नहीं मिला — माइक लगाकर फिर कोशिश करें",
  network: "इंटरनेट धीमा है — फिर से बोलें",
  "no-speech": "कुछ सुनाई नहीं दिया — फिर से बोलें",
};

export function useVoice({ lang = "hi-IN", sttLanguage, onPartial, onFinal }: UseVoiceOptions = {}) {
  const [state, setState] = useState<VoiceState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const levelRef = useRef<Uint8Array | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const finalRef = useRef("");
  const interimRef = useRef("");
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stoppingRef = useRef(false);
  const cbRef = useRef({ onPartial, onFinal });
  cbRef.current = { onPartial, onFinal };

  const cleanupAudio = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    analyserRef.current = null;
    void ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
  }, []);

  useEffect(() => () => {
    recRef.current?.abort();
    cleanupAudio();
  }, [cleanupAudio]);

  /** Fills levelRef with the current frequency data; called by the waveform each frame. */
  const readLevels = useCallback((): Uint8Array | null => {
    const a = analyserRef.current;
    if (!a) return null;
    if (!levelRef.current || levelRef.current.length !== a.frequencyBinCount) levelRef.current = new Uint8Array(a.frequencyBinCount);
    a.getByteFrequencyData(levelRef.current as Uint8Array<ArrayBuffer>);
    return levelRef.current;
  }, []);

  const finish = useCallback(async () => {
    const browserText = `${finalRef.current} ${interimRef.current}`.trim();
    const providers = await getProviders();
    const chunks = chunksRef.current;
    chunksRef.current = [];
    const blob = chunks.length ? new Blob(chunks, { type: chunks[0].type || "audio/webm" }) : undefined;
    if (providers.stt !== "browser" && blob) {
      setState("understanding");
      const t0 = performance.now();
      const res = await transcribe(blob, sttLanguage ?? lang);
      if (res?.transcript) {
        cbRef.current.onFinal?.({ transcript: res.transcript, engine: providers.stt, ms: Math.round(performance.now() - t0), language: res.language, audio: blob });
        setState("idle");
        return;
      }
    }
    cbRef.current.onFinal?.({ transcript: browserText, engine: "browser", ms: 0, audio: blob });
    setState("idle");
  }, [lang, sttLanguage]);

  const start = useCallback(async () => {
    if (state === "listening" || state === "starting") return;
    setError(null);
    setState("starting");
    finalRef.current = "";
    interimRef.current = "";
    chunksRef.current = [];
    stoppingRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      streamRef.current = stream;
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      ctxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.6;
      src.connect(analyser);
      analyserRef.current = analyser;

      if (typeof MediaRecorder !== "undefined") {
        const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((m) => MediaRecorder.isTypeSupported?.(m));
        const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
        rec.start(250);
        recorderRef.current = rec;
      }
    } catch (e) {
      const name = e instanceof DOMException ? e.name : "";
      setError(name === "NotAllowedError" ? ERROR_TEXT["not-allowed"] : ERROR_TEXT["audio-capture"]);
      setState("error");
      cleanupAudio();
      return;
    }

    const Ctor = getRecognitionCtor();
    if (Ctor) {
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) finalRef.current = `${finalRef.current} ${r[0].transcript}`.trim();
          else interim += r[0].transcript;
        }
        interimRef.current = interim;
        cbRef.current.onPartial?.(`${finalRef.current} ${interim}`.trim());
      };
      rec.onerror = (e) => {
        if (e.error === "aborted" || e.error === "no-speech") return;
        setError(ERROR_TEXT[e.error] ?? `आवाज़ पहचान में दिक्कत (${e.error})`);
      };
      rec.onend = () => {
        // Chrome ends recognition on silence; restart while the operator is still holding.
        if (!stoppingRef.current && recRef.current === rec) {
          try {
            rec.start();
          } catch {}
        }
      };
      try {
        rec.start();
      } catch {}
      recRef.current = rec;
    }

    startedAtRef.current = Date.now();
    setElapsed(0);
    timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000)), 250);
    setState("listening");
  }, [state, lang, cleanupAudio]);

  const stop = useCallback(async () => {
    if (state !== "listening") return;
    stoppingRef.current = true;
    setState("understanding");
    const rec = recRef.current;
    recRef.current = null;
    // Give the recogniser a moment to deliver its last final result.
    await new Promise<void>((resolve) => {
      if (!rec) return resolve();
      const done = () => resolve();
      rec.onend = done;
      try {
        rec.stop();
      } catch {
        resolve();
      }
      setTimeout(done, 600);
    });
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== "inactive") {
      await new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
        recorder.stop();
        setTimeout(resolve, 400);
      });
    }
    cleanupAudio();
    await finish();
  }, [state, cleanupAudio, finish]);

  const cancel = useCallback(() => {
    stoppingRef.current = true;
    recRef.current?.abort();
    recRef.current = null;
    recorderRef.current?.state !== "inactive" && recorderRef.current?.stop();
    recorderRef.current = null;
    chunksRef.current = [];
    cleanupAudio();
    setState("idle");
  }, [cleanupAudio]);

  return { state, error, elapsed, start, stop, cancel, readLevels, clearError: () => setError(null) };
}
