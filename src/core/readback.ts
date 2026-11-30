/**
 * Builds the Hindi read-back: one spoken line per field, so the UI can
 * highlight each field while it is being read (karaoke style).
 */
import type { FieldMap, Recipe } from "./types";
import { digitsToHindi, toHindiWords } from "./text/numbers";

const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
const GENDER_HI: Record<string, string> = { F: "महिला", M: "पुरुष", T: "ट्रांसजेंडर" };
const CATEGORY_HI: Record<string, string> = { GEN: "सामान्य", OBC: "ओबीसी", SC: "एससी", ST: "एसटी" };

function yearHi(y: number): string {
  // 1962 -> "उन्नीस सौ बासठ" (how years are spoken), 2004 -> "दो हज़ार चार"
  if (y >= 1100 && y < 2000) return `${toHindiWords(Math.floor(y / 100))} सौ ${y % 100 ? toHindiWords(y % 100) : ""}`.trim();
  return toHindiWords(y);
}

export function speakDate(v: string): string {
  const m = v.match(/^(\d{4})(?:-(\d{2})-(\d{2}))?$/);
  if (!m) return v;
  const year = yearHi(+m[1]);
  if (!m[2]) return `सन ${year}`;
  return `${toHindiWords(+m[3])} ${MONTHS_HI[+m[2] - 1]} ${year}`;
}

const LETTER_HI: Record<string, string> = {
  A: "ए", B: "बी", C: "सी", D: "डी", E: "ई", F: "एफ", G: "जी", H: "एच", I: "आई", J: "जे", K: "के", L: "एल", M: "एम",
  N: "एन", O: "ओ", P: "पी", Q: "क्यू", R: "आर", S: "एस", T: "टी", U: "यू", V: "वी", W: "डब्ल्यू", X: "एक्स", Y: "वाई", Z: "ज़ेड",
};

function speakLetters(v: string): string {
  return v
    .toUpperCase()
    .split("")
    .map((c) => LETTER_HI[c] ?? (/\d/.test(c) ? digitsToHindi(c) : c))
    .join(" ");
}

export interface ReadbackLine {
  field: string;
  text: string;
}

export function buildReadback(recipe: Recipe, fields: FieldMap, nameHi?: string): ReadbackLine[] {
  const lines: ReadbackLine[] = [{ field: "_intro", text: `${recipe.title.hi} का आवेदन। कृपया ध्यान से सुनिए।` }];
  for (const def of recipe.fields) {
    const fv = fields[def.key];
    if (!fv?.value) continue;
    let spoken = fv.value;
    if (def.key === "name" && nameHi) spoken = nameHi;
    else if (def.key === "gender") spoken = GENDER_HI[fv.value] ?? fv.value;
    else if (def.key === "category") spoken = CATEGORY_HI[fv.value] ?? fv.value;
    else if (def.speakAs === "date") spoken = speakDate(fv.value);
    else if (def.speakAs === "digits") spoken = digitsToHindi(fv.value);
    else if (def.speakAs === "money") spoken = `${toHindiWords(Number(fv.value))} रुपये`;
    else if (def.speakAs === "letters") spoken = speakLetters(fv.value);
    else if (def.key === "marks") spoken = `${toHindiWords(Number(fv.value))} प्रतिशत`;
    lines.push({ field: def.key, text: `${def.label.hi}: ${spoken}।` });
  }
  lines.push({ field: "_outro", text: "क्या सब सही है? हाँ या नहीं बोलिए।" });
  return lines;
}

const YES = ["haan", "ha", "han", "sahi", "sahi hai", "theek", "thik", "bilkul", "yes", "correct", "हाँ", "हां", "सही", "ठीक", "बिल्कुल", "जी हाँ"];
const NO = ["nahi", "nahin", "galat", "no", "wrong", "नहीं", "नही", "गलत"];

/** Interprets the spoken confirmation after a read-back. */
export function parseConfirmation(transcript: string): "yes" | "no" | null {
  const t = transcript.toLowerCase();
  if (NO.some((w) => t.includes(w))) return "no";
  if (YES.some((w) => t.includes(w))) return "yes";
  return null;
}
