/**
 * Rule-based extractor for Hindi / Hinglish and 10 other Indian languages
 * (see lexicon.ts).
 *
 * Runs in a few milliseconds, so it is called on every partial transcript while
 * the applicant is still speaking (fields fill live). With an LLM key, a
 * refine pass runs once when speech ends and only upgrades fields.
 */
import type { Extraction, ExtractionTag, Recipe } from "../types";
import { canon, findNumberRuns, parseNumberTokens } from "../text/numbers";
import { hasIndic, normalizeDigits, romanizeName, transliterateWord } from "../text/transliterate";
import { hasNonDevanagariIndic } from "../text/indic";
import { LEXICON } from "./lexicon";

interface Token {
  raw: string;
  latin: string;
  c: string;
}

function tokenize(text: string): Token[] {
  return normalizeDigits(text.normalize("NFC"))
    .replace(/[।॥,.!?;:"“”()]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => {
      const latin = hasIndic(raw) ? transliterateWord(raw) : raw;
      return { raw, latin, c: canon(latin) };
    });
}

/** Other scripts are matched exactly: their short romanised forms collide across languages. */
const exact = (s: string) => hasNonDevanagariIndic(s);

type FieldKind = "name" | "date" | "number" | "digits" | "ifsc" | "money" | "place" | "text" | "percent" | "age";

interface Trigger {
  field: string;
  kind: FieldKind;
  phrases: string[];
}

const TRIGGERS: Trigger[] = [
  { field: "fatherName", kind: "name", phrases: ["pita ka naam", "pitaji ka naam", "papa ka naam", "father ka naam", "father name", "father's name", "pati ka naam", "husband ka naam", "husband name", "pitaji", "pita", "papa", "father", "pati", "husband", "पिता का नाम", "पिताजी का नाम", "पति का नाम", "पिताजी", "पिता", "पति"] },
  { field: "accountHolderName", kind: "name", phrases: ["passbook mein naam", "passbook me naam", "khate mein naam", "account holder", "पासबुक में नाम", "खाते में नाम"] },
  { field: "name", kind: "name", phrases: ["mera naam", "meri naam", "mera name", "my name is", "my name", "naam", "name", "मेरा नाम", "नाम"] },
  { field: "dob", kind: "date", phrases: ["kab paida", "janam kab", "birth date", "जन्म कब", "कब पैदा", "janam tithi", "janm tithi", "date of birth", "janam", "janm", "dob", "paida", "जन्म तिथि", "जन्मतिथि", "जन्म", "पैदा"] },
  { field: "age", kind: "age", phrases: ["umar", "umr", "umra", "age", "उम्र", "उमर"] },
  { field: "mobile", kind: "digits", phrases: ["mobile number", "mobile", "phone number", "phone", "फ़ोन", "फोन", "मोबाइल नंबर", "मोबाइल"] },
  { field: "accountNumber", kind: "digits", phrases: ["khata number", "khata sankhya", "account number", "account no", "khata", "account", "खाता नंबर", "खाता संख्या", "खाता", "अकाउंट नंबर", "अकाउंट"] },
  { field: "ifsc", kind: "ifsc", phrases: ["ifsc code", "ifsc", "i f s c", "आईएफएससी कोड", "आईएफएससी"] },
  { field: "annualIncome", kind: "money", phrases: ["saal ki aamdani", "salana aay", "varshik aay", "annual income", "aamdani", "amdani", "aay", "income", "kamai", "सालाना आय", "वार्षिक आय", "साल की आमदनी", "आमदनी", "आय", "कमाई", "इनकम"] },
  { field: "pin", kind: "digits", phrases: ["pin code", "pincode", "pin", "पिन कोड", "पिनकोड", "पिन"] },
  { field: "village", kind: "place", phrases: ["kahan rehte", "kahan rahte", "rehte kahan", "kahan se", "कहाँ रहते", "कहां रहते", "कहाँ से", "कहां से", "gaon", "gram", "village", "mohalla", "गाँव", "गांव", "ग्राम", "मोहल्ला"] },
  { field: "district", kind: "place", phrases: ["jila", "zila", "district", "जिला", "ज़िला"] },
  { field: "marks", kind: "percent", phrases: ["percent", "pratishat", "pratishat ank", "marks", "प्रतिशत", "परसेंट", "अंक"] },
  { field: "institute", kind: "text", phrases: ["college ka naam", "school ka naam", "college", "कॉलेज का नाम", "कॉलेज"] },
];

