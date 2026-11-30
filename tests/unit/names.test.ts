import { describe, expect, test } from "vitest";
import { compareNames } from "../../src/core/rules/names";

describe("Indian name normaliser", () => {
  test("identical apart from case/spacing is the same", () => {
    expect(compareNames("Kamlabai Verma", "kamlabai  verma").match).toBe("same");
  });
  test("Bai joined vs separate is a variant, explained", () => {
    const r = compareNames("Kamla Bai Verma", "Kamlabai Verma");
    expect(r.match).toBe("variant");
    expect(r.reasons[0].en).toMatch(/'Bai' written joined/);
    expect(r.reasons[0].hi).toContain("बाई");
  });
  test("Mohd vs Mohammad", () => {
    const r = compareNames("Mohd Arif Khan", "Mohammad Arif Khan");
    expect(r.match).toBe("variant");
    expect(r.reasons.map((x) => x.en).join()).toMatch(/Mohd' vs 'Mohammad/);
  });
  test("honorific and relation prefix", () => {
    expect(compareNames("Smt. Sunita Devi", "Sunita Devi").reasons[0].en).toMatch(/Title 'Smt'/);
    expect(compareNames("S/o Ramprasad Yadav", "Ramprasad Yadav").reasons.map((x) => x.en).join()).toMatch(/S\/o/);
  });
  test("initials against the full name", () => {
    const r = compareNames("R. K. Sharma", "Ram Kumar Sharma");
    expect(r.match).toBe("variant");
    expect(r.reasons.map((x) => x.en).join()).toMatch(/Initials 'R\. K\.' vs full 'Ram Kumar'/);
  });
  test("phonetic spellings", () => {
    expect(compareNames("Laxmi Bai", "Lakshmi Bai").match).toBe("variant");
    expect(compareNames("Geeta Bairagi", "Gita Bairagi").match).toBe("variant");
    expect(compareNames("Sita Devi", "Sita Debi").match).toBe("variant");
  });
  test("different first name or surname is a different person", () => {
    expect(compareNames("Ramesh Kumar", "Suresh Kumar").match).toBe("different");
    expect(compareNames("Pooja Yadav", "Pooja Sharma").match).toBe("different");
    expect(compareNames("Rajesh Patel", "Rajesh Patil").match).toBe("different");
  });
  test("word order and a missing middle name are variants", () => {
    expect(compareNames("Anil Kumar", "Kumar Anil").match).toBe("variant");
    expect(compareNames("Ram Kumar Sharma", "Ram Sharma").match).toBe("variant");
  });
});
