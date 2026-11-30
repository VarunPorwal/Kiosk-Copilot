/**
 * Accurate final transcript. The browser shows instant partial captions while
 * the applicant speaks; this route returns the accurate text and the detected
 * language. Engines in order: Sarvam (Indian-language specialist) → Gemini.
 * Audio is forwarded and never stored.
 */
import { env, gate, gateResponse, keyNotSet, speechChain } from "@/server/providers";
import { geminiTranscribe } from "@/server/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 6 * 1024 * 1024; // ~60 s of compressed audio

async function sarvamStt(audio: Blob, language: string) {
  const body = new FormData();
  body.append("file", audio, "speech.webm");
  body.append("model", env.sarvamSttModel);
  // Sarvam auto-detects with "unknown"; it uses od-IN for Odia like our language list.
  body.append("language_code", language === "auto" ? "unknown" : language === "or-IN" ? "od-IN" : language);
  const res = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": env.sarvamKey },
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Sarvam ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`);
  const data = (await res.json()) as { transcript?: string; language_code?: string | null };
  return { transcript: (data.transcript ?? "").trim(), language: data.language_code || (language === "auto" ? "" : language) };
}

export async function POST(req: Request) {
  const chain = speechChain();
  if (!chain.length) return keyNotSet("Speech");

  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) {
    return Response.json({ code: "BAD_INPUT", message: "No audio received" }, { status: 400 });
  }
  if (audio.size > MAX_BYTES) {
    return Response.json({ code: "TOO_LARGE", message: "Audio longer than 60 seconds" }, { status: 413 });
  }
  const language = String(form?.get("language") || "hi-IN");
  const g = gate(req);
  if (!g.ok) return gateResponse(g);

  const started = Date.now();
  const errors: string[] = [];
  for (const engine of chain) {
    try {
      if (engine === "sarvam") {
        const r = await sarvamStt(audio, language);
        return Response.json({ transcript: r.transcript, language: r.language || "hi-IN", ms: Date.now() - started, engine });
      }
      const b64 = Buffer.from(await audio.arrayBuffer()).toString("base64");
      const mime = (audio.type || "audio/webm").split(";")[0];
      const r = await geminiTranscribe(b64, mime, language);
      return Response.json({ transcript: r.transcript, language: r.language || "hi-IN", ms: Date.now() - started, engine, model: r.model });
    } catch (e) {
      errors.push(`${engine}: ${e instanceof Error ? e.message : "error"}`);
    }
  }
  return Response.json({ code: "PROVIDER_ERROR", message: "All speech engines failed", detail: errors.join(" | ").slice(0, 400) }, { status: 502 });
}
