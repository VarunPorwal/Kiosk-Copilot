/**
 * Merging values from different sources into one application, with a clear
 * priority: verified sources (Aadhaar, documents) are never overwritten by voice.
 */
import type { FieldMap, FieldValue, Source } from "./types";
import type { AadhaarIdentity } from "./aadhaar/secureQr";

const PRIORITY: Record<Source, number> = { operator: 5, aadhaar: 4, document: 3, profile: 2, voice: 1 };

export function mergeField(current: FieldValue | undefined, next: FieldValue): FieldValue {
  if (!current) return next;
  if (current.value === next.value) {
    return { ...current, confidence: Math.max(current.confidence, next.confidence) };
  }
  const nextWins = PRIORITY[next.source] > PRIORITY[current.source] || (next.source === current.source && next.source !== "aadhaar");
  if (nextWins) {
    return { ...next, conflicts: current.source === next.source ? current.conflicts : [...(current.conflicts ?? []), { value: current.value, source: current.source }] };
  }
  const conflicts = [...(current.conflicts ?? []).filter((c) => c.value !== next.value), { value: next.value, source: next.source }];
  return { ...current, conflicts };
}

export function mergeFields(current: FieldMap, incoming: Record<string, { value: string; confidence: number }>, source: Source): { fields: FieldMap; changed: string[] } {
  const fields: FieldMap = { ...current };
  const changed: string[] = [];
  const now = Date.now();
  for (const [key, v] of Object.entries(incoming)) {
    if (!v.value) continue;
    const merged = mergeField(fields[key], { value: v.value, source, confidence: v.confidence, updatedAt: now });
    if (merged.value !== fields[key]?.value || merged.conflicts?.length !== fields[key]?.conflicts?.length) changed.push(key);
    fields[key] = merged;
  }
  return { fields, changed };
}

/** Aadhaar QR identity -> application fields (source "aadhaar"). */
export function fieldsFromAadhaar(id: AadhaarIdentity): Record<string, { value: string; confidence: number }> {
  const out: Record<string, { value: string; confidence: number }> = {
    name: { value: id.name, confidence: 1 },
    dob: { value: id.dob, confidence: 1 },
    aadhaarLast4: { value: id.aadhaarLast4, confidence: 1 },
  };
  if (id.gender) out.gender = { value: id.gender, confidence: 1 };
  if (id.careOf) out.fatherName = { value: id.careOf, confidence: 0.95 };
  if (id.vtc || id.location) out.village = { value: id.vtc || id.location, confidence: 0.95 };
  if (id.district) out.district = { value: id.district, confidence: 1 };
  if (id.pin) out.pin = { value: id.pin, confidence: 1 };
  return out;
}

/** Plain value map (what gets filled into the portal). */
export function plainValues(fields: FieldMap): Record<string, string> {
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.value]));
}
