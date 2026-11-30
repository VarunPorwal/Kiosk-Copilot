/**
 * Accuracy eval for the no-key (rule-based) engine.
 * Run: npm run eval  → prints a table and writes docs/eval.md.
 * Fixtures are transcripts (no audio): this measures understanding, not speech recognition.
 */
import { test } from "vitest";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { extractFields } from "../src/core/extractor/hinglish";
import { compareNames } from "../src/core/rules/names";
import { getLanguage } from "../src/core/i18n/languages";

interface Case {
  lang: string;
  note: string;
  text: string;
  expect: Record<string, string>;
}
interface NameCase {
  a: string;
  b: string;
  expect: "same" | "variant" | "different";
}

const root = resolve(__dirname, "..");
const cases = JSON.parse(readFileSync(resolve(root, "eval/fixtures/extraction.json"), "utf8")) as Case[];
const names = JSON.parse(readFileSync(resolve(root, "eval/fixtures/names.json"), "utf8")) as NameCase[];
const norm = (v: string) => v.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();

test("eval", () => {
  const byLang = new Map<string, { utterances: number; fields: number; correct: number; misses: string[] }>();
  for (const c of cases) {
    const got = extractFields(c.text).fields;
    const row = byLang.get(c.lang) ?? { utterances: 0, fields: 0, correct: 0, misses: [] };
    row.utterances++;
    for (const [k, want] of Object.entries(c.expect)) {
      row.fields++;
      const have = got[k]?.value;
      if (have !== undefined && norm(have) === norm(want)) row.correct++;
      else row.misses.push(`${c.note} · ${k}: expected "${want}", got "${have ?? "—"}"`);
    }
    byLang.set(c.lang, row);
  }

  let nameCorrect = 0;
  const nameMisses: string[] = [];
  for (const n of names) {
    const r = compareNames(n.a, n.b);
    if (r.match === n.expect) nameCorrect++;
    else nameMisses.push(`"${n.a}" vs "${n.b}": expected ${n.expect}, got ${r.match}`);
  }

  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
  const rows = [...byLang.entries()].map(([lang, r]) => `| ${getLanguage(lang).english} | ${r.utterances} | ${r.fields} | ${r.correct} | ${pct(r.correct, r.fields)} |`);
  const total = [...byLang.values()].reduce((a, r) => ({ u: a.u + r.utterances, f: a.f + r.fields, c: a.c + r.correct }), { u: 0, f: 0, c: 0 });
  const misses = [...byLang.values()].flatMap((r) => r.misses);

  const md = [
    "# Kiosk Copilot accuracy eval",
    "",
    `Generated ${new Date().toISOString().slice(0, 10)} by \`npm run eval\`.`,
    "",
    "**Engine:** rule-based extractor and name normaliser only — no API keys. With keys, Gemini/Claude refine fields after this pass, so live accuracy is higher. Inputs are transcripts, so speech-recognition errors are not measured here.",
    "",
    "## Field extraction (exact match after normalising case and spaces)",
    "",
    "| Language | Utterances | Fields expected | Correct | Accuracy |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    `| **All** | **${total.u}** | **${total.f}** | **${total.c}** | **${pct(total.c, total.f)}** |`,
    "",
    "## Name matcher (same / variant / different)",
    "",
    `| Pairs | Correct | Accuracy |`,
    "| --- | --- | --- |",
    `| ${names.length} | ${nameCorrect} | ${pct(nameCorrect, names.length)} |`,
    "",
    "## Misses",
    "",
    ...(misses.length || nameMisses.length ? [...misses, ...nameMisses].map((m) => `- ${m}`) : ["- none"]),
    "",
  ].join("\n");

  mkdirSync(resolve(root, "docs"), { recursive: true });
  writeFileSync(resolve(root, "docs/eval.md"), md);
  console.log(md);
});
