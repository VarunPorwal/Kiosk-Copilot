/**
 * Client for the server API. Every call has a hard timeout and returns null on
 * failure, so callers fall back to the built-in engines without blocking the UI.
 */
export interface Providers {
  stt: "gemini" | "sarvam" | "browser";
  tts: "gemini" | "sarvam" | "browser";
  extract: "gemini" | "claude" | "rules";
  vision: "gemini" | "claude" | "manual";
  capReached: boolean;
}

const FALLBACK: Providers = { stt: "browser", tts: "browser", extract: "rules", vision: "manual", capReached: false };

let healthPromise: Promise<Providers> | null = null;

export function getProviders(force = false): Promise<Providers> {
  if (!healthPromise || force) {
    healthPromise = fetch("/api/health", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j?.providers as Providers) ?? FALLBACK)
      .catch(() => FALLBACK);
  }
  return healthPromise;
}

async function withTimeout<T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await run(ctrl.signal);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Display name of a provider for badges and toasts. */
export function engineName(p: string): string {
  return ({ gemini: "Gemini", sarvam: "Sarvam", claude: "Claude", browser: "Browser", rules: "Rules", manual: "Manual" } as Record<string, string>)[p] ?? p;
}

/** language may be "auto": the server detects it and returns the detected code. */
export async function transcribe(audio: Blob, language = "hi-IN"): Promise<{ transcript: string; ms: number; language?: string; engine?: string } | null> {
  return withTimeout(9000, async (signal) => {
    const fd = new FormData();
    fd.append("audio", audio, "speech.webm");
    fd.append("language", language);
    const r = await fetch("/api/stt", { method: "POST", body: fd, signal });
    if (!r.ok) return null;
    return r.json();
  });
}

export interface RefineResult {
  fields: Record<string, { value: string; confidence: number }>;
  corrections: { key: string; from: string; to: string }[];
  ms: number;
  language?: string;
  engine?: string;
}

export async function refine(transcript: string, recipeId: string, vocabulary: string[], known: Record<string, string>, language?: string): Promise<RefineResult | null> {
  return withTimeout(8000, async (signal) => {
    const r = await fetch("/api/extract", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ transcript, recipeId, vocabulary, known, language }),
      signal,
    });
    if (!r.ok) return null;
    return r.json();
  });
}

export async function readDocument(imageB64: string, docType: string, recipeId: string): Promise<RefineResult | null> {
  return withTimeout(20000, async (signal) => {
    const r = await fetch("/api/vision", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ image: imageB64, mediaType: "image/jpeg", docType, recipeId }),
      signal,
    });
    if (!r.ok) return null;
    return r.json();
  });
}

export async function synthesize(text: string, language = "hi-IN"): Promise<Blob | null> {
  return withTimeout(9000, async (signal) => {
    const r = await fetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, language }),
      signal,
    });
    if (!r.ok) return null;
    return r.blob();
  });
}
