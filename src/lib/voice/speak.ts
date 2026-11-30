"use client";
/**
 * Read-back player. With a server voice engine (Sarvam or Gemini) the first two
 * lines are prefetched when the form turns green, and the rest are requested a
 * couple of lines ahead while playing — instant start, no gaps, and no paid
 * synthesis for lines that are never played. Without one, the
 * browser's voice for that language is used (falling back to Hindi, then English).
 */
import { getProviders, synthesize } from "../api";
import { getLanguage, type LangCode } from "@/core/i18n/languages";

export interface SpeakHandle {
  stop: () => void;
  done: Promise<void>;
}

const voiceCache = new Map<string, SpeechSynthesisVoice | null>();

function pickVoice(lang: LangCode): { voice: SpeechSynthesisVoice | null; lang: string } {
  if (typeof speechSynthesis === "undefined") return { voice: null, lang };
  if (voiceCache.has(lang)) return { voice: voiceCache.get(lang) ?? null, lang: voiceCache.get(lang)?.lang ?? lang };
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return { voice: null, lang };
  const want = getLanguage(lang).browserSpeech; // e.g. "ta-IN"
  const prefix = want.split("-")[0];
  const byPrefix = (p: string) => voices.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(p));
  const pick = (list: SpeechSynthesisVoice[]) => list.find((v) => /google/i.test(v.name)) ?? list[0] ?? null;
  const voice = pick(voices.filter((v) => v.lang === want)) ?? pick(byPrefix(prefix)) ?? pick(byPrefix("hi")) ?? pick(byPrefix("en-in")) ?? null;
  voiceCache.set(lang, voice);
  return { voice, lang: voice?.lang ?? want };
}

if (typeof window !== "undefined" && typeof speechSynthesis !== "undefined") {
  speechSynthesis.onvoiceschanged = () => voiceCache.clear();
}

/** Whether the browser has a voice for this language (else the fallback voice is used). */
export function hasBrowserVoice(lang: LangCode): boolean {
  if (typeof speechSynthesis === "undefined") return false;
  const prefix = getLanguage(lang).browserSpeech.split("-")[0];
  return speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(prefix));
}

function speakBrowser(text: string, lang: LangCode, rate: number, signal: { stopped: boolean }): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined" || signal.stopped) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    const { voice, lang: l } = pickVoice(lang);
    u.lang = l;
    u.rate = rate;
    if (voice) u.voice = voice;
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

/** Prefetch cache keyed by language + text, so audio is ready when the operator clicks Read back. */
const cache = new Map<string, Promise<Blob | null>>();
const MAX_CACHE = 120;
const keyOf = (lang: LangCode, text: string) => `${lang}|${text}`;

function fetchLine(lang: LangCode, text: string) {
  const k = keyOf(lang, text);
  if (!cache.has(k)) {
    if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value as string);
    cache.set(k, synthesize(text, lang));
  }
  return cache.get(k)!;
}

/** How many lines are synthesised ahead of time. Keeps paid voice usage to what is actually played. */
const PREFETCH_LINES = 2;
const LOOKAHEAD = 2;

/** Warms only the first lines (intro + first field) so Read back starts instantly; the rest stream on demand. */
export async function prefetchLines(lines: string[], lang: LangCode = "hi-IN", max = PREFETCH_LINES) {
  const p = await getProviders();
  if (p.tts === "browser") return;
  for (const l of lines.slice(0, max)) void fetchLine(lang, l);
}

export function speakLines(lines: string[], onLine?: (index: number) => void, lang: LangCode = "hi-IN", rate = 0.95): SpeakHandle {
  const signal: { stopped: boolean; audio?: HTMLAudioElement } = { stopped: false };
  const done = (async () => {
    const p = await getProviders();
    const server = p.tts !== "browser";
    for (let i = 0; i < lines.length; i++) {
      if (signal.stopped) break;
      // Pipeline: request this line and the next LOOKAHEAD lines only, while earlier ones play.
      if (server) for (let k = i; k <= Math.min(lines.length - 1, i + LOOKAHEAD); k++) void fetchLine(lang, lines[k]);
      onLine?.(i);
      const blob = server ? await fetchLine(lang, lines[i]) : null;
      if (blob) await playBlob(blob, signal);
      else await speakBrowser(lines[i], lang, rate, signal);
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
export function sayOnce(text: string, lang: LangCode = "hi-IN") {
  return speakLines([text], undefined, lang);
}