// Merge the other languages' trigger phrases into the Hindi triggers.
for (const lex of Object.values(LEXICON)) {
  for (const t of TRIGGERS) t.phrases.push(...(lex.triggers[t.field as keyof typeof lex.triggers] ?? []));
}

/** Words that end a value or carry no information. */
const STOP = new Set(
  [
    "hai", "hain", "ha", "tha", "thi", "he", "ka", "ki", "ke", "ko", "se", "mein", "me", "mera", "meri", "mere", "hamara", "hamari",
    "ji", "to", "toh", "aur", "bhi", "yeh", "ye", "vo", "woh", "haan", "ha", "ok", "okay", "is", "the", "of", "and",
    "rupaye", "rupees", "rupay", "rs", "saal", "sal", "varsh", "pe", "par", "number", "nambar", "code",
    "bank", "baink", "बैंक", "category", "class", "beta", "beti", "बेटा", "बेटी",
    // Operator question words and acknowledgements in a counter conversation.
    "batao", "bataiye", "bataye", "bataiyega", "bolo", "boliye", "kya", "kitna", "kitni", "kitne", "kaun", "kaunsa", "konsa",
    "aapka", "aapki", "aapke", "apka", "apki", "apke", "apna", "apni", "tumhara", "tumhari", "kahan", "kab", "hua", "hue", "likhiye", "likho",
    "theek", "thik", "accha", "achha", "acha", "chaliye", "chalo", "agla", "next", "please", "sir", "madam", "your", "what", "tell", "now", "ab",
    "बताइए", "बताइये", "बताओ", "बताएं", "बोलिए", "बोलो", "क्या", "कितना", "कितनी", "कितने", "कौन", "कौनसा", "आपका", "आपकी", "आपके", "अपना", "अपनी",
    "तुम्हारा", "कहाँ", "कहां", "कब", "हुआ", "हुए", "लिखिए", "ठीक", "चलिए", "अगला", "अब", "हो", "रहते", "रहती", "ho", "rehte", "rahte", "rehti", "लिखा", "लिखी", "likha", "likhi", "written",
    "है", "हैं", "था", "थी", "का", "की", "के", "को", "से", "में", "मेरा", "मेरी", "मेरे", "जी", "तो", "और", "भी", "यह", "ये", "वो", "हाँ", "हां", "रुपये", "रुपए", "साल", "वर्ष", "पर", "नंबर", "कोड",
  ].map(canon),
);

const STOP_RAW = new Set<string>();
for (const lex of Object.values(LEXICON))
  for (const w of lex.stops) {
    const k = w.normalize("NFC");
    if (exact(k)) STOP_RAW.add(k);
    else STOP.add(canon(k));
  }

const FILLERS = new Set(["matlab", "woh", "vo", "haan toh", "acha", "achha", "umm", "hmm", "uh", "मतलब", "अच्छा", "वो"].map(canon));

const NEGATIONS = new Set(["nahi", "nahin", "nai", "no", "sorry", "galat", "नहीं", "नही", "सॉरी", "गलत"].map(canon));
const NEG_RAW = new Set<string>();
for (const lex of Object.values(LEXICON))
  for (const w of lex.negations) {
    const k = w.normalize("NFC");
    if (exact(k)) NEG_RAW.add(k);
    else NEGATIONS.add(canon(k));
  }

