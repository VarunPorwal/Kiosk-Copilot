/**
 * Document Doctor: compares one person's details across all their documents,
 * builds a field × document matrix, and ranks what to correct first so an
 * application isn't rejected later.
 */
import type { Bilingual } from "../types";
import { DOCS, DOC_FIELDS, FIELD_LABEL, type DocField, type DocKind } from "./documents";
import { compareDates, compareExact, compareNamesLocal, comparePlaces, type NameMatch } from "./compare";

export interface FamilyDoc {
  id: string;
  kind: DocKind;
  values: Partial<Record<DocField, string>>;
  source: "qr" | "photo" | "manual" | "demo" | "vault";
}

export type CellStatus = "reference" | "ok" | "variant" | "conflict" | "missing" | "na";

export interface Cell {
  value?: string;
  status: CellStatus;
  note?: Bilingual;
}

export interface FixAction {
  rank: number;
  docId: string;
  docKind: DocKind;
  field: DocField;
  from: string;
  to: string;
  severity: "high" | "medium";
  why: Bilingual;
  where: Bilingual;
  blocks: Bilingual[];
}

export interface Diagnosis {
  fields: DocField[];
  docs: FamilyDoc[];
  cells: Record<string, Record<DocField, Cell>>;
  reference: Partial<Record<DocField, { docId: string; value: string }>>;
  fixes: FixAction[];
  summary: { conflicts: number; variants: number; ok: number };
}

const SCHEME = {
  pension: { en: "Old Age Pension", hi: "वृद्धावस्था पेंशन" },
  scholarship: { en: "Post-Matric Scholarship", hi: "छात्रवृत्ति" },
  income: { en: "Income Certificate", hi: "आय प्रमाण पत्र" },
  dbt: { en: "DBT payments", hi: "DBT भुगतान" },
  ration: { en: "Ration / Samagra benefits", hi: "राशन / समग्र लाभ" },
};

function compareField(field: DocField, a: string, b: string): { match: NameMatch; reason?: Bilingual } {
  if (field === "name" || field === "fatherName") {
    const r = compareNamesLocal(a, b);
    return { match: r.match, reason: r.reasons[0] };
  }
  if (field === "dob") return compareDates(a, b);
  if (field === "village") return comparePlaces(a, b);
  return compareExact(a, b);
}

/** The most authoritative document that has a value for the field. Full dates beat year-only at equal authority. */
function pickReference(field: DocField, docs: FamilyDoc[]) {
  let best: { docId: string; value: string; score: number } | null = null;
  for (const d of docs) {
    const v = d.values[field]?.trim();
    if (!v) continue;
    let score = DOCS[d.kind].authority[field] ?? 0;
    if (field === "dob" && v.length > 4) score += 0.5;
    if (!best || score > best.score) best = { docId: d.id, value: v, score };
  }
  return best ? { docId: best.docId, value: best.value } : undefined;
}

function whyFor(field: DocField, kind: DocKind, status: "variant" | "conflict"): { why: Bilingual; blocks: Bilingual[]; severity: "high" | "medium" } {
  if (field === "name" && kind === "passbook") {
    return {
      why: { en: "The bank account name must match Aadhaar exactly, or DBT payments (pension, scholarship) bounce.", hi: "बैंक खाते का नाम आधार से हूबहू मिलना चाहिए, वरना DBT भुगतान (पेंशन, छात्रवृत्ति) अटक जाता है।" },
      blocks: [SCHEME.dbt, SCHEME.pension, SCHEME.scholarship],
      severity: "high",
    };
  }
  if (field === "name") {
    return {
      why: { en: "Different name spellings across documents get applications sent back at verification.", hi: "दस्तावेज़ों में नाम की अलग स्पेलिंग से सत्यापन में आवेदन लौट आता है।" },
      blocks: kind === "ration" ? [SCHEME.ration, SCHEME.pension] : [SCHEME.scholarship, SCHEME.income],
      severity: status === "conflict" ? "high" : "medium",
    };
  }
  if (field === "fatherName") {
    return {
      why: { en: "Father / husband name must match for income, caste and scholarship verification.", hi: "आय, जाति और छात्रवृत्ति सत्यापन में पिता / पति का नाम एक जैसा होना चाहिए।" },
      blocks: [SCHEME.income, SCHEME.scholarship],
      severity: status === "conflict" ? "high" : "medium",
    };
  }
  if (field === "dob") {
    return {
      why: { en: "A conflicting date of birth blocks age proof — pension applications get rejected.", hi: "जन्म तिथि अलग होने से आयु प्रमाण अटकता है — पेंशन आवेदन अस्वीकार हो जाता है।" },
      blocks: [SCHEME.pension, SCHEME.scholarship],
      severity: status === "conflict" ? "high" : "medium",
    };
  }
  if (field === "village" || field === "pin") {
    return {
      why: { en: "Address mismatches cause residence checks to fail for state schemes.", hi: "पता अलग होने से राज्य योजनाओं में निवास सत्यापन फेल होता है।" },
      blocks: [SCHEME.income, SCHEME.ration],
      severity: "medium",
    };
  }
  return { why: { en: "Gender differs between documents.", hi: "दस्तावेज़ों में लिंग अलग है।" }, blocks: [SCHEME.pension], severity: "high" };
}

