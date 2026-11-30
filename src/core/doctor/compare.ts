/**
 * Field comparison for Document Doctor.
 *
 * Names go through the shared Indian name normaliser (rules/names.ts) first,
 * so Document Doctor and Rejection Guard agree; local rules catch the extra
 * cases seen across documents (initials, dropped Bai / Devi).
 */
import type { Bilingual } from "../types";
import { jaroWinkler } from "../rules/similarity";
import { compareNames } from "../rules/names";

export type NameMatch = "same" | "variant" | "different";

export interface NameComparison {
  match: NameMatch;
  score: number;
  reasons: Bilingual[];
}

const HONORIFICS = new Set(["shri", "sri", "shree", "smt", "shrimati", "srimati", "kumari", "kum", "mr", "mrs", "ms", "miss", "dr", "late", "sh", "mohtarma", "janab"]);
const RELATION = /^(s|w|d|c)\s*\/\s*o\b[:\s]*/i;
const SUFFIXES = new Set(["bai", "devi", "kumari", "kumar", "ben", "bhai", "begum", "khatoon"]);
const VARIANTS: Record<string, string> = {
  md: "mohammad", mohd: "mohammad", mohammed: "mohammad", muhammad: "mohammad", mohamad: "mohammad",
  laxmi: "lakshmi", luxmi: "lakshmi", debi: "devi", kumaree: "kumari",
};

function tokens(name: string): string[] {
  return name
    .replace(RELATION, "")
    .toLowerCase()
    .replace(/\./g, " ")
    .replace(/[^a-zऀ-ൿ ]/g, " ")
    .split(/\s+/)
    .filter((t) => t && !HONORIFICS.has(t))
    .map((t) => VARIANTS[t] ?? t);
}

/** Initials like "S L Verma" against "Shankar Lal Verma" (or "Shankarlal Verma"). */
function initialsMatch(a: string[], b: string[]): boolean {
  const [short, long] = a.filter((t) => t.length === 1).length >= b.filter((t) => t.length === 1).length ? [a, b] : [b, a];
  if (!short.some((t) => t.length === 1)) return false;
  const lastShort = short[short.length - 1];
  const lastLong = long[long.length - 1];
  if (lastShort !== lastLong) return false;
  const initials = short.slice(0, -1).map((t) => t[0]).join("");
  const longFirst = long.slice(0, -1);
  const longInitials = longFirst.map((t) => t[0]).join("");
  if (initials === longInitials) return true;
  // "Shankarlal" read as "S L": split compound names on common joins (lal, bai, devi, kumar…)
  const split = longFirst.flatMap((t) => t.replace(/(lal|bai|devi|kumar|chand|nath|prasad|singh|ram)$/, " $1").trim().split(" "));
  return initials === split.map((t) => t[0]).join("");
}

export function compareNamesLocal(a: string, b: string): NameComparison {
  const shared = compareNames(a, b);
  const local = compareNamesRules(a, b);
  if (shared.match !== "different") {
    // Prefer the document-specific explanation (dropped Bai/Devi, initials) when the local rules found one.
    const specific = local.match === "variant" && local.score < 0.95;
    return { match: shared.match, score: shared.score, reasons: specific ? local.reasons : shared.reasons.map((r) => ({ en: r.en, hi: r.hi })) };
  }
  return local;
}

function compareNamesRules(a: string, b: string): NameComparison {
  const ta = tokens(a);
  const tb = tokens(b);
  const ja = ta.join(" ");
  const jb = tb.join(" ");
  if (!ja || !jb) return { match: "different", score: 0, reasons: [] };
  if (ja === jb) return { match: "same", score: 1, reasons: [] };
  const reasons: Bilingual[] = [];
  const ca = ta.join("");
  const cb = tb.join("");
  if (ca === cb) {
    reasons.push({ en: "Same name, but spaced differently (e.g. “Kamla Bai” vs “Kamlabai”)", hi: "नाम वही है, पर जोड़ अलग है (जैसे “कमला बाई” / “कमलाबाई”)" });
    return { match: "variant", score: 0.97, reasons };
  }
  // A suffix like Bai / Devi dropped or added.
  const strip = (t: string[]) => t.map((x) => x.replace(/(bai|devi|kumari|ben|begum)$/, "")).filter((x) => x && !SUFFIXES.has(x)).join("");
  if (strip(ta) === strip(tb)) {
    reasons.push({ en: "A suffix like “Bai” / “Devi” is missing in one document", hi: "एक दस्तावेज़ में “बाई” / “देवी” जैसा हिस्सा छूटा है" });
    return { match: "variant", score: 0.9, reasons };
  }
  if (initialsMatch(ta, tb)) {
    reasons.push({ en: "Initials used instead of the full name", hi: "पूरे नाम की जगह सिर्फ शुरुआती अक्षर लिखे हैं" });
    return { match: "variant", score: 0.85, reasons };
  }
  const score = jaroWinkler(ca, cb);
  if (score >= 0.9) {
    reasons.push({ en: "Spelling differs slightly", hi: "स्पेलिंग में थोड़ा फर्क है" });
    return { match: "variant", score, reasons };
  }
  reasons.push({ en: "Looks like a different name", hi: "यह अलग नाम लगता है" });
  return { match: "different", score, reasons };
}

/** Dates are stored as YYYY-MM-DD or YYYY. */
export function compareDates(a: string, b: string): { match: NameMatch; reason?: Bilingual } {
  if (a === b) return { match: "same" };
  const ya = a.slice(0, 4);
  const yb = b.slice(0, 4);
  const yearOnly = a.length === 4 || b.length === 4;
  if (ya === yb && yearOnly) return { match: "variant", reason: { en: "One document has only the year of birth", hi: "एक दस्तावेज़ में सिर्फ जन्म का साल है" } };
  if (ya === yb) return { match: "different", reason: { en: "Same year, different day or month", hi: "साल वही, पर दिन/महीना अलग" } };
  return { match: "different", reason: { en: `Different year of birth (${ya} vs ${yb})`, hi: `जन्म वर्ष अलग है (${ya} / ${yb})` } };
}

export function comparePlaces(a: string, b: string): { match: NameMatch; reason?: Bilingual } {
  const ca = a.toLowerCase().replace(/[^a-zऀ-ൿ]/g, "");
  const cb = b.toLowerCase().replace(/[^a-zऀ-ൿ]/g, "");
  if (ca === cb) return { match: "same" };
  if (jaroWinkler(ca, cb) >= 0.9 || ca.includes(cb) || cb.includes(ca)) return { match: "variant", reason: { en: "Place written slightly differently", hi: "जगह का नाम थोड़ा अलग लिखा है" } };
  return { match: "different", reason: { en: "Different place", hi: "अलग जगह लिखी है" } };
}

export function compareExact(a: string, b: string): { match: NameMatch; reason?: Bilingual } {
  return a.trim().toUpperCase() === b.trim().toUpperCase() ? { match: "same" } : { match: "different", reason: { en: "Values differ", hi: "मान अलग हैं" } };
}