const isStop = (t: Token) => (exact(t.raw) ? STOP_RAW.has(t.raw) : STOP.has(t.c));
const isNeg = (t: Token) => (exact(t.raw) ? NEG_RAW.has(t.raw) : NEGATIONS.has(t.c));
const isFiller = (t: Token) => !exact(t.raw) && FILLERS.has(t.c);

const MONTHS: [string[], number][] = [
  [["january", "janvari", "jan", "जनवरी"], 1], [["february", "farvari", "feb", "फ़रवरी", "फरवरी"], 2], [["march", "march", "मार्च"], 3],
  [["april", "aprail", "अप्रैल"], 4], [["may", "mai", "मई"], 5], [["june", "jun", "जून"], 6], [["july", "julai", "जुलाई"], 7],
  [["august", "agast", "अगस्त"], 8], [["september", "sitambar", "सितंबर", "सितम्बर"], 9], [["october", "aktubar", "अक्टूबर"], 10],
  [["november", "navambar", "नवंबर", "नवम्बर"], 11], [["december", "disambar", "दिसंबर", "दिसम्बर"], 12],
];
const MONTH_MAP = new Map<string, number>();
MONTHS.forEach(([names, n]) => names.forEach((m) => MONTH_MAP.set(canon(m), n)));
const MONTH_RAW = new Map<string, number>();
for (const lex of Object.values(LEXICON))
  lex.months.forEach((m, i) => {
    const k = m.normalize("NFC");
    if (exact(k)) MONTH_RAW.set(k, i + 1);
    else if (canon(k).length >= 3 && !MONTH_MAP.has(canon(k))) MONTH_MAP.set(canon(k), i + 1);
  });
const monthOf = (t: Token) => (exact(t.raw) ? MONTH_RAW.get(t.raw) : MONTH_MAP.get(t.c));

const MONTHLY = ["mahina", "mahine", "monthly", "per month", "महीना", "महीने", "मासिक", ...Object.values(LEXICON).flatMap((l) => l.monthly)];

export const BANKS: { name: string; keys: string[] }[] = [
  { name: "State Bank of India", keys: ["sbi", "state bank", "एसबीआई", "स्टेट बैंक"] },
  { name: "Punjab National Bank", keys: ["pnb", "punjab national", "पंजाब नेशनल"] },
  { name: "Bank of Baroda", keys: ["bank of baroda", "baroda", "बैंक ऑफ बड़ौदा", "बड़ौदा"] },
  { name: "Central Bank of India", keys: ["central bank", "सेंट्रल बैंक"] },
  { name: "Canara Bank", keys: ["canara", "केनरा"] },
  { name: "Union Bank of India", keys: ["union bank", "यूनियन बैंक"] },
  { name: "Bank of India", keys: ["bank of india", "बैंक ऑफ इंडिया"] },
  { name: "Madhya Pradesh Gramin Bank", keys: ["gramin bank", "gramin", "ग्रामीण बैंक", "ग्रामीण"] },
  { name: "HDFC Bank", keys: ["hdfc", "एचडीएफसी"] },
  { name: "ICICI Bank", keys: ["icici", "आईसीआईसीआई"] },
  { name: "India Post Payments Bank", keys: ["post office", "india post", "डाकघर", "पोस्ट ऑफिस"] },
];

const CATEGORIES: { value: string; keys: string[] }[] = [
  { value: "SC", keys: ["sc", "anusuchit jati", "अनुसूचित जाति", "एससी"] },
  { value: "ST", keys: ["st", "anusuchit janjati", "jan jati", "janjati", "अनुसूचित जनजाति", "जनजाति", "एसटी"] },
  { value: "OBC", keys: ["obc", "pichhda varg", "pichda varg", "पिछड़ा वर्ग", "ओबीसी"] },
  { value: "GEN", keys: ["general", "samanya", "सामान्य", "जनरल"] },
];

