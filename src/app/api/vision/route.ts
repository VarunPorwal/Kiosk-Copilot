/**
 * Document photo (passbook, marksheet, certificate) -> fields with Claude vision.
 */
import { z } from "zod";
import { getRecipe } from "@/core/recipes";
import { env, gate, gateResponse, keyNotSet } from "@/server/providers";
import { callClaudeJson, ClaudeRefusal } from "@/server/claude";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  image: z.string().max(7_000_000), // base64 JPEG, compressed in the browser first
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]).default("image/jpeg"),
  docType: z.string().max(40),
  recipeId: z.string(),
});

export async function POST(req: Request) {
  if (!env.anthropicKey) return keyNotSet("Anthropic");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ code: "BAD_INPUT", message: "Invalid request" }, { status: 400 });
  const recipe = getRecipe(parsed.data.recipeId);
  if (!recipe) return Response.json({ code: "BAD_INPUT", message: "Unknown form" }, { status: 400 });
  const g = gate(req);
  if (!g.ok) return gateResponse(g);

  const keys = recipe.fields.map((f) => `- ${f.key}: ${f.label.en}`).join("\n");
  const system = [
    `You read an Indian ${parsed.data.docType} photo and extract fields for the "${recipe.title.en}" form.`,
    "Copy values exactly as printed. For a bank passbook, put the printed account holder name in accountHolderName.",
    "Dates as YYYY-MM-DD. Digits only for account numbers. Return only fields that are visible; never guess.",
    "confidence: 0.95 when crisp, 0.7 when partly blurred.",
    "Field keys:",
    keys,
  ].join("\n");

  try {
    const { data, ms } = await callClaudeJson(system, [
      { type: "image", source: { type: "base64", media_type: parsed.data.mediaType, data: parsed.data.image } },
      { type: "text", text: "Extract the fields from this document." },
    ]);
    const allowed = new Set(recipe.fields.map((f) => f.key));
    const fields = Object.fromEntries(data.fields.filter((f) => allowed.has(f.key) && f.value.trim()).map((f) => [f.key, { value: f.value.trim(), confidence: f.confidence }]));
    return Response.json({ fields, ms });
  } catch (e) {
    if (e instanceof ClaudeRefusal) return Response.json({ code: "REFUSED", message: e.message }, { status: 422 });
    return Response.json({ code: "PROVIDER_ERROR", message: e instanceof Error ? e.message : "Unknown error" }, { status: 502 });
  }
}
