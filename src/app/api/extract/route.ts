/**
 * Refine pass: transcript -> verified form fields with Claude.
 * The browser has already filled fields from the instant rule-based pass;
 * this only upgrades them, so the UI never waits on it.
 */
import { z } from "zod";
import { getRecipe } from "@/core/recipes";
import { env, gate, gateResponse, keyNotSet } from "@/server/providers";
import { callClaudeJson, ClaudeRefusal } from "@/server/claude";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  transcript: z.string().min(1).max(4000),
  recipeId: z.string(),
  vocabulary: z.array(z.string().max(60)).max(200).default([]),
  known: z.record(z.string(), z.string()).default({}),
});

function systemPrompt(recipeTitle: string, fieldLines: string, vocabulary: string[]) {
  return [
    `You extract form fields for an Indian government application ("${recipeTitle}") from what an applicant said at a service kiosk.`,
    "The speech is Hindi, Hinglish or a regional dialect, transcribed by speech recognition, so expect misheard words.",
    "Rules:",
    "- Return only fields the applicant actually stated. Never guess or invent a value.",
    "- If the speaker corrects themself (\"1958, nahi nahi, 1956\"), keep the corrected value and list the change in corrections.",
    "- Names: Latin script, Title Case, spelt the way Indian government forms usually spell them (Kamla, Mohammad, Verma).",
    "- Also return nameHi / fatherNameHi in Devanagari when a name was spoken.",
    "- Dates: YYYY-MM-DD, or just YYYY when only the year is known. Money: plain integer rupees per year (convert monthly x12).",
    "- Mobile: 10 digits. Account number: digits only. IFSC: uppercase, 11 characters. Gender: M, F or T. Category: GEN, OBC, SC or ST.",
    "- confidence: 0.95 when clearly stated, 0.7 when partly unclear, 0.5 when inferred from context.",
    vocabulary.length ? `Local words the operator has taught (prefer these spellings): ${vocabulary.join(", ")}` : "",
    "Field keys you may return:",
    fieldLines,
    "- nameHi: applicant name in Devanagari\n- fatherNameHi: father/husband name in Devanagari",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function POST(req: Request) {
  if (!env.anthropicKey) return keyNotSet("Anthropic");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ code: "BAD_INPUT", message: "Invalid request" }, { status: 400 });
  const recipe = getRecipe(parsed.data.recipeId);
  if (!recipe) return Response.json({ code: "BAD_INPUT", message: "Unknown form" }, { status: 400 });
  const g = gate(req);
  if (!g.ok) return gateResponse(g);

  const fieldLines = recipe.fields
    .map((f) => `- ${f.key}: ${f.label.en}${f.options ? ` (one of ${f.options.map((o) => o.value).join(", ")})` : ""}`)
    .join("\n");
  const knownLines = Object.entries(parsed.data.known)
    .map(([k, v]) => `${k} = ${v}`)
    .join("\n");

  try {
    const { data, ms, model } = await callClaudeJson(systemPrompt(recipe.title.en, fieldLines, parsed.data.vocabulary), [
      {
        type: "text",
        text: `${knownLines ? `Already known (do not repeat unless the speaker changes them):\n${knownLines}\n\n` : ""}Transcript:\n${parsed.data.transcript}`,
      },
    ]);
    const allowed = new Set([...recipe.fields.map((f) => f.key), "nameHi", "fatherNameHi"]);
    const fields = Object.fromEntries(
      data.fields
        .filter((f) => allowed.has(f.key) && f.value.trim())
        .map((f) => [f.key, { value: f.value.trim(), confidence: Math.max(0, Math.min(1, f.confidence)) }]),
    );
    return Response.json({ fields, corrections: data.corrections, engine: "llm", model, ms });
  } catch (e) {
    if (e instanceof ClaudeRefusal) return Response.json({ code: "REFUSED", message: e.message }, { status: 422 });
    const message = e instanceof Error ? e.message : "Unknown error";
    return Response.json({ code: "PROVIDER_ERROR", message }, { status: 502 });
  }
}