const GENDERS: { value: string; keys: string[] }[] = [
  { value: "F", keys: ["mahila", "aurat", "female", "stri", "ladki", "महिला", "औरत", "स्त्री", "लड़की", ...Object.values(LEXICON).flatMap((l) => l.female)] },
  { value: "M", keys: ["purush", "aadmi", "male", "ladka", "पुरुष", "आदमी", "लड़का", ...Object.values(LEXICON).flatMap((l) => l.male)] },
];

const COURSES: { value: string; keys: string[] }[] = [
  { value: "BA", keys: ["ba", "b a", "बीए", "बी ए"] },
  { value: "BSc", keys: ["bsc", "b sc", "बीएससी", "बी एस सी"] },
  { value: "BCom", keys: ["bcom", "b com", "बीकॉम", "बी कॉम"] },
  { value: "MA", keys: ["ma", "m a", "एमए"] },
  { value: "ITI", keys: ["iti", "आईटीआई"] },
  { value: "Polytechnic", keys: ["polytechnic", "पॉलिटेक्निक"] },
  { value: "Class 12", keys: ["12th", "barahvi", "बारहवीं", "class 12"] },
];

/** Splits a phrase into token keys for matching. */
function phraseKey(p: string): Token[] {
  return tokenize(p);
}

function tokenMatches(t: Token, k: Token): boolean {
  return exact(k.raw) ? t.raw === k.raw : t.c === k.c;
}

const TRIGGER_KEYS = TRIGGERS.flatMap((t) => t.phrases.map((p) => ({ trigger: t, key: phraseKey(p) })))
  // Longest phrases first so "pita ka naam" wins over "naam".
  .sort((a, b) => b.key.length - a.key.length);

function matchAt(tokens: Token[], i: number, key: Token[]): boolean {
  if (i + key.length > tokens.length) return false;
  for (let k = 0; k < key.length; k++) if (!tokenMatches(tokens[i + k], key[k])) return false;
  return true;
}

function findPhrase(tokens: Token[], phrases: string[]): number {
  const keys = phrases.map(phraseKey).sort((a, b) => b.length - a.length);
  for (let i = 0; i < tokens.length; i++) for (const k of keys) if (k.length && matchAt(tokens, i, k)) return i;
  return -1;
}

interface Segment {
  trigger: Trigger;
  start: number; // first token of the value region
  end: number; // exclusive
  triggerAt: number;
}

function segment(tokens: Token[]): Segment[] {
  const hits: { trigger: Trigger; at: number; len: number }[] = [];
  let i = 0;
  while (i < tokens.length) {
    const hit = TRIGGER_KEYS.find((tk) => tk.key.length > 0 && matchAt(tokens, i, tk.key));
    if (hit) {
      hits.push({ trigger: hit.trigger, at: i, len: hit.key.length });
      i += hit.key.length;
    } else i++;
  }
  return hits.map((h, idx) => ({
    trigger: h.trigger,
    triggerAt: h.at,
    start: h.at + h.len,
    end: idx + 1 < hits.length ? hits[idx + 1].at : tokens.length,
  }));
}

/** Keeps only the part after the last "nahi" when a speaker corrects themself. */
function afterCorrection(region: Token[]): { region: Token[]; corrected: Token[] | null } {
  let last = -1;
  region.forEach((t, i) => {
    if (isNeg(t)) last = i;
  });
  if (last < 0) return { region, corrected: null };
  const after = region.slice(last + 1).filter((t) => !isNeg(t));
  const before = region.slice(0, last).filter((t) => !isNeg(t));
  if (after.length === 0) return { region: before, corrected: null };
  return { region: after, corrected: before };
}

function cleanName(region: Token[]): Token[] {
  const out: Token[] = [];
  for (const t of region) {
    if (isStop(t) || isFiller(t)) {
      if (out.length) break; // a stop word after the name ends it
      continue;
    }
    if (/^\d+$/.test(t.latin)) break;
    out.push(t);
    if (out.length >= 4) break;
  }
  return out;
}

