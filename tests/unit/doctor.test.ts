import { describe, expect, test } from "vitest";
import { compareNamesLocal, compareDates } from "../../src/core/doctor/compare";
import { demoDocuments, diagnose } from "../../src/core/doctor/diagnose";

describe("Document Doctor name comparison", () => {
  test("spacing variants are the same person", () => {
    expect(compareNamesLocal("Kamla Bai Verma", "Kamlabai Verma").match).toBe("variant");
    expect(compareNamesLocal("Shankar Lal Verma", "Shankarlal Verma").match).toBe("variant");
  });
  test("dropped suffix and initials are variants", () => {
    expect(compareNamesLocal("Kamla Verma", "Kamlabai Verma").match).toBe("variant");
    expect(compareNamesLocal("S. L. Verma", "Shankarlal Verma").match).toBe("variant");
  });
  test("honorifics and Mohd are normalised", () => {
    // The shared normaliser treats these as the same person written differently (never a conflict).
    expect(compareNamesLocal("Smt. Kamlabai Verma", "Kamlabai Verma").match).not.toBe("different");
    expect(compareNamesLocal("Mohd Arif Khan", "Mohammad Arif Khan").match).not.toBe("different");
  });
  test("different people are different", () => {
    expect(compareNamesLocal("Ramesh Kumar", "Kamlabai Verma").match).toBe("different");
  });
  test("dates: year-only vs full date with same year is a variant; different years conflict", () => {
    expect(compareDates("1962", "1962-03-14").match).toBe("variant");
    expect(compareDates("1960-01-01", "1962").match).toBe("different");
  });
});

describe("Document Doctor diagnosis", () => {
  const d = diagnose(demoDocuments());

  test("Aadhaar is the reference for name and DOB", () => {
    expect(d.reference.name?.docId).toBe("demo-aadhaar");
    expect(d.reference.dob?.docId).toBe("demo-aadhaar");
  });

  test("matrix marks the passbook name as a variant and the ration DOB as a conflict", () => {
    expect(d.cells["demo-passbook"].name.status).toBe("variant");
    expect(d.cells["demo-ration"].dob.status).toBe("conflict");
    expect(d.cells["demo-income"].fatherName.status).toBe("variant");
  });

  test("fix-first puts the passbook name (DBT) at the top", () => {
    expect(d.fixes[0].docKind).toBe("passbook");
    expect(d.fixes[0].field).toBe("name");
    expect(d.fixes[0].to).toBe("Kamlabai Verma");
    expect(d.fixes[0].severity).toBe("high");
  });

  test("Aadhaar year-only DOB is flagged", () => {
    expect(d.fixes.some((f) => f.docKind === "aadhaar" && f.field === "dob")).toBe(true);
  });

  test("fixes are ranked consecutively", () => {
    expect(d.fixes.map((f) => f.rank)).toEqual(d.fixes.map((_, i) => i + 1));
    expect(d.summary.conflicts).toBeGreaterThan(0);
  });
});
