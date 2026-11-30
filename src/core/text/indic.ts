/**
 * Indian scripts → Devanagari, so one transliterator (with schwa deletion)
 * serves every language. The Brahmic Unicode blocks (Bengali, Gurmukhi,
 * Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam) mirror the Devanagari
 * layout at 0x80 offsets; the few letters that don't line up are mapped here.
 */

export type Script = "Deva" | "Beng" | "Guru" | "Gujr" | "Orya" | "Taml" | "Telu" | "Knda" | "Mlym" | "Latn";

const BLOCKS: [Exclude<Script, "Latn">, number][] = [
  ["Deva", 0x0900],
  ["Beng", 0x0980],
  ["Guru", 0x0a00],
  ["Gujr", 0x0a80],
  ["Orya", 0x0b00],
  ["Taml", 0x0b80],
  ["Telu", 0x0c00],
  ["Knda", 0x0c80],
  ["Mlym", 0x0d00],
];

/** Dravidian scripts: the inherent vowel is pronounced, so no schwa deletion. */
export const DRAVIDIAN = new Set<Script>(["Taml", "Telu", "Knda", "Mlym"]);

export function hasIndic(s: string): boolean {
  return /[ऀ-ൿ]/.test(s);
}

/** Any Indian script other than Devanagari. */
export function hasNonDevanagariIndic(s: string): boolean {
  return /[ঀ-ൿ]/.test(s);
}

export function scriptOfChar(cp: number): Script | null {
  for (const [s, base] of BLOCKS) if (cp >= base && cp < base + 0x80) return s;
  return null;
}

/** Script of the first Indian letter in the text; Latin when there is none. */
export function scriptOf(text: string): Script {
  for (const ch of text) {
    const s = scriptOfChar(ch.codePointAt(0)!);
    if (s) return s;
  }
  return "Latn";
}

/** Letters that do not line up with Devanagari by offset. "" drops the sign. */
const SPECIAL: Record<number, string> = {
  // Bengali
  0x09ce: "त्", // khanda ta
  0x09f0: "र", // Assamese ra
  0x09f1: "व", // Assamese wa
  // Gurmukhi
  0x0a70: "ं", // tippi
  0x0a71: "", // addak (gemination)
  0x0a72: "इ",
  0x0a73: "उ",
  0x0a75: "", // yakash
  // Odia
  0x0b71: "व", // wa
  // Tamil
  0x0bd7: "", // au length mark
  // Telugu / Kannada length marks
  0x0c55: "",
  0x0c56: "",
  0x0cd5: "",
  0x0cd6: "",
  // Malayalam
  0x0d57: "", // au length mark
  0x0d4e: "र्", // dot reph
  0x0d7a: "ण्", // chillu nn
  0x0d7b: "न्", // chillu n
  0x0d7c: "र्", // chillu rr
  0x0d7d: "ल्", // chillu l
  0x0d7e: "ळ्", // chillu ll
  0x0d7f: "क्", // chillu k
};

/** Converts any Indian-script text to Devanagari letter by letter; other characters pass through. */
export function toDevanagari(text: string): string {
  let t = text.normalize("NFC").replace(/[‌‍]/g, "");
  // Malayalam clusters pronounced differently from their letters.
  t = t.replace(/ന്റ/g, "न्ट").replace(/റ്റ/g, "ट्ट");
  let out = "";
  for (const ch of t) {
    const cp = ch.codePointAt(0)!;
    if (cp < 0x0980 || cp > 0x0d7f) {
      out += ch;
      continue;
    }
    if (cp in SPECIAL) {
      out += SPECIAL[cp];
      continue;
    }
    const block = BLOCKS.find(([, base]) => cp >= base && cp < base + 0x80);
    out += block ? String.fromCodePoint(0x0900 + (cp - block[1])) : ch;
  }
  return out.normalize("NFC");
}

/** Converts the digits of every Indian script to ASCII. */
export function asciiDigits(s: string): string {
  return s.replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, (d) => String((d.codePointAt(0)! & 0x0f) - 6));
}
