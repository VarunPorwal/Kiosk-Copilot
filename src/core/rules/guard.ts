/**
 * Rejection Guard: checks an application against its recipe before Submit.
 * Pure and fast (well under a millisecond for a 20-field form), so it re-runs
 * on every field change.
 */
import type { FieldMap, GuardIssue, GuardResult, Recipe, Rule } from "../types";
import { compactName, jaroWinkler, normalizeName } from "./similarity";

export function ageFrom(dob: string | undefined, today = new Date()): number | null {
  if (!dob) return null;
  const m = dob.match(/^(\d{4})(?:-(\d{2})-(\d{2}))?$/);
  if (!m) return null;
  const y = +m[1];
  const mo = m[2] ? +m[2] : 1;
  const d = m[3] ? +m[3] : 1;
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < mo || (today.getMonth() + 1 === mo && today.getDate() < d)) age--;
  return age;
}

function valueOf(fields: FieldMap, key: string): string | undefined {
  if (key === "age") {
    const a = ageFrom(fields.dob?.value);
    return a === null ? undefined : String(a);
  }
  const v = fields[key]?.value;
  return v === undefined || v === "" ? undefined : v;
}

function checkRule(rule: Rule, fields: FieldMap, documents: Set<string>): GuardIssue | null {
  const base = { ruleId: rule.id, severity: rule.severity, reason: rule.reason };
  switch (rule.type) {
    case "regex": {
      const v = valueOf(fields, rule.field);
      if (v === undefined) return null;
      if (new RegExp(rule.pattern).test(v)) return null;
      let fixed: string | null = null;
      if (rule.fix === "upper") fixed = v.toUpperCase().replace(/\s+/g, "");
      if (rule.fix === "digitsOnly") fixed = v.replace(/\D/g, "");
      const fixOk = fixed !== null && fixed !== v && new RegExp(rule.pattern).test(fixed);
      return {
        ...base,
        field: rule.field,
        fix: fixOk ? { label: { hi: `"${fixed}" करें`, en: `Change to "${fixed}"` }, patch: { [rule.field]: fixed! } } : undefined,
      };
    }
    case "range": {
      const v = valueOf(fields, rule.field);
      if (v === undefined) return null;
      const n = Number(v);
      if (!Number.isFinite(n)) return null;
      if ((rule.min !== undefined && n < rule.min) || (rule.max !== undefined && n > rule.max)) {
        return { ...base, field: rule.field === "age" ? "dob" : rule.field };
      }
      return null;
    }
    case "enum": {
      const v = valueOf(fields, rule.field);
      if (v === undefined || rule.values.includes(v)) return null;
      return { ...base, field: rule.field };
    }
    case "crossMatch": {
      const [a, b] = rule.fields;
      const va = valueOf(fields, a);
      const vb = valueOf(fields, b);
      if (!va || !vb) return null;
      if (normalizeName(va) === normalizeName(vb)) return null;
      const score = jaroWinkler(compactName(va), compactName(vb));
      const fromAadhaar = fields[a]?.source === "aadhaar";
      const patch = { [b]: va };
      if (score >= rule.threshold) {
        return {
          ...base,
          field: b,
          fix: {
            label: fromAadhaar ? { hi: "आधार वाली स्पेलिंग लगाएँ", en: "Use the Aadhaar spelling" } : { hi: "एक जैसा नाम करें", en: "Make the names match" },
            patch,
          },
        };
      }
      return {
        ...base,
        field: b,
        reason: { hi: "पासबुक और आधार पर अलग-अलग नाम हैं — क्या खाता किसी और का है?", en: "Passbook and Aadhaar show different names — is this someone else's account?" },
      };
    }
    case "docRequired":
      return documents.has(rule.doc) ? null : { ...base };
  }
}

export function runGuard(recipe: Recipe, fields: FieldMap, documents: Iterable<string> = []): GuardResult {
  const docs = new Set(documents);
  const missing = recipe.fields.filter((f) => f.required && !valueOf(fields, f.key)).map((f) => f.key);
  const issues: GuardIssue[] = [];
  for (const rule of recipe.rules) {
    const issue = checkRule(rule, fields, docs);
    if (issue) issues.push(issue);
  }
  // Fails first, then warnings; stable within each.
  issues.sort((x, y) => (x.severity === y.severity ? 0 : x.severity === "fail" ? -1 : 1));
  const verdict = issues.some((i) => i.severity === "fail") ? "red" : issues.length || missing.length ? "amber" : "green";
  return { verdict, issues, missing, checkedAt: Date.now() };
}
