/**
 * Read-back voice in the applicant's language. Returns WAV audio.
 * Engines in order: Sarvam (bulbul) → Gemini TTS. Without keys the browser's
 * speech synthesis is used instead.
 */
import { z } from "zod";
import { env, gate, gateResponse, keyNotSet, speechChain } from "@/server/providers";
import { geminiSpeak } from "@/server/gemini";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  text: z.string().min(1).max(1500),
  language: z.string().default("hi-IN"),
});

async function sarvamTts(text: string, language: string): Promise<Buffer> {
  const res = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": env.sarvamKey, "content-type": "application/json" },
    body: JSON.stringify({
      text,
      target_language_code: language === "or-IN" ? "od-IN" : language,
      speaker: env.sarvamTtsSpeaker,
      model: env.sarvamTtsModel,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Sarvam ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`);
  const data = (await res.json()) as { audios?: string[] };
  const b64 = data.audios?.[0];
  if (!b64) throw new Error("Sarvam returned no audio");
  return Buffer.from(b64, "base64");
}

export async function POST(req: Request) {
  const chain = speechChain();
  if (!chain.length) return keyNotSet("Voice");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ code: "BAD_INPUT", message: "text is required" }, { status: 400 });
  const g = gate(req);
  if (!g.ok) return gateResponse(g);

  const { text, language } = parsed.data;
  const errors: string[] = [];
  for (const engine of chain) {
    try {
      const wav = engine === "sarvam" ? await sarvamTts(text, language) : (await geminiSpeak(text, language)).wav;
      return new Response(new Uint8Array(wav), {
        headers: { "content-type": "audio/wav", "cache-control": "private, max-age=600", "x-engine": engine },
      });
    } catch (e) {
      errors.push(`${engine}: ${e instanceof Error ? e.message : "error"}`);
    }
  }
  return Response.json({ code: "PROVIDER_ERROR", message: "All voice engines failed", detail: errors.join(" | ").slice(0, 400) }, { status: 502 });
}
