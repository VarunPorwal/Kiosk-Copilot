/**
 * Spoken Hindi / Hinglish numbers -> integers.
 * "pachchees hazaar" -> 25000, "dedh lakh" -> 150000, "unnees sau chhappan" -> 1956.
 */
import { transliterateWord, hasIndic, normalizeDigits } from "./transliterate";
import { hasNonDevanagariIndic } from "./indic";

/** Canonical form so spelling variants compare equal (aa/a, ee/i, chh/ch, w/v, z/j). */
export function canon(word: string): string {
  let w = word.toLowerCase();
  if (hasIndic(w)) w = transliterateWord(w);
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
    .replace(/(.)\1+/g, "$1")
    .replace(/n$/g, "");
}

const UNITS_1_100: string[][] = [
  [], ["ek"], ["do"], ["teen", "tin"], ["char", "chaar"], ["panch", "paanch"], ["chhah", "chhe", "chah", "che"], ["saat", "sat"], ["aath", "ath"], ["nau"], ["das", "dus"],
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
SMALL.set(canon("शून्य"), 0);
SMALL.set(canon("ज़ीरो"), 0);

const MULTIPLIERS = new Map<string, number>([
  [canon("sau"), 100], [canon("hundred"), 100],
  [canon("hazaar"), 1000], [canon("hajar"), 1000], [canon("hazar"), 1000], [canon("thousand"), 1000],
  [canon("lakh"), 100000], [canon("lac"), 100000], [canon("lakh"), 100000],
  [canon("crore"), 10000000], [canon("karod"), 10000000],
]);

/**
 * Number words in other Indian languages (value, then spellings). Words in
 * scripts other than Devanagari are matched exactly (RAW_*), because their
 * romanised forms are short and would collide across languages.
 */
const INDIC_SMALL: [number, string[]][] = [
  // Marathi (Devanagari, matched by canonical form)
  [1, ["एक"]], [2, ["दोन"]], [3, ["तीन"]], [4, ["चार"]], [5, ["पाच"]], [6, ["सहा"]], [7, ["सात"]], [8, ["आठ"]], [9, ["नऊ"]], [10, ["दहा"]],
  [11, ["अकरा"]], [12, ["बारा"]], [13, ["तेरा"]], [14, ["चौदा"]], [15, ["पंधरा"]], [16, ["सोळा"]], [17, ["सतरा"]], [18, ["अठरा"]], [19, ["एकोणीस"]],
  [20, ["वीस"]], [25, ["पंचवीस"]], [30, ["तीस"]], [35, ["पस्तीस"]], [40, ["चाळीस"]], [50, ["पन्नास"]], [60, ["साठ"]], [70, ["सत्तर"]], [80, ["ऐंशी"]], [90, ["नव्वद"]],
  // Bengali
  [1, ["এক"]], [2, ["দুই"]], [3, ["তিন"]], [4, ["চার"]], [5, ["পাঁচ"]], [6, ["ছয়", "ছয়"]], [7, ["সাত"]], [8, ["আট"]], [9, ["নয়", "নয়"]], [10, ["দশ"]],
  [11, ["এগারো"]], [12, ["বারো"]], [13, ["তেরো"]], [14, ["চোদ্দ"]], [15, ["পনেরো"]], [16, ["ষোলো"]], [17, ["সতেরো"]], [18, ["আঠারো"]], [19, ["উনিশ"]],
  [20, ["কুড়ি", "বিশ"]], [25, ["পঁচিশ"]], [30, ["ত্রিশ", "তিরিশ"]], [40, ["চল্লিশ"]], [50, ["পঞ্চাশ"]], [60, ["ষাট"]], [70, ["সত্তর"]], [80, ["আশি"]], [90, ["নব্বই"]], [100, ["একশ", "একশো"]],
  // Tamil (fused "sixty-thousand" style words included)
  [1, ["ஒன்று", "ஒரு"]], [2, ["இரண்டு"]], [3, ["மூன்று"]], [4, ["நான்கு", "நாலு"]], [5, ["ஐந்து"]], [6, ["ஆறு"]], [7, ["ஏழு"]], [8, ["எட்டு"]], [9, ["ஒன்பது"]], [10, ["பத்து"]],
  [20, ["இருபது"]], [25, ["இருபத்தைந்து"]], [30, ["முப்பது"]], [40, ["நாற்பது"]], [50, ["ஐம்பது"]], [60, ["அறுபது"]], [70, ["எழுபது"]], [80, ["எண்பது"]], [90, ["தொண்ணூறு"]],
  [1000, ["ஓராயிரம்"]], [2000, ["இரண்டாயிரம்", "ரெண்டாயிரம்"]], [3000, ["மூவாயிரம்", "மூன்றாயிரம்"]], [4000, ["நாலாயிரம்", "நான்காயிரம்"]], [5000, ["ஐயாயிரம்", "ஐந்தாயிரம்"]],
  [6000, ["ஆறாயிரம்"]], [7000, ["ஏழாயிரம்"]], [8000, ["எட்டாயிரம்"]], [9000, ["ஒன்பதாயிரம்"]], [10000, ["பத்தாயிரம்"]], [20000, ["இருபதாயிரம்"]], [30000, ["முப்பதாயிரம்"]],
  [40000, ["நாற்பதாயிரம்"]], [50000, ["ஐம்பதாயிரம்"]], [60000, ["அறுபதாயிரம்"]], [70000, ["எழுபதாயிரம்"]], [80000, ["எண்பதாயிரம்"]], [90000, ["தொண்ணூறாயிரம்"]],
  // Telugu
  [1, ["ఒకటి", "ఒక"]], [2, ["రెండు"]], [3, ["మూడు"]], [4, ["నాలుగు"]], [5, ["ఐదు"]], [6, ["ఆరు"]], [7, ["ఏడు"]], [8, ["ఎనిమిది"]], [9, ["తొమ్మిది"]], [10, ["పది"]],
  [20, ["ఇరవై"]], [30, ["ముప్పై"]], [40, ["నలభై"]], [50, ["యాభై"]], [60, ["అరవై"]], [70, ["డెబ్బై"]], [80, ["ఎనభై"]], [90, ["తొంభై"]],
  // Gujarati
  [1, ["એક"]], [2, ["બે"]], [3, ["ત્રણ"]], [4, ["ચાર"]], [5, ["પાંચ"]], [6, ["છ"]], [7, ["સાત"]], [8, ["આઠ"]], [9, ["નવ"]], [10, ["દસ"]],
  [20, ["વીસ"]], [25, ["પચ્ચીસ", "પચીસ"]], [30, ["ત્રીસ"]], [40, ["ચાલીસ"]], [50, ["પચાસ"]], [60, ["સાઈઠ", "સાઠ"]], [70, ["સિત્તેર"]], [80, ["એંસી"]], [90, ["નેવું"]],
  // Kannada
  [1, ["ಒಂದು"]], [2, ["ಎರಡು"]], [3, ["ಮೂರು"]], [4, ["ನಾಲ್ಕು"]], [5, ["ಐದು"]], [6, ["ಆರು"]], [7, ["ಏಳು"]], [8, ["ಎಂಟು"]], [9, ["ಒಂಬತ್ತು"]], [10, ["ಹತ್ತು"]],
  [20, ["ಇಪ್ಪತ್ತು"]], [30, ["ಮೂವತ್ತು"]], [40, ["ನಲವತ್ತು"]], [50, ["ಐವತ್ತು"]], [60, ["ಅರವತ್ತು"]], [70, ["ಎಪ್ಪತ್ತು"]], [80, ["ಎಂಬತ್ತು"]], [90, ["ತೊಂಬತ್ತು"]],
  // Malayalam (fused thousands included)
  [1, ["ഒന്ന്", "ഒരു"]], [2, ["രണ്ട്"]], [3, ["മൂന്ന്"]], [4, ["നാല്"]], [5, ["അഞ്ച്"]], [6, ["ആറ്"]], [7, ["ഏഴ്"]], [8, ["എട്ട്"]], [9, ["ഒമ്പത്"]], [10, ["പത്ത്"]],
  [20, ["ഇരുപത്"]], [30, ["മുപ്പത്"]], [40, ["നാൽപത്"]], [50, ["അമ്പത്"]], [60, ["അറുപത്"]], [70, ["എഴുപത്"]], [80, ["എൺപത്"]], [90, ["തൊണ്ണൂറ്"]],
  [10000, ["പതിനായിരം"]], [20000, ["ഇരുപതിനായിരം"]], [30000, ["മുപ്പതിനായിരം"]], [40000, ["നാൽപതിനായിരം"]], [50000, ["അമ്പതിനായിരം"]], [60000, ["അറുപതിനായിരം"]],
  // Punjabi
  [1, ["ਇੱਕ", "ਇਕ"]], [2, ["ਦੋ"]], [3, ["ਤਿੰਨ"]], [4, ["ਚਾਰ"]], [5, ["ਪੰਜ"]], [6, ["ਛੇ"]], [7, ["ਸੱਤ"]], [8, ["ਅੱਠ"]], [9, ["ਨੌਂ"]], [10, ["ਦਸ"]],
  [20, ["ਵੀਹ"]], [25, ["ਪੱਚੀ"]], [30, ["ਤੀਹ"]], [40, ["ਚਾਲੀ"]], [50, ["ਪੰਜਾਹ"]], [60, ["ਸੱਠ"]], [70, ["ਸੱਤਰ"]], [80, ["ਅੱਸੀ"]], [90, ["ਨੱਬੇ"]],
  // Odia
  [1, ["ଏକ"]], [2, ["ଦୁଇ"]], [3, ["ତିନି"]], [4, ["ଚାରି"]], [5, ["ପାଞ୍ଚ"]], [6, ["ଛଅ"]], [7, ["ସାତ"]], [8, ["ଆଠ"]], [9, ["ନଅ"]], [10, ["ଦଶ"]],
  [20, ["କୋଡ଼ିଏ"]], [30, ["ତିରିଶ"]], [40, ["ଚାଳିଶ"]], [50, ["ପଚାଶ"]], [60, ["ଷାଠିଏ"]], [70, ["ସତୁରି"]], [80, ["ଅଶୀ"]], [90, ["ନବେ"]],
  // English
  [11, ["eleven"]], [12, ["twelve"]], [13, ["thirteen"]], [14, ["fourteen"]], [15, ["fifteen"]], [16, ["sixteen"]], [17, ["seventeen"]], [18, ["eighteen"]], [19, ["nineteen"]],
  [20, ["twenty"]], [30, ["thirty"]], [40, ["forty"]], [50, ["fifty"]], [60, ["sixty"]], [70, ["seventy"]], [80, ["eighty"]], [90, ["ninety"]],
];

const INDIC_MULT: [number, string[]][] = [
  [100, ["शंभर", "শ", "শো", "நூறு", "వంద", "నూరు", "સો", "ನೂರು", "നൂറ്", "ਸੌ", "ଶହେ"]],
  [1000, ["हजार", "হাজার", "ஆயிரம்", "వెయ్యి", "వేలు", "వేల", "હજાર", "ಸಾವಿರ", "ആയിരം", "ਹਜ਼ਾਰ", "ਹਜਾਰ", "ହଜାର"]],
  [100000, ["लाख", "লাখ", "লক্ষ", "லட்சம்", "இலட்சம்", "లక్ష", "లక్షలు", "లక్షల", "લાખ", "ಲಕ್ಷ", "ലക്ഷം", "ਲੱਖ", "ଲକ୍ଷ"]],
  [10000000, ["कोटी", "কোটি", "கோடி", "కోటి", "કરોડ", "ಕೋಟಿ", "കോടി", "ਕਰੋੜ", "କୋଟି"]],
];

const RAW_SMALL = new Map<string, number>();
const RAW_MULT = new Map<string, number>();
for (const [n, words] of INDIC_SMALL)
  for (const w of words) {
    const k = w.normalize("NFC");
    if (hasNonDevanagariIndic(k)) RAW_SMALL.set(k, n);
    else if (!SMALL.has(canon(k))) SMALL.set(canon(k), n);
  }
for (const [n, words] of INDIC_MULT)
  for (const w of words) {
    const k = w.normalize("NFC");
    if (hasNonDevanagariIndic(k)) RAW_MULT.set(k, n);
    else if (!MULTIPLIERS.has(canon(k))) MULTIPLIERS.set(canon(k), n);
  }

/**
 * Words whose canonical forms collide: canon() folds "th" -> "t", so "saat" (7)
 * and "saath" (60) both become "sat". Matched exactly, before canon().
 */
const EXACT_SMALL = new Map<string, number>([
  ["saat", 7], ["sat", 7], ["सात", 7],
  ["saath", 60], ["sath", 60], ["साठ", 60],
]);

function smallValue(t: string): number | undefined {
  return EXACT_SMALL.get(t.normalize("NFC").toLowerCase()) ?? RAW_SMALL.get(t.normalize("NFC")) ?? (hasNonDevanagariIndic(t) ? undefined : SMALL.get(canon(t)));
}
function multValue(t: string): number | undefined {
  return RAW_MULT.get(t.normalize("NFC")) ?? (hasNonDevanagariIndic(t) ? undefined : MULTIPLIERS.get(canon(t)));
}

const FRACTIONS = new Map<string, number>([
  [canon("dedh"), 1.5], [canon("डेढ़"), 1.5], [canon("derh"), 1.5], [canon("dhai"), 2.5], [canon("dhaai"), 2.5],
]);
const SAADHE = canon("saadhe");
const SAVA = canon("sava");
const PAUNE = canon("paune");

export function isNumberWord(word: string): boolean {
  const w = normalizeDigits(word).replace(/,/g, "");
  if (/^\d+$/.test(w)) return true;
  if (smallValue(w) !== undefined || multValue(w) !== undefined) return true;
  if (hasNonDevanagariIndic(w)) return false;
  const c = canon(w);
  return FRACTIONS.has(c) || c === SAADHE || c === SAVA || c === PAUNE;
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
    const c = hasNonDevanagariIndic(t) ? "" : canon(t);
    if (c && c === SAADHE) { pendingAdd = 0.5; continue; }
    if (c === SAVA) { pendingAdd = 0.25; continue; }
    if (c === PAUNE) { pendingAdd = -0.25; continue; }
    if (FRACTIONS.has(c)) { pendingFactor = FRACTIONS.get(c)!; found = true; continue; }
    const sv = smallValue(t);
    if (sv !== undefined) { current += sv; found = true; continue; }
    const mv = multValue(t);
    if (mv !== undefined) {
      const m = mv;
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
        const v = smallValue(d);
        return v !== undefined && v < 10 ? String(v) : "";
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