function parseDate(region: Token[]): string | null {
  const raw = region.map((t) => t.raw).join(" ");
  // 14/03/1962, 14-3-1962, 14.03.1962
  const m = normalizeDigits(raw).match(/(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4})/);
  if (m) return iso(+m[3], +m[2], +m[1]);
  // "14 03 1962" as speech recognisers often write it
  const sp = normalizeDigits(raw).match(/\b(\d{1,2})\s+(\d{1,2})\s+(\d{4})\b/);
  if (sp && +sp[2] <= 12) return iso(+sp[3], +sp[2], +sp[1]);
  // "14 March 1962", "chaudah march unnis sau baasath"
  const monthIdx = region.findIndex((t) => monthOf(t) !== undefined);
  if (monthIdx >= 0) {
    const day = parseNumberTokens(region.slice(Math.max(0, monthIdx - 2), monthIdx).map((t) => t.raw));
    const year = parseNumberTokens(region.slice(monthIdx + 1, monthIdx + 6).map((t) => t.raw));
    const month = monthOf(region[monthIdx])!;
    if (year && year > 1900) return iso(year, month, day && day <= 31 ? day : 1);
  }
  // Year only: "1956", "unnis sau chhappan"
  const runs = findNumberRuns(region.map((t) => t.raw));
  for (const r of runs) if (r.value >= 1900 && r.value <= 2030) return `${r.value}`;
  return null;
}

