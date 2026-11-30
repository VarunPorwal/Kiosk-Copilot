/**
 * Indian name normaliser for Rejection Guard.
 *
 * Portals compare names as exact strings, so "Kamla Bai Verma" on a passbook
 * vs "Kamlabai Verma" on Aadhaar bounces a payment. This module decides whether
 * two spellings are the SAME string, a VARIANT of the same person's name
 * (fixable by copying one spelling), or a DIFFERENT name — and explains why in
 * plain words (English + Hindi).
 */
import { jaroWinkler } from "./similarity";

export type NameMatch = "same" | "variant" | "different";

export interface NameReason {
  en: string;
  hi: string;
}

export interface NameComparison {
  match: NameMatch;
  /** 0..1 similarity of the normalised names (token order ignored). */
  score: number;
  reasons: NameReason[];
}

const HONORIFICS = new Set(["shri", "shree", "sri", "sh", "smt", "shrimati", "srimati", "kumari", "km", "kum", "mr", "mrs", "ms", "miss", "dr", "late", "sushri", "श्री", "श्रीमती", "कुमारी", "सुश्री", "स्व", "स्वर्गीय", "डॉ"]);

/** Suffixes that are written both joined ("Kamlabai") and separate ("Kamla Bai"). */
const JOINABLE = ["kumari", "kumar", "prasad", "singh", "chand", "devi", "bhai", "nath", "bai", "lal", "ram", "das", "ben"];

/** Whole-token spellings of the same name. */
const CANONICAL: Record<string, string> = {
  mohd: "mohammad", md: "mohammad", mohammed: "mohammad", muhammad: "mohammad", mohamad: "mohammad", mohamed: "mohammad", muhammed: "mohammad",
  laxmi: "lakshmi", lakshmee: "lakshmi", luxmi: "lakshmi",
  debi: "devi",
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Phonetic key: spellings that sound the same compare equal. */
function key(t: string): string {
  return t
    .replace(/chh/g, "ch")
    .replace(/sh/g, "s")
    .replace(/w/g, "v")
    .replace(/ph/g, "f")
    .replace(/z/g, "j")
    .replace(/aa/g, "a")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/(.)\1+/g, "$1")
    .replace(/^kumari$/, "kumar");
}

interface Tok {
  raw: string; // as written (lower case), for reasons
  key: string;
}

interface Prepared {
  toks: Tok[];
  honorifics: string[];
  relation: string | null;
  joined: string[]; // suffixes that were written joined
  canonicalised: [string, string][]; // [from, to]
}

