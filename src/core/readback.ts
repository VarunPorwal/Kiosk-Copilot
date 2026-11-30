/**
 * Builds the read-back in the applicant's language: one spoken line per field,
 * so the UI can highlight each field while it is being read (karaoke style).
 */
import type { FieldMap, Recipe } from "./types";
import { digitsToHindi, toHindiWords } from "./text/numbers";
import { getStrings, recipeTitle, fieldLabel, SUPPORTED_STRING_LANGS } from "./i18n/strings";
import { getLanguage, DEFAULT_LANG } from "./i18n/languages";
import { hasNonDevanagariIndic, scriptOf } from "./text/indic";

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

/** Speaks a value digit by digit / letter by letter; the TTS engine voices each in the target language. */
const spaced = (v: string) => v.replace(/\s+/g, "").split("").join(" ");

function buildReadbackOther(recipe: Recipe, fields: FieldMap, nativeName: string | undefined, lang: string): ReadbackLine[] {
  const s = getStrings(lang);
  const lines: ReadbackLine[] = [{ field: "_intro", text: s.intro(recipeTitle(recipe, lang)) }];
  const script = getLanguage(lang).script;
  for (const def of recipe.fields) {
    const fv = fields[def.key];
    if (!fv?.value) continue;
    const v = fv.value;
    let spoken = v;
    if (def.key === "name" && nativeName && scriptOf(nativeName) === script) spoken = nativeName;
    else if (def.key === "gender") spoken = s.gender[v] ?? v;
    else if (def.key === "category") spoken = v === "GEN" ? s.general : v;
    else if (def.speakAs === "date") {
      const m = v.match(/^(\d{4})(?:-(\d{2})-(\d{2}))?$/);
      spoken = !m ? v : m[2] ? `${Number(m[3])} ${s.months[Number(m[2]) - 1]} ${m[1]}` : s.yearOnly(Number(m[1]));
    } else if (def.speakAs === "digits" || def.speakAs === "letters") spoken = spaced(v.toUpperCase());
    else if (def.speakAs === "money") spoken = `${Number(v).toLocaleString("en-IN")} ${s.rupees}`;
    else if (def.key === "marks") spoken = `${v} ${s.percent}`;
    lines.push({ field: def.key, text: `${fieldLabel(def.key, lang)}: ${spoken}${s.stop}` });
  }
  lines.push({ field: "_outro", text: s.outro });
  return lines;
}

/**
 * Read-back lines. `nameHi` is the applicant's name in their own script (any
 * Indian script); `lang` is a BCP-47 code from i18n/languages (default Hindi).
 */
export function buildReadback(recipe: Recipe, fields: FieldMap, nameHi?: string, lang: string = DEFAULT_LANG): ReadbackLine[] {
  if (lang !== "hi-IN" && SUPPORTED_STRING_LANGS.includes((lang === "or-IN" ? "od-IN" : lang) as never)) return buildReadbackOther(recipe, fields, nameHi, lang);
  if (nameHi && hasNonDevanagariIndic(nameHi)) nameHi = undefined;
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

/**
 * Interprets the spoken confirmation after a read-back, in any supported
 * language. With `lang`, that language's words are checked first (plus Hindi
 * and English, which people mix in everywhere).
 */
export function parseConfirmation(transcript: string, lang?: string): "yes" | "no" | null {
  const t = transcript.toLowerCase().normalize("NFC");
  // Hindi / English keep the original substring behaviour.
  if (NO.some((w) => t.includes(w))) return "no";
  const tokens = t.split(/[\s,.!?।॥]+/).filter(Boolean);
  const langs = lang ? [lang] : SUPPORTED_STRING_LANGS.filter((l) => l !== "hi-IN");
  // A word matches as a whole token; a phrase matches anywhere.
  const hit = (w: string) => (w.includes(" ") ? t.includes(w.toLowerCase()) : tokens.includes(w.toLowerCase().normalize("NFC")));
  for (const l of langs) if (getStrings(l).no.some(hit)) return "no";
  if (YES.some((w) => t.includes(w))) return "yes";
  for (const l of langs) if (getStrings(l).yes.some(hit)) return "yes";
  return null;
}
