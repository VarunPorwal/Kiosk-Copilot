/**
 * Spoken Hindi / Hinglish numbers -> integers.
 * "pachchees hazaar" -> 25000, "dedh lakh" -> 150000, "unnees sau chhappan" -> 1956.
 */
import { transliterateWord, hasDevanagari, normalizeDigits } from "./transliterate";

/** Canonical form so spelling variants compare equal (aa/a, ee/i, chh/ch, w/v, z/j). */
export function canon(word: string): string {
  let w = word.toLowerCase();
  if (hasDevanagari(w)) w = transliterateWord(w);
  return w
    .replace(/[^a-z0-9]/g, "")
    .replace(/aa/g, "a")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/ph/g, "f")
    .replace(/(.)\1+/g, "$1")
    .replace(/([kgcjtdpb])h/g, "$1")
    .replace(/n$/g, "");
}

const UNITS_1_100: string[][] = [
  [], ["ek"], ["do"], ["teen", "tin"], ["char", "chaar"], ["panch", "paanch"], ["chhah", "chhe", "chah", "che"], ["saat", "sat"], ["aath", "ath"], ["nau", "no"], ["das", "dus"],
  ["gyarah", "gyara"], ["barah", "bara"], ["terah", "tera"], ["chaudah", "chauda"], ["pandrah", "pandra"], ["solah", "sola"], ["satrah", "satra"], ["atharah", "athara"], ["unnis", "unnees"], ["bees", "bis"],
  ["ikkis", "ikkees"], ["bais", "baees"], ["teis", "tees"], ["chaubis", "chaubees"], ["pachchis", "pachees", "pachchees"], ["chhabbis", "chhabbees"], ["sattais", "sattaees"], ["atthais", "athaees"], ["untis", "untees"], ["tees", "tis"],
  ["ikattis", "iktees"], ["battis", "battees"], ["taintis", "taitees"], ["chautis", "chauntees"], ["paintis", "paintees"], ["chhattis", "chhattees"], ["saintis", "saintees"], ["artis", "adtees"], ["untalis", "untaalees"], ["chalis", "chaalees"],
  ["iktalis", "iktaalees"], ["bayalis", "bayaalees"], ["taintalis", "taintaalees"], ["chavalis", "chauvaalees"], ["paintalis", "paintaalees"], ["chhiyalis", "chhiyaalees"], ["saintalis", "saintaalees"], ["artalis", "adtaalees"], ["unchas", "unchaas"], ["pachas", "pachaas"],
  ["ikyavan", "ikyaavan"], ["bavan", "baavan"], ["tirpan", "tirpan"], ["chauvan", "chauvan"], ["pachpan", "pachapan"], ["chhappan", "chhappan"], ["sattavan", "sattaavan"], ["atthavan", "athaavan"], ["unsath", "unsath"], ["saath", "sath"],
  ["iksath", "iksath"], ["basath", "baasath"], ["tirsath", "tirsath"], ["chausath", "chaunsath"], ["painsath", "painsath"], ["chhiyasath", "chhiyaasath"], ["sadsath", "sadsath"], ["arsath", "adsath"], ["unhattar", "unhattar"], ["sattar", "sattar"],
  ["ikhattar", "ikahattar"], ["bahattar", "bahattar"], ["tihattar", "tihattar"], ["chauhattar", "chauhattar"], ["pachhattar", "pachahattar"], ["chhihattar", "chhihattar"], ["sathattar", "satahattar"], ["athhattar", "athahattar"], ["unasi", "unaasi"], ["assi", "assee"],
  ["ikyasi", "ikyaasi"], ["bayasi", "bayaasi"], ["tirasi", "tiraasi"], ["chaurasi", "chauraasi"], ["pachasi", "pachaasi"], ["chhiyasi", "chhiyaasi"], ["sattasi", "sattaasi"], ["athasi", "athaasi"], ["navasi", "nawasi"], ["nabbe", "nabbe"],
  ["ikyanve", "ikyaanve"], ["banve", "baanve"], ["tiranve", "tiraanve"], ["chauranve", "chauraanve"], ["pachanve", "pachaanve"], ["chhiyanve", "chhiyaanve"], ["sattanve", "sattaanve"], ["atthanve", "athaanve"], ["ninyanve", "ninyaanve"],
];

const SMALL = new Map<string, number>();
UNITS_1_100.forEach((forms, n) => forms.forEach((f) => SMALL.set(canon(f), n)));
// English words commonly mixed in.
["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"].forEach((w, i) => SMALL.set(canon(w), i + 1));
SMALL.set(canon("zero"), 0);
SMALL.set(canon("shunya"), 0);

const MULTIPLIERS = new Map<string, number>([
  [canon("sau"), 100], [canon("hundred"), 100],
  [canon("hazaar"), 1000], [canon("hajar"), 1000], [canon("hazar"), 1000], [canon("thousand"), 1000],
  [canon("lakh"), 100000], [canon("lac"), 100000], [canon("lakh"), 100000],
  [canon("crore"), 10000000], [canon("karod"), 10000000],
]);

const FRACTIONS = new Map<string, number>([
  [canon("dedh"), 1.5], [canon("dhai"), 2.5], [canon("dhaai"), 2.5],
]);
const SAADHE = canon("saadhe");
const SAVA = canon("sava");
const PAUNE = canon("paune");

