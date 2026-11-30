/**
 * Server-side provider configuration. Keys come only from environment
 * variables, are never sent to the browser, and every capability has a
 * no-key fallback that runs in the browser.
 */
import "server-only";

export const env = {
  sarvamKey: process.env.SARVAM_API_KEY?.trim() || "",
  anthropicKey: process.env.ANTHROPIC_API_KEY?.trim() || "",
  anthropicModel: process.env.ANTHROPIC_MODEL?.trim() || "claude-opus-5-5",
  sarvamSttModel: process.env.SARVAM_STT_MODEL?.trim() || "saarika:v2.5",
  sarvamTtsModel: process.env.SARVAM_TTS_MODEL?.trim() || "bulbul:v2",
  sarvamTtsSpeaker: process.env.SARVAM_TTS_SPEAKER?.trim() || "anushka",
  dailyRequestCap: Number(process.env.DAILY_REQUEST_CAP || 2000),
  perIpPerMinute: Number(process.env.PER_IP_PER_MINUTE || 40),
};

export interface ProviderStatus {
  stt: "sarvam" | "browser";
  tts: "sarvam" | "browser";
  extract: "claude" | "rules";
  vision: "claude" | "manual";
  capReached: boolean;
}

export function providerStatus(): ProviderStatus {
  const cap = capReached();
  return {
    stt: env.sarvamKey && !cap ? "sarvam" : "browser",
    tts: env.sarvamKey && !cap ? "sarvam" : "browser",
    extract: env.anthropicKey && !cap ? "claude" : "rules",
    vision: env.anthropicKey && !cap ? "claude" : "manual",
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
