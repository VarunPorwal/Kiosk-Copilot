/**
 * Document photo (passbook, marksheet, certificate) → fields.
 * Engines in order: Claude (if keyed) → Gemini.
 */
import { z } from "zod";
import { getRecipe } from "@/core/recipes";
import { gate, gateResponse, keyNotSet, textChain } from "@/server/providers";
import { NoTextEngine, runFieldExtraction } from "@/server/gemini";
import { ClaudeRefusal } from "@/server/claude";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  image: z.string().max(7_000_000), // base64 JPEG, compressed in the browser first
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]).default("image/jpeg"),
  docType: z.string().max(40),
  recipeId: z.string(),
});

export async function POST(req: Request) {
  if (!textChain().length) return keyNotSet("Gemini or Anthropic");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ code: "BAD_INPUT", message: "Invalid request" }, { status: 400 });
  const recipe = getRecipe(parsed.data.recipeId);
  if (!recipe) return Response.json({ code: "BAD_INPUT", message: "Unknown form" }, { status: 400 });
  const g = gate(req);
  if (!g.ok) return gateResponse(g);

  const keys = recipe.fields.map((f) => `- ${f.key}: ${f.label.en}`).join("\n");
  const system = [
    `You read an Indian ${parsed.data.docType} photo and extract fields for the "${recipe.title.en}" form.`,
    "The document may be in English or any Indian language. Copy values exactly as printed; romanise names in Latin Title Case.",
    "For a bank passbook, put the printed account holder name in accountHolderName.",
    "Dates as YYYY-MM-DD. Digits only for account numbers. Return only fields that are visible; never guess.",
    "confidence: 0.95 when crisp, 0.7 when partly blurred. language: BCP-47 code of the document's main language. corrections: always an empty list.",
    "Field keys:",
    keys,
  ].join("\n");

  try {
    const r = await runFieldExtraction(system, { text: "Extract the fields from this document.", image: { data: parsed.data.image, mediaType: parsed.data.mediaType } });
    const allowed = new Set(recipe.fields.map((f) => f.key));
    const fields = Object.fromEntries(
      r.fields.filter((f) => allowed.has(f.key) && String(f.value ?? "").trim()).map((f) => [f.key, { value: String(f.value).trim(), confidence: Number(f.confidence) || 0.7 }]),
    );
    return Response.json({ fields, ms: r.ms, engine: r.engine });
  } catch (e) {
    if (e instanceof ClaudeRefusal) return Response.json({ code: "REFUSED", message: e.message }, { status: 422 });
    if (e instanceof NoTextEngine) return keyNotSet("Gemini or Anthropic");
    return Response.json({ code: "PROVIDER_ERROR", message: e instanceof Error ? e.message : "Unknown error" }, { status: 502 });
  }
}