export function isNumberWord(word: string): boolean {
  const w = normalizeDigits(word).replace(/,/g, "");
  if (/^\d+$/.test(w)) return true;
  const c = canon(w);
  return SMALL.has(c) || MULTIPLIERS.has(c) || FRACTIONS.has(c) || c === SAADHE || c === SAVA || c === PAUNE;
}

/**
 * Parses a run of number tokens. Returns null when nothing numeric is found.
 * Digits and words can be mixed: "25 hazaar", "1 lakh 20 hazaar".
 */
export function parseNumberTokens(tokens: string[]): number | null {
  let total = 0;
  let current = 0;
  let found = false;
  let pendingFactor: number | null = null;
  let pendingAdd = 0;

  for (const raw of tokens) {
    const t = normalizeDigits(raw).replace(/,/g, "");
    if (/^\d+(\.\d+)?$/.test(t)) {
      current += parseFloat(t);
      found = true;
      continue;
    }
    const c = canon(t);
    if (c === SAADHE) { pendingAdd = 0.5; continue; }
    if (c === SAVA) { pendingAdd = 0.25; continue; }
    if (c === PAUNE) { pendingAdd = -0.25; continue; }
    if (FRACTIONS.has(c)) { pendingFactor = FRACTIONS.get(c)!; found = true; continue; }
    if (SMALL.has(c)) { current += SMALL.get(c)!; found = true; continue; }
    if (MULTIPLIERS.has(c)) {
      const m = MULTIPLIERS.get(c)!;
      let base = pendingFactor ?? (current === 0 ? 1 : current);
      if (pendingAdd) base += pendingAdd;
      pendingFactor = null;
      pendingAdd = 0;
      found = true;
      if (m === 100) {
        current = base * 100;
      } else {
        total += base * m;
        current = 0;
      }
    }
  }
  if (!found) return null;
  return Math.round(total + current);
}

/** Every maximal run of number tokens in a token list, with its position. */
export function findNumberRuns(tokens: string[]): { start: number; end: number; value: number; digits: string }[] {
  const runs: { start: number; end: number; value: number; digits: string }[] = [];
  let i = 0;
  while (i < tokens.length) {
    if (!isNumberWord(tokens[i])) { i++; continue; }
    let j = i;
    while (j < tokens.length && isNumberWord(tokens[j])) j++;
    const slice = tokens.slice(i, j);
    const value = parseNumberTokens(slice);
    const digits = slice
      .map((t) => {
        const d = normalizeDigits(t).replace(/,/g, "");
        if (/^\d+$/.test(d)) return d;
        const c = canon(d);
        return SMALL.has(c) && SMALL.get(c)! < 10 ? String(SMALL.get(c)) : "";
      })
      .join("");
    if (value !== null) runs.push({ start: i, end: j, value, digits });
    i = j;
  }
  return runs;
}

const ONES_HI = ["", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ", "दस", "ग्यारह", "बारह", "तेरह", "चौदह", "पंद्रह", "सोलह", "सत्रह", "अठारह", "उन्नीस", "बीस", "इक्कीस", "बाईस", "तेईस", "चौबीस", "पच्चीस", "छब्बीस", "सत्ताईस", "अट्ठाईस", "उनतीस", "तीस", "इकतीस", "बत्तीस", "तैंतीस", "चौंतीस", "पैंतीस", "छत्तीस", "सैंतीस", "अड़तीस", "उनतालीस", "चालीस", "इकतालीस", "बयालीस", "तैंतालीस", "चवालीस", "पैंतालीस", "छियालीस", "सैंतालीस", "अड़तालीस", "उनचास", "पचास", "इक्यावन", "बावन", "तिरपन", "चौवन", "पचपन", "छप्पन", "सत्तावन", "अट्ठावन", "उनसठ", "साठ", "इकसठ", "बासठ", "तिरसठ", "चौंसठ", "पैंसठ", "छियासठ", "सड़सठ", "अड़सठ", "उनहत्तर", "सत्तर", "इकहत्तर", "बहत्तर", "तिहत्तर", "चौहत्तर", "पचहत्तर", "छिहत्तर", "सतहत्तर", "अठहत्तर", "उनासी", "अस्सी", "इक्यासी", "बयासी", "तिरासी", "चौरासी", "पचासी", "छियासी", "सत्तासी", "अट्ठासी", "नवासी", "नब्बे", "इक्यानवे", "बानवे", "तिरानवे", "चौरानवे", "पचानवे", "छियानवे", "सत्तानवे", "अट्ठानवे", "निन्यानवे"];

/** Integer -> Hindi words, Indian grouping (used by the read-back). */
export function toHindiWords(n: number): string {
  if (!Number.isFinite(n)) return "";
  n = Math.round(n);
  if (n === 0) return "शून्य";
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1000); n %= 1000;
  const hundred = Math.floor(n / 100); n %= 100;
  if (crore) parts.push(`${toHindiWords(crore)} करोड़`);
  if (lakh) parts.push(`${ONES_HI[lakh]} लाख`);
  if (thousand) parts.push(`${ONES_HI[thousand]} हज़ार`);
  if (hundred) parts.push(`${ONES_HI[hundred]} सौ`);
  if (n) parts.push(ONES_HI[n]);
  return parts.join(" ");
}

const DIGIT_HI = ["शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ"];

/** "9876" -> "नौ आठ सात छह" so numbers are read digit by digit. */
export function digitsToHindi(s: string): string {
  return s
    .split("")
    .map((ch) => (/\d/.test(ch) ? DIGIT_HI[Number(ch)] : ch))
    .join(" ");
}
