/**
 * Refine pass: transcript in any of 11 Indian languages → verified form fields.
 * The browser has already filled fields from the instant rule-based pass; this
 * only upgrades them, so the UI never waits on it.
 * Engines in order: Claude (if keyed) → Gemini.
 */
import { z } from "zod";
import { getRecipe } from "@/core/recipes";
import { LANGUAGES } from "@/core/i18n/languages";
import { gate, gateResponse, keyNotSet, textChain } from "@/server/providers";
import { NoTextEngine, runFieldExtraction } from "@/server/gemini";
import { ClaudeRefusal } from "@/server/claude";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  transcript: z.string().min(1).max(4000),
  recipeId: z.string(),
  vocabulary: z.array(z.string().max(60)).max(200).default([]),
  known: z.record(z.string(), z.string()).default({}),
  language: z.string().max(10).optional(),
});

const LANG_LIST = LANGUAGES.map((l) => `${l.english} (${l.code})`).join(", ");

function systemPrompt(recipeTitle: string, fieldLines: string, vocabulary: string[], language?: string) {
  return [
    `You extract form fields for an Indian government application ("${recipeTitle}") from what an applicant said at a service kiosk.`,
    `The speech can be in any of: ${LANG_LIST} — often mixed with English words (Hinglish, Tanglish, etc.) — transcribed by speech recognition, so expect misheard words.`,
    language && language !== "auto" ? `The operator expects ${language}, but trust the transcript's actual language.` : "",
    "The transcript is usually a conversation at the counter: the operator asks for one detail at a time (\"naam?\", \"date of birth?\", \"mobile number?\") and the applicant answers right after. Assign each answer to the field the operator just asked about. Never put the operator's question words into a value.",
    "Rules:",
    "- Return only fields the applicant actually stated. Never guess or invent a value.",
    "- If the speaker corrects themself (\"1958, nahi nahi, 1956\" or the same in any language), keep the corrected value and list the change in corrections. corrections is ONLY for such spoken self-corrections — never for converting words to digits or reformatting; usually it is an empty list.",
    "- Names: romanised in Latin script, Title Case, spelt the way Indian government forms usually spell them (Kamla, Mohammad, Verma, Murugan, Selvam).",
    "- Also return nameHi and fatherNameHi: the same names copied exactly as written in the transcript, in the transcript's own script (Bengali speech → Bengali script, Tamil speech → Tamil script). Never transliterate them into Devanagari. Omit them only if the transcript itself is in Latin script.",
    "- Spoken numbers in any language (pachchees hazaar, அறுபதாயிரம், পঞ্চাশ হাজার, एक लाख) become digits.",
    "- Dates: YYYY-MM-DD, or just YYYY when only the year is known. Money: plain integer rupees per year (convert monthly x12).",
    "- Mobile: 10 digits. Account number: digits only. IFSC: uppercase, 11 characters. Gender: M, F or T. Category: GEN, OBC, SC or ST.",
    "- confidence: 0.95 when clearly stated, 0.7 when partly unclear, 0.5 when inferred from context.",
    "- language: the BCP-47 code of the transcript's main language (hi-IN, mr-IN, bn-IN, ta-IN, te-IN, gu-IN, kn-IN, ml-IN, pa-IN, od-IN, en-IN).",
    vocabulary.length ? `Local words the operator has taught (prefer these spellings): ${vocabulary.join(", ")}` : "",
    "Field keys you may return:",
    fieldLines,
    "- nameHi: applicant name in the original script\n- fatherNameHi: father/husband name in the original script",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function POST(req: Request) {
  if (!textChain().length) return keyNotSet("Gemini or Anthropic");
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
    const r = await runFieldExtraction(systemPrompt(recipe.title.en, fieldLines, parsed.data.vocabulary, parsed.data.language), {
      text: `${knownLines ? `Already known (do not repeat unless the speaker changes them):\n${knownLines}\n\n` : ""}Transcript:\n${parsed.data.transcript}`,
    });
    const allowed = new Set([...recipe.fields.map((f) => f.key), "nameHi", "fatherNameHi"]);
    const fields = Object.fromEntries(
      r.fields
        .filter((f) => allowed.has(f.key) && String(f.value ?? "").trim())
        .map((f) => [f.key, { value: String(f.value).trim(), confidence: Math.max(0, Math.min(1, Number(f.confidence) || 0.7)) }]),
    );
    return Response.json({ fields, corrections: r.corrections ?? [], language: r.language ?? (parsed.data.language && parsed.data.language !== "auto" ? parsed.data.language : null), engine: r.engine, model: r.model, ms: r.ms });
  } catch (e) {
    if (e instanceof ClaudeRefusal) return Response.json({ code: "REFUSED", message: e.message }, { status: 422 });
    if (e instanceof NoTextEngine) return keyNotSet("Gemini or Anthropic");
    return Response.json({ code: "PROVIDER_ERROR", message: e instanceof Error ? e.message : "Unknown error" }, { status: 502 });
  }
}
