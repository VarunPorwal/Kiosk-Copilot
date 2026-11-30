/**
 * Server-side provider configuration. Keys come only from environment
 * variables, are never sent to the browser, and every capability has a
 * no-key fallback that runs in the browser.
 */
import "server-only";

function list(v: string | undefined, fallback: string): string[] {
  return (v?.trim() || fallback)
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

export const env = {
  sarvamKey: process.env.SARVAM_API_KEY?.trim() || "",
  anthropicKey: process.env.ANTHROPIC_API_KEY?.trim() || "",
  anthropicModel: process.env.ANTHROPIC_MODEL?.trim() || "claude-opus-5-5",
  sarvamSttModel: process.env.SARVAM_STT_MODEL?.trim() || "saarika:v2.5",
  sarvamTtsModel: process.env.SARVAM_TTS_MODEL?.trim() || "bulbul:v3",
  sarvamTtsSpeaker: process.env.SARVAM_TTS_SPEAKER?.trim() || "priya",
  geminiKey: process.env.GEMINI_API_KEY?.trim() || "",
  geminiTextModels: list(process.env.GEMINI_TEXT_MODELS, "gemini-3.5-flash-lite,gemini-flash-lite-latest,gemini-3.1-flash-lite,gemini-flash-latest"),
  geminiTtsModels: list(process.env.GEMINI_TTS_MODELS, "gemini-3.8-flash-tts,gemini-3.8-flash-lite-tts,gemini-3.1-flash-tts-preview"),
  geminiTtsVoice: process.env.GEMINI_TTS_VOICE?.trim() || "Kore",
  dailyRequestCap: Number(process.env.DAILY_REQUEST_CAP || 2000),
  perIpPerMinute: Number(process.env.PER_IP_PER_MINUTE || 40),
};

export type SpeechEngine = "sarvam" | "gemini";
export type TextEngine = "claude" | "gemini";

export interface ProviderStatus {
  stt: SpeechEngine | "browser";
  tts: SpeechEngine | "browser";
  extract: TextEngine | "rules";
  vision: TextEngine | "manual";
  capReached: boolean;
}

/** Speech engines in priority order: Sarvam first (Indian-language specialist), Gemini as fallback. */
export function speechChain(): SpeechEngine[] {
  return [env.sarvamKey ? "sarvam" : null, env.geminiKey ? "gemini" : null].filter(Boolean) as SpeechEngine[];
}

/** Text/vision engines in priority order: Claude first if keyed, then Gemini. */
export function textChain(): TextEngine[] {
  return [env.anthropicKey ? "claude" : null, env.geminiKey ? "gemini" : null].filter(Boolean) as TextEngine[];
}

export function providerStatus(): ProviderStatus {
  const cap = capReached();
  const s = speechChain()[0];
  const t = textChain()[0];
  return {
    stt: s && !cap ? s : "browser",
    tts: s && !cap ? s : "browser",
    extract: t && !cap ? t : "rules",
    vision: t && !cap ? t : "manual",
    capReached: cap,
  };
}

// ---- Rate limiting and daily spend cap (in memory; one container) ----

const hits = new Map<string, number[]>();
let day = new Date().toDateString();
let dayCount = 0;

function rollDay() {
  const today = new Date().toDateString();
  if (today !== day) {
    day = today;
    dayCount = 0;
  }
}

export function capReached(): boolean {
  rollDay();
  return dayCount >= env.dailyRequestCap;
}

export type Gate = { ok: true } | { ok: false; status: number; code: string; message: string };

/** Call before any paid provider request. */
export function gate(req: Request): Gate {
  rollDay();
  if (dayCount >= env.dailyRequestCap) {
    return { ok: false, status: 429, code: "DAILY_CAP", message: "Daily limit reached — using the built-in engine." };
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= env.perIpPerMinute) {
    return { ok: false, status: 429, code: "RATE_LIMIT", message: "Too many requests — slow down for a minute." };
  }
  recent.push(now);
  hits.set(ip, recent);
  dayCount++;
  return { ok: true };
}

export function keyNotSet(provider: string) {
  return Response.json(
    { code: "KEY_NOT_SET", message: `${provider} key not set — using the built-in engine.` },
    { status: 501 },
  );
}

export function gateResponse(g: Exclude<Gate, { ok: true }>) {
  return Response.json({ code: g.code, message: g.message }, { status: g.status });
}
