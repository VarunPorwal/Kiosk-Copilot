/**
 * Hindi text to speech via Sarvam for the read-back. Returns WAV audio.
 * Without a key the browser's speech synthesis is used instead.
 */
import { z } from "zod";
import { env, gate, gateResponse, keyNotSet } from "@/server/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  text: z.string().min(1).max(1500),
  language: z.string().default("hi-IN"),
});

export async function POST(req: Request) {
  if (!env.sarvamKey) return keyNotSet("Sarvam");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ code: "BAD_INPUT", message: "text is required" }, { status: 400 });
  const g = gate(req);
  if (!g.ok) return gateResponse(g);

  const res = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": env.sarvamKey, "content-type": "application/json" },
    body: JSON.stringify({
      text: parsed.data.text,
      target_language_code: parsed.data.language,
      speaker: env.sarvamTtsSpeaker,
      model: env.sarvamTtsModel,
      pace: 0.95,
    }),
    signal: AbortSignal.timeout(8000),
  }).catch((e: unknown) => e as Error);

  if (res instanceof Error) return Response.json({ code: "PROVIDER_DOWN", message: res.message }, { status: 502 });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return Response.json({ code: "PROVIDER_ERROR", message: `Sarvam ${res.status}`, detail: detail.slice(0, 300) }, { status: 502 });
  }
  const data = (await res.json()) as { audios?: string[] };
  const b64 = data.audios?.[0];
  if (!b64) return Response.json({ code: "PROVIDER_ERROR", message: "No audio returned" }, { status: 502 });
  return new Response(Buffer.from(b64, "base64"), {
    headers: { "content-type": "audio/wav", "cache-control": "private, max-age=600" },
  });
}
