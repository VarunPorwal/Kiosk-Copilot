/**
 * Devanagari -> Latin transliteration tuned for Indian names as they are
 * written on government forms (Kamla, Ramesh, Mohammad), with Hindi schwa
 * deletion. It is a fallback: with a key, Sarvam's transliteration is used.
 */

const VOWELS: Record<string, string> = {
  "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri",
  "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऑ": "o",
};

const MATRAS: Record<string, string> = {
  "ा": "aa", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri",
  "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o", "ॅ": "e",
};

const CONSONANTS: Record<string, string> = {
  "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "n",
  "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "n",
  "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n",
  "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
  "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
  "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh",
  "ष": "sh", "स": "s", "ह": "h", "ळ": "l",
  "क़": "q", "ख़": "kh", "ग़": "g", "ज़": "z", "ड़": "d", "ढ़": "rh", "फ़": "f", "य़": "y",
};

const NUKTA_BASE: Record<string, string> = {
  "क": "क़", "ख": "ख़", "ग": "ग़", "ज": "ज़", "ड": "ड़", "ढ": "ढ़", "फ": "फ़", "य": "य़",
};

const DIGITS: Record<string, string> = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
};

const HALANT = "्";
const ANUSVARA = "ं";
const CHANDRABINDU = "ँ";
const VISARGA = "ः";
const NUKTA = "़";

type Unit = { kind: "C"; c: string; vowel: string | null; halant: boolean } | { kind: "V"; v: string } | { kind: "X"; s: string };

export function hasDevanagari(s: string): boolean {
  return /[ऀ-ॿ]/.test(s);
}

/** Converts Devanagari digits to ASCII digits. */
export function normalizeDigits(s: string): string {
  return s.replace(/[०-९]/g, (d) => DIGITS[d] ?? d);
}

function parseWord(word: string): Unit[] {
  const chars = Array.from(word.normalize("NFC"));
  const units: Unit[] = [];
  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i];
    if (chars[i + 1] === NUKTA && NUKTA_BASE[ch]) {
      ch = NUKTA_BASE[ch];
      i++;
    }
    if (CONSONANTS[ch]) {
      units.push({ kind: "C", c: CONSONANTS[ch], vowel: "a", halant: false });
    } else if (MATRAS[ch]) {
      const last = units[units.length - 1];
      if (last && last.kind === "C") last.vowel = MATRAS[ch];
    } else if (ch === HALANT) {
      const last = units[units.length - 1];
      if (last && last.kind === "C") {
        last.vowel = null;
        last.halant = true;
      }
    } else if (VOWELS[ch]) {
      units.push({ kind: "V", v: VOWELS[ch] });
    } else if (ch === ANUSVARA || ch === CHANDRABINDU) {
      units.push({ kind: "X", s: "n" });
    } else if (ch === VISARGA) {
      units.push({ kind: "X", s: "h" });
    } else if (DIGITS[ch]) {
      units.push({ kind: "X", s: DIGITS[ch] });
    } else {
      units.push({ kind: "X", s: ch });
    }
  }
  return units;
}

function hasVowelSound(u: Unit | undefined): boolean {
  if (!u) return false;
  if (u.kind === "V") return true;
  if (u.kind === "C") return u.vowel !== null;
  return false;
}

/**
 * Hindi schwa deletion:
 *  - the inherent "a" of the last consonant of a word is silent
 *  - in V C(a) C V, the middle schwa is silent (kamala -> kamla)
 */
function applySchwaDeletion(units: Unit[]): void {
  const cIdx = units.map((u, i) => (u.kind === "C" ? i : -1)).filter((i) => i >= 0);
  if (cIdx.length === 0) return;
  const last = units[cIdx[cIdx.length - 1]] as Extract<Unit, { kind: "C" }>;
  const lastIsFinal = cIdx[cIdx.length - 1] === units.length - 1;
  if (lastIsFinal && last.vowel === "a" && units.length > 1) last.vowel = null;

  // Right to left so earlier deletions see the final shape.
  for (let k = units.length - 2; k >= 1; k--) {
    const u = units[k];
    if (u.kind !== "C" || u.vowel !== "a") continue;
    const prev = units[k - 1];
    const next = units[k + 1];
    const afterNext = units[k + 2];
    const prevHasVowel = hasVowelSound(prev) || (prev.kind === "X" && prev.s === "n");
    const nextIsCV = next?.kind === "C" && next.vowel !== null && !next.halant;
    if (prevHasVowel && nextIsCV && afterNext?.kind !== "X") {
      u.vowel = null;
    }
  }
}

function render(units: Unit[]): string {
  let out = "";
  for (const u of units) {
    if (u.kind === "C") out += u.c + (u.vowel ?? "");
    else if (u.kind === "V") out += u.v;
    else out += u.s;
  }
  return out;
}

/** Name-style romanisation: long vowels shortened the way names are usually spelt. */
function nameStyle(latin: string): string {
  return latin
    .replace(/aa/g, "a")
    .replace(/ee(?=.)/g, "i")
    .replace(/ee$/g, "i")
    .replace(/oo/g, "u")
    .replace(/w/g, "v")
    .replace(/iy$/g, "iya");
}

export function transliterateWord(word: string, style: "name" | "plain" = "plain"): string {
  if (!hasDevanagari(word)) return word;
  const units = parseWord(word);
  applySchwaDeletion(units);
  const latin = render(units);
  return style === "name" ? nameStyle(latin) : latin;
}

/** Transliterates every Devanagari word in a string, leaving Latin text alone. */
export function transliterate(text: string, style: "name" | "plain" = "plain"): string {
  return text
    .split(/(\s+)/)
    .map((w) => (hasDevanagari(w) ? transliterateWord(w, style) : w))
    .join("");
}

/** Common name spellings that schwa rules get wrong; applied after transliteration. */
const NAME_FIXES: Record<string, string> = {
  mohammad: "Mohammad", mohmmad: "Mohammad", muhammad: "Mohammad",
  bai: "Bai", devi: "Devi", kumari: "Kumari", kumar: "Kumar",
  varma: "Verma", sharma: "Sharma", yadav: "Yadav", singh: "Singh", sinh: "Singh",
  puja: "Pooja", sihor: "Sehore", ashta: "Ashta", bhopal: "Bhopal",
};

export function toTitleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => NAME_FIXES[w] ?? w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Devanagari or Latin name -> "Title Case" Latin name as forms expect. */
export function romanizeName(name: string): string {
  return toTitleCase(transliterate(name.trim(), "name"));
}