export function diagnose(docs: FamilyDoc[]): Diagnosis {
  const cells: Diagnosis["cells"] = {};
  const reference: Diagnosis["reference"] = {};
  const fixes: Omit<FixAction, "rank">[] = [];
  let conflicts = 0;
  let variants = 0;
  let ok = 0;

  for (const field of DOC_FIELDS) reference[field] = pickReference(field, docs);

  for (const d of docs) {
    cells[d.id] = {} as Record<DocField, Cell>;
    for (const field of DOC_FIELDS) {
      const v = d.values[field]?.trim();
      const ref = reference[field];
      if (!v) {
        cells[d.id][field] = { status: DOCS[d.kind].carries.includes(field) && ref ? "missing" : "na" };
        continue;
      }
      if (!ref || ref.docId === d.id) {
        cells[d.id][field] = { value: v, status: "reference" };
        continue;
      }
      const cmp = compareField(field, v, ref.value);
      if (cmp.match === "same") {
        ok++;
        cells[d.id][field] = { value: v, status: "ok" };
        continue;
      }
      const status = cmp.match === "variant" ? "variant" : "conflict";
      if (status === "variant") variants++;
      else conflicts++;
      cells[d.id][field] = { value: v, status, note: cmp.reason };
      const w = whyFor(field, d.kind, status);
      fixes.push({ docId: d.id, docKind: d.kind, field, from: v, to: ref.value, severity: w.severity, why: w.why, where: DOCS[d.kind].fixAt, blocks: w.blocks });
    }
  }

  // Aadhaar with year of birth only: many portals need a full date.
  const aadhaar = docs.find((d) => d.kind === "aadhaar");
  const yob = aadhaar?.values.dob?.trim();
  if (aadhaar && yob && yob.length === 4) {
    const fuller = docs.find((d) => d.id !== aadhaar.id && d.values.dob && d.values.dob.length > 4 && d.values.dob.startsWith(yob));
    fixes.push({
      docId: aadhaar.id,
      docKind: "aadhaar",
      field: "dob",
      from: yob,
      to: fuller?.values.dob ?? `${yob}-DD-MM`,
      severity: "medium",
      why: { en: "Aadhaar has only the year of birth; portals that need a full date may reject or ask for age proof.", hi: "आधार में सिर्फ जन्म वर्ष है; जिन पोर्टल पर पूरी तारीख चाहिए, वहाँ आवेदन अटक सकता है।" },
      where: { en: "Aadhaar Seva Kendra with a birth certificate or school record", hi: "आधार सेवा केंद्र — जन्म प्रमाण पत्र या स्कूल रिकॉर्ड के साथ" },
      blocks: [SCHEME.pension],
    });
  }

  // Rank: high severity first, then the ones that block more schemes, then less authoritative documents first (easier to fix).
  const ranked = fixes
    .sort((a, b) => {
      if (a.severity !== b.severity) return a.severity === "high" ? -1 : 1;
      if (a.blocks.length !== b.blocks.length) return b.blocks.length - a.blocks.length;
      return (DOCS[a.docKind].authority[a.field] ?? 0) - (DOCS[b.docKind].authority[b.field] ?? 0);
    })
    .map((f, i) => ({ ...f, rank: i + 1 }));

  return { fields: DOC_FIELDS, docs, cells, reference, fixes: ranked, summary: { conflicts, variants, ok } };
}

export { FIELD_LABEL };

/** A synthetic family whose documents disagree — for demos without photos. */
export function demoDocuments(): FamilyDoc[] {
  return [
    { id: "demo-aadhaar", kind: "aadhaar", source: "demo", values: { name: "Kamlabai Verma", fatherName: "Shankarlal Verma", dob: "1962", gender: "F", village: "Ashta", pin: "466116" } },
    { id: "demo-passbook", kind: "passbook", source: "demo", values: { name: "Kamla Bai Verma", village: "Ashta" } },
    { id: "demo-ration", kind: "ration", source: "demo", values: { name: "Kamla Verma", fatherName: "Shankar Lal Verma", dob: "1960-01-01", village: "Ashta" } },
    { id: "demo-income", kind: "incomeCert", source: "demo", values: { name: "Kamlabai Verma", fatherName: "S. L. Verma", village: "Ashta, Sehore" } },
  ];
}
