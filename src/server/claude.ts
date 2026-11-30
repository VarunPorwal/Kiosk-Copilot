/**
 * Claude calls for the refine pass (transcript -> fields) and document reading.
 * Structured outputs guarantee valid JSON; low effort keeps latency down;
 * server-side fallbacks re-run a declined request on a fallback model.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { env } from "./providers";

let client: Anthropic | null = null;
function getClient() {
  if (!client) client = new Anthropic({ apiKey: env.anthropicKey, timeout: 15_000, maxRetries: 1 });
  return client;
}

export const FIELDS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["fields", "corrections"],
  properties: {
    fields: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["key", "value", "confidence"],
        properties: {
          key: { type: "string" },
          value: { type: "string" },
          confidence: { type: "number" },
        },
      },
    },
    corrections: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["key", "from", "to"],
        properties: { key: { type: "string" }, from: { type: "string" }, to: { type: "string" } },
      },
    },
  },
} as const;

export interface ClaudeFields {
  fields: { key: string; value: string; confidence: number }[];
  corrections: { key: string; from: string; to: string }[];
}

export class ClaudeRefusal extends Error {}

export async function callClaudeJson(system: string, content: Anthropic.Beta.BetaContentBlockParam[]): Promise<{ data: ClaudeFields; ms: number; model: string }> {
  const started = Date.now();
  const response = await getClient().beta.messages.create({
    model: env.anthropicModel,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    output_config: {
      effort: "low",
      format: { type: "json_schema", schema: FIELDS_SCHEMA as unknown as Record<string, unknown> },
    },
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") throw new ClaudeRefusal("The model declined this request");
  const text = response.content.find((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")?.text ?? "{}";
  const data = JSON.parse(text) as ClaudeFields;
  return { data, ms: Date.now() - started, model: response.model };
}