function iso(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2035 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function parseDigits(region: Token[], min: number, max: number): string | null {
  const runs = findNumberRuns(region.map((t) => t.raw));
  const joined = runs.map((r) => r.digits).join("");
  if (joined.length >= min && joined.length <= max) return joined;
  for (const r of runs) if (r.digits.length >= min && r.digits.length <= max) return r.digits;
  return null;
}

const SPOKEN_LETTERS: Record<string, string> = Object.fromEntries(
  Object.entries({
    a: "a", b: "b", c: "c", d: "d", e: "e", f: "f", g: "g", h: "h", i: "i", j: "j", k: "k", l: "l", m: "m", n: "n", o: "o", p: "p", q: "q", r: "r", s: "s", t: "t", u: "u", v: "v", w: "w", x: "x", y: "y", z: "z",
    "ए": "a", "बी": "b", "सी": "c", "डी": "d", "ई": "e", "एफ": "f", "जी": "g", "एच": "h", "आई": "i", "जे": "j", "के": "k", "एल": "l", "एम": "m", "एन": "n", "ओ": "o", "पी": "p", "क्यू": "q", "आर": "r", "एस": "s", "टी": "t", "यू": "u", "वी": "v", "डब्ल्यू": "w", "एक्स": "x", "वाई": "y", "ज़ेड": "z",
    zero: "0", "ज़ीरो": "0", "जीरो": "0",
  }).map(([k, v]) => [k, v]),
);

function parseIfsc(region: Token[], whole: string): string | null {
  const direct = whole.toUpperCase().replace(/\s+/g, "").match(/[A-Z]{4}0[A-Z0-9]{6}/);
  if (direct) return direct[0];
  let s = "";
  for (const t of region) {
    const r = normalizeDigits(t.raw).toLowerCase();
    if (/^[a-z0-9]+$/.test(r) && r.length <= 11) s += r;
    else if (SPOKEN_LETTERS[t.raw]) s += SPOKEN_LETTERS[t.raw];
    else if (SPOKEN_LETTERS[r]) s += SPOKEN_LETTERS[r];
    if (s.length >= 11) break;
  }
  s = s.toUpperCase();
  if (s.length >= 11) {
    const fixed = s.slice(0, 4) + s.slice(4, 5).replace("O", "0") + s.slice(5, 11);
    return fixed;
  }
  return s.length >= 4 ? s : null;
}

function findAny<T extends { keys: string[] }>(tokens: Token[], list: T[]): T | null {
  for (const item of list) if (findPhrase(tokens, item.keys) >= 0) return item;
  return null;
}

/** Fuzzy-snaps a spoken place or word to the counter vocabulary. */
function snapToVocabulary(value: string, vocabulary: string[]): string {
  if (!vocabulary.length) return value;
  const v = canon(value);
  let best = value;
  let bestScore = 0;
  for (const w of vocabulary) {
    const c = canon(w);
    const score = c === v ? 1 : c.startsWith(v) || v.startsWith(c) ? 0.9 : 0;
    if (score > bestScore) {
      best = w;
      bestScore = score;
    }
  }
  return bestScore >= 0.9 ? best : value;
}

export interface ExtractOptions {
  vocabulary?: string[];
  /** Expected language (BCP-47). Optional: every language's words are always recognised. */
  lang?: string;
  /** Only these field keys are returned (the active recipe's fields). */
  allowed?: Set<string>;
  /**
   * Field whose question was asked before this recording started (the operator
   * stopped the mic after asking). Words before the first new question are its answer.
   */
  leadField?: string;
}

export function extractFields(transcript: string, opts: ExtractOptions = {}): Extraction {
  const tokens = tokenize(transcript);
  const fields: Extraction["fields"] = {};
  const tags: ExtractionTag[] = [];
  const allowed = opts.allowed;
  const put = (field: string, value: string, confidence: number) => {
    if (allowed && !allowed.has(field)) return;
    const prev = fields[field];
    fields[field] = { value, confidence };
    if (prev && prev.value !== value) tags.push({ kind: "correction", field, from: prev.value, to: value });
  };

  const fillerCount = tokens.filter(isFiller).length;
  if (fillerCount) tags.push({ kind: "filler-removed", count: fillerCount });

  // The field whose question was heard last but not yet answered (operator asked, applicant still speaking).
  let awaiting: string | undefined;
  const segs = segment(tokens);
  if (opts.leadField) {
    const trig = TRIGGERS.find((t) => t.field === opts.leadField);
    const firstAt = segs[0]?.triggerAt ?? tokens.length;
    if (trig && firstAt > 0) segs.unshift({ trigger: trig, triggerAt: 0, start: 0, end: firstAt });
  }
  for (const seg of segs) {
    const raw = tokens.slice(seg.start, seg.end);
    const { region, corrected } = afterCorrection(raw);
    const field = seg.trigger.field;
    let value: string | null = null;
    let confidence = 0.8;
    let previous: string | null = null;

    switch (seg.trigger.kind) {
      case "name": {
        const name = cleanName(region);
        if (name.length) {
          value = romanizeName(name.map((t) => t.raw).join(" "));
          confidence = name.length >= 2 ? 0.86 : 0.7;
          if (field === "name" || field === "fatherName") {
            const hi = name.map((t) => t.raw).join(" ");
            // Native-script name (any Indian script) for the read-back.
            if (hasIndic(hi)) put(`${field}Hi`, hi, 0.9);
          }
        }
        if (corrected) {
          const c = cleanName(corrected);
          if (c.length) previous = romanizeName(c.map((t) => t.raw).join(" "));
        }
        break;
      }
      case "date": {
        value = parseDate(region);
        if (value && value.length === 4) confidence = 0.6;
        if (corrected) previous = parseDate(corrected);
        break;
      }
      case "age": {
        const runs = findNumberRuns(region.map((t) => t.raw));
        const age = runs.find((r) => r.value > 0 && r.value < 120);
        if (age) value = String(age.value);
        break;
      }
      case "digits": {
        const [min, max] = field === "mobile" ? [10, 10] : field === "pin" ? [6, 6] : [9, 18];
        value = parseDigits(region, min, max);
        confidence = value ? 0.85 : 0;
        if (corrected) previous = parseDigits(corrected, min, max);
        break;
      }
      case "ifsc": {
        value = parseIfsc(region, region.map((t) => t.raw).join(" "));
        confidence = value && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(value) ? 0.85 : 0.5;
        break;
      }
      case "money": {
        const n = parseNumberTokens(region.map((t) => t.raw));
        if (n !== null && n > 0) {
          const monthly = findPhrase(region, MONTHLY) >= 0 || findPhrase(tokens.slice(Math.max(0, seg.triggerAt - 3), seg.triggerAt), MONTHLY) >= 0;
          value = String(monthly ? n * 12 : n);
          confidence = 0.82;
        }
        if (corrected) {
          const p = parseNumberTokens(corrected.map((t) => t.raw));
          if (p) previous = String(p);
        }
        break;
      }
      case "percent": {
        // Marks are usually spoken before the trigger: "78 pratishat".
        const before = tokens.slice(Math.max(0, seg.triggerAt - 3), seg.triggerAt);
        const after = region.slice(0, 3);
        const n = parseNumberTokens(before.map((t) => t.raw)) ?? parseNumberTokens(after.map((t) => t.raw));
        if (n !== null && n <= 100) value = String(n);
        break;
      }
      case "place": {
        const words = cleanName(region).slice(0, 2);
        if (words.length) value = snapToVocabulary(romanizeName(words.map((t) => t.raw).join(" ")), opts.vocabulary ?? []);
        confidence = 0.75;
        break;
      }
      case "text": {
        // "Government College Sehore" / "college ka naam X"
        if (seg.trigger.phrases[0].includes("naam") && region.length) {
          value = romanizeName(cleanName(region).map((t) => t.raw).join(" "));
        } else {
          const before = tokens.slice(Math.max(0, seg.triggerAt - 2), seg.triggerAt).filter((t) => !isStop(t));
          const after = cleanName(region).slice(0, 1);
          const words = [...before.map((t) => t.raw), "College", ...after.map((t) => t.raw)];
          value = romanizeName(words.join(" "));
        }
        confidence = 0.7;
        break;
      }
    }

    {
      const f = seg.trigger.field === "age" ? "dob" : seg.trigger.field;
      awaiting = value || (allowed && !allowed.has(f)) ? undefined : f;
    }
    if (value) {
      put(field, value, confidence);
      if (previous && previous !== value) tags.push({ kind: "correction", field, from: previous, to: value });
      if (seg.trigger.kind === "name") tags.push({ kind: "name-found", field });
      if (confidence < 0.7) tags.push({ kind: "low-confidence", field });
    }
  }

  // Values that are recognisable anywhere in the utterance.
  const whole = tokens.map((t) => t.raw).join(" ");
  if (!fields.ifsc) {
    const m = whole.toUpperCase().replace(/\s+/g, "").match(/[A-Z]{4}0[A-Z0-9]{6}/);
    if (m) put("ifsc", m[0], 0.8);
  }
  if (!fields.mobile) {
    const runs = findNumberRuns(tokens.map((t) => t.raw));
    const phone = runs.find((r) => /^[6-9]\d{9}$/.test(r.digits));
    if (phone && fields.accountNumber?.value !== phone.digits) put("mobile", phone.digits, 0.7);
  }
  const bank = findAny(tokens, BANKS);
  if (bank) put("bankName", bank.name, 0.88);
  const cat = findAny(tokens, CATEGORIES);
  if (cat) put("category", cat.value, 0.85);
  const gender = findAny(tokens, GENDERS);
  if (gender) put("gender", gender.value, 0.85);
  const course = findAny(tokens, COURSES);
  if (course) put("course", course.value, 0.8);

  // dob given as a year with an age is consistent; age alone -> birth year.
  if (!fields.dob && fields.age) {
    const year = new Date().getFullYear() - Number(fields.age.value);
    put("dob", String(year), 0.5);
  }
  delete fields.age;

  return { fields, tags, transcript, engine: "rules", awaiting };
}

/** Builds the list of allowed field keys for a recipe (incl. Hindi name variants). */
export function allowedFor(recipe: Recipe): Set<string> {
  const s = new Set(recipe.fields.map((f) => f.key));
  s.add("nameHi");
  s.add("fatherNameHi");
  s.add("age");
  return s;
}
