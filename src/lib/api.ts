/**
 * Client for the server API. Every call has a hard timeout and returns null on
 * failure, so callers fall back to the built-in engines without blocking the UI.
 */
export interface Providers {
  stt: "sarvam" | "browser";
  tts: "sarvam" | "browser";
  extract: "claude" | "rules";
  vision: "claude" | "manual";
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

export async function transcribe(audio: Blob, language = "hi-IN"): Promise<{ transcript: string; ms: number } | null> {
  return withTimeout(6000, async (signal) => {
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
}

export async function refine(transcript: string, recipeId: string, vocabulary: string[], known: Record<string, string>): Promise<RefineResult | null> {
  return withTimeout(6000, async (signal) => {
    const r = await fetch("/api/extract", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ transcript, recipeId, vocabulary, known }),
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

export async function synthesize(text: string): Promise<Blob | null> {
  return withTimeout(6000, async (signal) => {
    const r = await fetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
      signal,
    });
    if (!r.ok) return null;
    return r.blob();
  });
}
