/**
 * Gemini engine (REST). Every call walks an ordered model chain and moves to
 * the next model on 404 / 429 / 5xx / timeout, so a model under "high demand"
 * never stalls the counter.
 */
import "server-only";
import { env, textChain, type TextEngine } from "./providers";
import { callClaudeJson, ClaudeRefusal, type ClaudeFields } from "./claude";

const BASE = "https://generativelanguage.googleapis.com/v1beta/models/";
const RETRYABLE = new Set([404, 408, 429, 500, 502, 503, 504]);

type Json = Record<string, unknown>;

export class GeminiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

export interface GeminiResult {
  data: Json;
  model: string;
  ms: number;
}

export async function geminiGenerate(body: Json, opts: { models: string[]; timeoutMs?: number }): Promise<GeminiResult> {
  if (!env.geminiKey) throw new GeminiError("GEMINI_API_KEY not set");
  const started = Date.now();
  let lastErr = "no models configured";
  for (const model of opts.models) {
    try {
      const res = await fetch(`${BASE}${model}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": env.geminiKey, "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000),
      });
      if (res.ok) return { data: (await res.json()) as Json, model, ms: Date.now() - started };
      const detail = await res.text().catch(() => "");
      lastErr = `${model} ${res.status} ${detail.slice(0, 160)}`;
      if (!RETRYABLE.has(res.status)) throw new GeminiError(lastErr, res.status);
    } catch (e) {
      if (e instanceof GeminiError) throw e;
      lastErr = `${model} ${e instanceof Error ? e.message : "error"}`;
    }
  }
  throw new GeminiError(`All Gemini models failed: ${lastErr}`);
}

interface Candidate {
  content?: { parts?: { text?: string; inlineData?: { mimeType: string; data: string } }[] };
  finishReason?: string;
}

function firstParts(data: Json) {
  return ((data.candidates as Candidate[] | undefined)?.[0]?.content?.parts ?? []);
}

function textOf(data: Json): string {
  return firstParts(data)
    .map((p) => p.text ?? "")
    .join("")
    .trim();
}

/** Structured JSON output with a response schema. */
export async function geminiJson<T>(system: string, parts: Json[], responseSchema: Json, timeoutMs = 10_000): Promise<{ data: T; model: string; ms: number }> {
  const { data, model, ms } = await geminiGenerate(
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts }],
      generationConfig: { responseMimeType: "application/json", responseSchema, temperature: 0 },
    },
    { models: env.geminiTextModels, timeoutMs },
  );
  const text = textOf(data);
  try {
    return { data: JSON.parse(text) as T, model, ms };
  } catch {
    throw new GeminiError(`Invalid JSON from ${model}`);
  }
}

const TRANSCRIPT_SCHEMA = {
  type: "OBJECT",
  properties: { transcript: { type: "STRING" }, language: { type: "STRING" } },
  required: ["transcript", "language"],
};

/** Accurate final transcript of recorded speech, in the original script, plus detected language. */
export async function geminiTranscribe(audioB64: string, mime: string, languageHint: string): Promise<{ transcript: string; language: string; model: string; ms: number }> {
  const hint = languageHint && languageHint !== "auto" ? `The speaker most likely uses ${languageHint}, possibly mixed with English.` : "Detect the language; it is usually an Indian language, possibly mixed with English.";
  const { data, model, ms } = await geminiJson<{ transcript: string; language: string }>(
    `Transcribe speech recorded at an Indian government service counter. ${hint} First identify the spoken language, then write the transcript in THAT language's native script: Hindi/Marathi → Devanagari, Tamil → Tamil script, Bengali → Bengali script, Telugu → Telugu script, Gujarati → Gujarati script, Kannada → Kannada script, Malayalam → Malayalam script, Punjabi → Gurmukhi, Odia → Odia script. Never write a non-Hindi language in Devanagari. Keep English words as spoken and numbers as digits. Do not translate or summarise. language = BCP-47 code such as hi-IN, mr-IN, bn-IN, ta-IN, te-IN, gu-IN, kn-IN, ml-IN, pa-IN, od-IN, en-IN. If there is no speech, return an empty transcript.`,
    [{ inlineData: { mimeType: mime || "audio/webm", data: audioB64 } }, { text: "Transcribe this audio." }],
    TRANSCRIPT_SCHEMA,
    12_000,
  );
  return { transcript: (data.transcript ?? "").trim(), language: normalizeLang(data.language, languageHint === "auto" ? "hi-IN" : languageHint), model, ms };
}

/** "hi" / "hi-in" / "or-IN" → "hi-IN" / "od-IN" (the codes in src/core/i18n/languages.ts). */
export function normalizeLang(code: string | undefined | null, fallback = "hi-IN"): string {
  if (!code) return fallback;
  const c = code.trim().replace("_", "-");
  const base = c.split("-")[0].toLowerCase();
  if (base === "or" || base === "od") return "od-IN";
  if (!/^[a-z]{2}$/.test(base)) return fallback;
  return `${base}-IN`;
}

export const LANG_NAMES: Record<string, string> = {
  "hi-IN": "Hindi", "mr-IN": "Marathi", "bn-IN": "Bengali", "ta-IN": "Tamil", "te-IN": "Telugu", "gu-IN": "Gujarati",
  "kn-IN": "Kannada", "ml-IN": "Malayalam", "pa-IN": "Punjabi", "od-IN": "Odia", "or-IN": "Odia", "en-IN": "Indian English",
};

/** Wraps raw 16-bit mono PCM in a WAV header. */
export function pcmToWav(pcm: Buffer, rate = 24_000): Buffer {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write("WAVE", 8);
  h.write("fmt ", 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

/** Natural speech for the read-back, as a WAV buffer. */
export async function geminiSpeak(text: string, languageCode: string): Promise<{ wav: Buffer; model: string; ms: number }> {
  const { data, model, ms } = await geminiGenerate(
    {
      // TTS models speak the whole prompt, so send only the words to be read.
      contents: [{ parts: [{ text }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: env.geminiTtsVoice } } },
      },
    },
    { models: env.geminiTtsModels, timeoutMs: 15_000 },
  );
  const inline = firstParts(data).find((p) => p.inlineData)?.inlineData;
  if (!inline) throw new GeminiError(`No audio from ${model}`);
  const raw = Buffer.from(inline.data, "base64");
  if (/wav/i.test(inline.mimeType) || raw.subarray(0, 4).toString() === "RIFF") return { wav: raw, model, ms };
  const rate = Number(inline.mimeType.match(/rate=(\d+)/)?.[1] ?? 24_000);
  return { wav: pcmToWav(raw, rate), model, ms };
}

// ---------- Field extraction across engines (Claude → Gemini) ----------


const FIELDS_SCHEMA_GEMINI = {
  type: "OBJECT",
  properties: {
    language: { type: "STRING" },
    fields: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { key: { type: "STRING" }, value: { type: "STRING" }, confidence: { type: "NUMBER" } },
        required: ["key", "value", "confidence"],
      },
    },
    corrections: {
      type: "ARRAY",
      items: { type: "OBJECT", properties: { key: { type: "STRING" }, from: { type: "STRING" }, to: { type: "STRING" } }, required: ["key", "from", "to"] },
    },
  },
  required: ["language", "fields", "corrections"],
};

export interface FieldRun extends ClaudeFields {
  language?: string;
  engine: TextEngine;
  model: string;
  ms: number;
}

export class NoTextEngine extends Error {}

/** Runs field extraction on the configured engines in order, falling back on any failure. */
export async function runFieldExtraction(system: string, input: { text: string; image?: { data: string; mediaType: "image/jpeg" | "image/png" | "image/webp" } }): Promise<FieldRun> {
  const chain = textChain();
  if (!chain.length) throw new NoTextEngine("No text engine configured");
  const errors: string[] = [];
  for (const engine of chain) {
    try {
      if (engine === "claude") {
        const content = [
          ...(input.image ? [{ type: "image" as const, source: { type: "base64" as const, media_type: input.image.mediaType, data: input.image.data } }] : []),
          { type: "text" as const, text: input.text },
        ];
        const r = await callClaudeJson(`${system}\nAlso report nothing else; return fields and corrections only.`, content);
        return { ...r.data, engine, model: r.model, ms: r.ms };
      }
      const parts: Json[] = [...(input.image ? [{ inlineData: { mimeType: input.image.mediaType, data: input.image.data } }] : []), { text: input.text }];
      const r = await geminiJson<ClaudeFields & { language?: string }>(system, parts, FIELDS_SCHEMA_GEMINI, input.image ? 20_000 : 8_000);
      return { fields: r.data.fields ?? [], corrections: r.data.corrections ?? [], language: r.data.language ? normalizeLang(r.data.language) : undefined, engine, model: r.model, ms: r.ms };
    } catch (e) {
      if (e instanceof ClaudeRefusal && chain.length === 1) throw e;
      errors.push(`${engine}: ${e instanceof Error ? e.message : "error"}`);
    }
  }
  throw new GeminiError(errors.join(" | ").slice(0, 400));
}
