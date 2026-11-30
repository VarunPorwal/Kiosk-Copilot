import { describe, expect, test } from "vitest";
import { runGuard } from "../../src/core/rules/guard";
import { pension, scholarship, incomeCertificate } from "../../src/core/recipes";
import type { FieldMap } from "../../src/core/types";

const fm = (o: Record<string, string>, source: "voice" | "aadhaar" = "voice"): FieldMap =>
  Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value, source, confidence: 0.9, updatedAt: 0 }]));

describe("year-of-birth-only policy", () => {
  test("pension: first-of-january policy offers a one-click fix", () => {
    const i = runGuard(pension, fm({ dob: "1956" }, "aadhaar")).issues.find((x) => x.ruleId === "dob-full")!;
    expect(i.severity).toBe("warn");
    expect(i.fix?.patch).toEqual({ dob: "1956-01-01" });
    expect(i.reason.hi).toContain("1 जनवरी");
  });
  test("scholarship: ask the applicant, no automatic fix", () => {
    const i = runGuard(scholarship, fm({ dob: "2005" })).issues.find((x) => x.ruleId === "dob-full")!;
    expect(i.fix).toBeUndefined();
  });
  test("income certificate: year only is allowed", () => {
    expect(runGuard(incomeCertificate, fm({ dob: "1970" })).issues.some((x) => x.ruleId === "dob-full")).toBe(false);
  });
  test("full dates raise no year-only issue and only one dob issue ever", () => {
    expect(runGuard(pension, fm({ dob: "1956-01-01" })).issues.some((x) => x.field === "dob" && x.ruleId !== "age-60")).toBe(false);
    expect(runGuard(pension, fm({ dob: "1956" })).issues.filter((x) => x.field === "dob" && x.ruleId !== "age-60")).toHaveLength(1);
  });
});

describe("name mismatch explains itself", () => {
  test("passbook variant names the reason in Hindi and English", () => {
    const fields: FieldMap = { ...fm({ accountHolderName: "Kamla Bai Verma" }), ...fm({ name: "Kamlabai Verma" }, "aadhaar") };
    const i = runGuard(pension, fields).issues.find((x) => x.ruleId === "name-passbook-match")!;
    expect(i.reason.en).toMatch(/'Bai' written joined/);
    expect(i.reason.hi).toContain("बाई");
    expect(i.fix?.patch).toEqual({ accountHolderName: "Kamlabai Verma" });
  });
  test("a different surname is flagged as a possibly different person, without a fix", () => {
    const fields: FieldMap = { ...fm({ accountHolderName: "Kamla Sharma" }), ...fm({ name: "Kamla Verma" }, "aadhaar") };
    const i = runGuard(pension, fields).issues.find((x) => x.ruleId === "name-passbook-match")!;
    expect(i.reason.en).toMatch(/someone else's account/);
    expect(i.fix).toBeUndefined();
  });
});
