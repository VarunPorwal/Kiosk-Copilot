"use client";
/**
 * Read-back player. With a Sarvam key every line is synthesised in parallel up
 * front (prefetch), so playback starts as soon as the first line is ready and
 * never pauses between lines. Without a key the browser's Hindi voice is used.
 */
import { getProviders, synthesize } from "../api";

export interface SpeakHandle {
  stop: () => void;
  done: Promise<void>;
}

let hindiVoice: SpeechSynthesisVoice | null | undefined;

function pickHindiVoice(): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === "undefined") return null;
  if (hindiVoice !== undefined && hindiVoice !== null) return hindiVoice;
  const voices = speechSynthesis.getVoices();
  hindiVoice =
    voices.find((v) => v.lang === "hi-IN" && /google/i.test(v.name)) ??
    voices.find((v) => v.lang === "hi-IN") ??
    voices.find((v) => v.lang.startsWith("hi")) ??
    null;
  return hindiVoice;
}

if (typeof window !== "undefined" && typeof speechSynthesis !== "undefined") {
  speechSynthesis.onvoiceschanged = () => {
    hindiVoice = undefined;
    pickHindiVoice();
  };
}

function speakBrowser(text: string, rate: number, signal: { stopped: boolean }): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined" || signal.stopped) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "hi-IN";
    u.rate = rate;
    const v = pickHindiVoice();
    if (v) u.voice = v;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

function playBlob(blob: Blob, signal: { stopped: boolean; audio?: HTMLAudioElement }): Promise<void> {
  return new Promise((resolve) => {
    if (signal.stopped) return resolve();
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    signal.audio = a;
    const end = () => {
      URL.revokeObjectURL(url);
      resolve();
    };
    a.onended = end;
    a.onerror = end;
    a.play().catch(end);
  });
}

/** Prefetch cache so audio is ready by the time the operator clicks Read back. */
const cache = new Map<string, Promise<Blob | null>>();

export async function prefetchLines(lines: string[]) {
  const p = await getProviders();
  if (p.tts !== "sarvam") return;
  for (const l of lines) if (!cache.has(l)) cache.set(l, synthesize(l));
}

export function speakLines(lines: string[], onLine?: (index: number) => void, rate = 0.95): SpeakHandle {
  const signal: { stopped: boolean; audio?: HTMLAudioElement } = { stopped: false };
  const done = (async () => {
    const p = await getProviders();
    const useSarvam = p.tts === "sarvam";
    if (useSarvam) for (const l of lines) if (!cache.has(l)) cache.set(l, synthesize(l));
    for (let i = 0; i < lines.length; i++) {
      if (signal.stopped) break;
      onLine?.(i);
      const blob = useSarvam ? await cache.get(lines[i]) : null;
      if (blob) await playBlob(blob, signal);
      else await speakBrowser(lines[i], rate, signal);
    }
    onLine?.(-1);
  })();
  return {
    stop: () => {
      signal.stopped = true;
      signal.audio?.pause();
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    },
    done,
  };
}

/** One short spoken prompt (gap-filling question). */
export function sayOnce(text: string) {
  return speakLines([text]);
}
