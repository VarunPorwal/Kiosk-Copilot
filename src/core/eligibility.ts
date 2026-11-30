/**
 * Scheme Eligibility Advisor: runs every recipe's eligibility rules against a
 * person's known fields and lists schemes they may qualify for.
 */
import type { FieldMap, Recipe } from "./types";
import { RECIPES } from "./recipes";
import { runGuard } from "./rules/guard";

export interface Suggestion {
  recipe: Recipe;
  status: "likely" | "check";
  reasons: string[];
  missingDocs: string[];
}

const ELIGIBILITY_TYPES = new Set(["range", "enum"]);

export function suggestSchemes(fields: FieldMap, haveDocs: string[], exclude: string[] = []): Suggestion[] {
  const out: Suggestion[] = [];
  for (const recipe of RECIPES) {
    if (exclude.includes(recipe.id)) continue;
    const eligibilityRules = recipe.rules.filter((r) => ELIGIBILITY_TYPES.has(r.type));
    const result = runGuard({ ...recipe, rules: eligibilityRules }, fields, haveDocs);
    const blocking = result.issues.filter((i) => i.severity === "fail");
    if (blocking.length) continue;
    const unknown = eligibilityRules.filter((r) => "field" in r && !fields[r.field === "age" ? "dob" : r.field]?.value);
    const missingDocs = recipe.documents.filter((d) => !haveDocs.includes(d.id)).map((d) => d.label.hi);
    out.push({
      recipe,
      status: unknown.length ? "check" : "likely",
      reasons: unknown.length ? unknown.map((r) => r.reason.hi) : ["उपलब्ध जानकारी के अनुसार पात्र लगते हैं"],
      missingDocs,
    });
  }
  return out;
}
