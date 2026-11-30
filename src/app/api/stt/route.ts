/**
 * Speech to text via Sarvam (Hindi and code-mixed Hinglish).
 * The browser shows instant partial captions from the Web Speech API while
 * the applicant speaks; this route returns the accurate final transcript.
 * Audio is forwarded and never stored.
 */
import { env, gate, gateResponse, keyNotSet } from "@/server/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 6 * 1024 * 1024; // ~60 s of compressed audio

export async function POST(req: Request) {
  if (!env.sarvamKey) return keyNotSet("Sarvam");
  const g = gate(req);
  if (!g.ok) return gateResponse(g);

  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return Response.json({ code: "BAD_INPUT", message: "No audio received" }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) {
    return Response.json({ code: "TOO_LARGE", message: "Audio longer than 60 seconds" }, { status: 413 });
  }
  const language = String(form?.get("language") || "hi-IN");

  const body = new FormData();
  body.append("file", audio, "speech.webm");
  body.append("model", env.sarvamSttModel);
  body.append("language_code", language);

  const started = Date.now();
  const res = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": env.sarvamKey },
    body,
    signal: AbortSignal.timeout(8000),
  }).catch((e: unknown) => e as Error);

  if (res instanceof Error) {
    return Response.json({ code: "PROVIDER_DOWN", message: res.message }, { status: 502 });
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return Response.json({ code: "PROVIDER_ERROR", message: `Sarvam ${res.status}`, detail: detail.slice(0, 300) }, { status: 502 });
  }
  const data = (await res.json()) as { transcript?: string; language_code?: string };
  return Response.json({ transcript: data.transcript ?? "", language: data.language_code ?? language, ms: Date.now() - started, engine: "sarvam" });
}