function prepare(name: string): Prepared {
  let s = name.normalize("NFC").toLowerCase();
  let relation: string | null = null;
  const rel = s.match(/(^|\s)([scdw])\s*\/\s*o\b\.?/);
  if (rel) {
    relation = `${rel[2].toUpperCase()}/o`;
    s = s.replace(rel[0], " ");
  }
  s = s.replace(/[.,'’()\-_/]/g, " ").replace(/\s+/g, " ").trim();
  const honorifics: string[] = [];
  const joined: string[] = [];
  const canonicalised: [string, string][] = [];
  const toks: Tok[] = [];
  for (const w of s.split(" ").filter(Boolean)) {
    if (HONORIFICS.has(w)) {
      honorifics.push(w);
      continue;
    }
    let word = w;
    if (CANONICAL[word]) {
      canonicalised.push([word, CANONICAL[word]]);
      word = CANONICAL[word];
    }
    // Split a joined suffix: "kamlabai" -> "kamla" + "bai", "shankarlal" -> "shankar" + "lal".
    const suf = JOINABLE.find((x) => word.length >= x.length + 3 && word.endsWith(x));
    if (suf) {
      const stem = word.slice(0, -suf.length);
      joined.push(suf);
      toks.push({ raw: stem, key: key(stem) }, { raw: suf, key: key(suf) });
    } else {
      toks.push({ raw: word, key: key(word) });
    }
  }
  return { toks, honorifics, relation, joined, canonicalised };
}

function sortedKey(toks: Tok[]): string {
  return toks
    .map((t) => t.key)
    .sort()
    .join(" ");
}

/** Removes matching tokens from both lists (exact key, then initials). */
function align(a: Tok[], b: Tok[]) {
  const ua = [...a];
  const ub = [...b];
  for (let i = ua.length - 1; i >= 0; i--) {
    const j = ub.findIndex((t) => t.key === ua[i].key);
    if (j >= 0) {
      ua.splice(i, 1);
      ub.splice(j, 1);
    }
  }
  const initials: { initial: string; full: string }[] = [];
  const matchInitials = (from: Tok[], to: Tok[]) => {
    for (let i = from.length - 1; i >= 0; i--) {
      if (from[i].raw.length !== 1) continue;
      const j = to.findIndex((t) => t.raw.length > 1 && t.raw.startsWith(from[i].raw));
      if (j >= 0) {
        initials.unshift({ initial: from[i].raw.toUpperCase(), full: cap(to[j].raw) });
        from.splice(i, 1);
        to.splice(j, 1);
      }
    }
  };
  matchInitials(ua, ub);
  matchInitials(ub, ua);
  return { ua, ub, initials };
}

export function compareNames(a: string, b: string): NameComparison {
  const flat = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  if (flat(a) === flat(b)) return { match: "same", score: 1, reasons: [] };

  const pa = prepare(a);
  const pb = prepare(b);
  const reasons: NameReason[] = [];
  const score = jaroWinkler(sortedKey(pa.toks), sortedKey(pb.toks));

  if (pa.honorifics.length !== pb.honorifics.length || pa.honorifics.join() !== pb.honorifics.join()) {
    const h = cap((pa.honorifics[0] ?? pb.honorifics[0] ?? "").replace(/^sh$/, "Sh"));
    reasons.push({ en: `Title '${h}' written in one name only`, hi: `एक नाम में '${h}' लिखा है, दूसरे में नहीं` });
  }
  if (pa.relation !== pb.relation) {
    const r = pa.relation ?? pb.relation;
    reasons.push({ en: `Relation prefix '${r}' in one name only`, hi: `एक नाम में '${r}' लिखा है, दूसरे में नहीं` });
  }
  const joinedDiff = [...new Set([...pa.joined, ...pb.joined])].filter((s) => pa.joined.includes(s) !== pb.joined.includes(s));
  for (const s of joinedDiff) {
    const hiSuf: Record<string, string> = { bai: "बाई", devi: "देवी", kumar: "कुमार", kumari: "कुमारी", singh: "सिंह", lal: "लाल", ram: "राम", das: "दास", prasad: "प्रसाद", nath: "नाथ", chand: "चंद", ben: "बेन", bhai: "भाई" };
    reasons.push({ en: `'${cap(s)}' written joined in one, separate in the other`, hi: `एक में '${hiSuf[s] ?? s}' जुड़ा है, दूसरे में अलग` });
  }
  const canonDiff = [...pa.canonicalised, ...pb.canonicalised].filter(([from]) => !(pa.canonicalised.some(([f]) => f === from) && pb.canonicalised.some(([f]) => f === from)));
  for (const [from, to] of canonDiff.slice(0, 1)) {
    reasons.push({ en: `'${cap(from)}' vs '${cap(to)}' (same name, different spelling)`, hi: `'${cap(from)}' और '${cap(to)}' (एक ही नाम, अलग स्पेलिंग)` });
  }

  const { ua, ub, initials } = align(pa.toks, pb.toks);
  if (initials.length) {
    const ini = initials.map((x) => `${x.initial}.`).join(" ");
    const full = initials.map((x) => x.full).join(" ");
    reasons.push({ en: `Initials '${ini}' vs full '${full}'`, hi: `एक में शुरुआती अक्षर '${ini}', दूसरे में पूरा '${full}'` });
  }

  if (!ua.length && !ub.length) {
    const orderA = pa.toks.map((t) => t.key).join(" ");
    const orderB = pb.toks.map((t) => t.key).join(" ");
    if (!initials.length && orderA !== orderB && sortedKey(pa.toks) === sortedKey(pb.toks) && !joinedDiff.length) {
      reasons.push({ en: "Same words in a different order", hi: "वही शब्द, अलग क्रम में" });
    }
    if (!reasons.length) reasons.push({ en: `Spelling differs: '${a.trim()}' vs '${b.trim()}'`, hi: `स्पेलिंग अलग है: '${a.trim()}' और '${b.trim()}'` });
    return { match: "variant", score, reasons };
  }

  // Surname (last word) must be the same name, or it is a different person.
  const lastA = pa.toks[pa.toks.length - 1];
  const lastB = pb.toks[pb.toks.length - 1];
  if (lastA && lastB && pa.toks.length > 1 && pb.toks.length > 1 && lastA.key !== lastB.key && ua.includes(lastA) && ub.includes(lastB)) {
    reasons.push({ en: `Different surname: '${cap(lastA.raw)}' vs '${cap(lastB.raw)}'`, hi: `उपनाम अलग है: '${cap(lastA.raw)}' और '${cap(lastB.raw)}'` });
    return { match: "different", score, reasons };
  }

  // Pair remaining words by similarity; close pairs are spelling slips.
  const restB = [...ub];
  const unpairedA: Tok[] = [];
  for (const t of ua) {
    let best = -1;
    let bestScore = 0;
    restB.forEach((u, j) => {
      const sc = jaroWinkler(t.key, u.key);
      if (sc > bestScore) {
        bestScore = sc;
        best = j;
      }
    });
    if (best >= 0 && bestScore >= 0.88) {
      reasons.push({ en: `Spelling differs: '${cap(t.raw)}' vs '${cap(restB[best].raw)}'`, hi: `स्पेलिंग अलग है: '${cap(t.raw)}' और '${cap(restB[best].raw)}'` });
      restB.splice(best, 1);
    } else unpairedA.push(t);
  }

  if (!unpairedA.length && !restB.length) return { match: "variant", score, reasons };

  // One name has an extra word (e.g. a middle name) and nothing contradicts.
  if (!unpairedA.length || !restB.length) {
    const extra = (unpairedA.length ? unpairedA : restB).map((t) => cap(t.raw)).join(" ");
    const shorter = Math.min(pa.toks.length, pb.toks.length);
    if (shorter >= 2) {
      reasons.push({ en: `'${extra}' is missing in one name`, hi: `एक नाम में '${extra}' नहीं है` });
      return { match: "variant", score, reasons };
    }
  }

  const firstDiff = [...unpairedA, ...restB].map((t) => cap(t.raw)).join(", ");
  reasons.push({ en: `Different name: ${firstDiff}`, hi: `अलग नाम: ${firstDiff}` });
  return { match: "different", score, reasons };
}
