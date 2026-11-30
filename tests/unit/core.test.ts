import { describe, expect, test } from "vitest";
import { extractFields, allowedFor } from "../../src/core/extractor/hinglish";
import { pension, scholarship, incomeCertificate } from "../../src/core/recipes";
import { runGuard, ageFrom } from "../../src/core/rules/guard";
import { decodeSecureQr, encodeSyntheticQr, DEMO_AADHAAR } from "../../src/core/aadhaar/secureQr";
import { mergeFields, fieldsFromAadhaar } from "../../src/core/application";
import { buildReadback, parseConfirmation, speakDate } from "../../src/core/readback";
import { suggestSchemes } from "../../src/core/eligibility";
import { jaroWinkler } from "../../src/core/rules/similarity";
import type { FieldMap } from "../../src/core/types";
import { parseNumberTokens, isNumberWord } from "../../src/core/text/numbers";

const fm = (o: Record<string, string>, source: "voice" | "aadhaar" = "voice"): FieldMap =>
  Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value, source, confidence: 0.9, updatedAt: 0 }]));

describe("Hinglish extractor", () => {
  test("Devanagari utterance from the demo story", () => {
    const r = extractFields(
      "मेरा नाम कमला बाई वर्मा है, पति का नाम शंकरलाल वर्मा, बैंक एसबीआई आष्टा, खाता नंबर 3012 4578 901, साल की आमदनी पच्चीस हज़ार",
    );
    expect(r.fields.name.value).toBe("Kamla Bai Verma");
    expect(r.fields.fatherName.value).toBe("Shankarlal Verma");
    expect(r.fields.bankName.value).toBe("State Bank of India");
    expect(r.fields.accountNumber.value).toBe("30124578901");
    expect(r.fields.annualIncome.value).toBe("25000");
    expect(r.fields.nameHi.value).toBe("कमला बाई वर्मा");
  });

  test("Hinglish in Latin script with mobile, IFSC and PIN", () => {
    const r = extractFields("mera naam Pooja Yadav hai, mobile 98765 43210, IFSC SBIN0030127, pin code 466116, OBC category, mahila");
    expect(r.fields.name.value).toBe("Pooja Yadav");
    expect(r.fields.mobile.value).toBe("9876543210");
    expect(r.fields.ifsc.value).toBe("SBIN0030127");
    expect(r.fields.pin.value).toBe("466116");
    expect(r.fields.category.value).toBe("OBC");
    expect(r.fields.gender.value).toBe("F");
  });

  test("self-correction keeps only the corrected value", () => {
    const r = extractFields("janam 1958 mein, nahi nahi, 1956");
    expect(r.fields.dob.value).toBe("1956");
    expect(r.tags.some((t) => t.kind === "correction" && t.field === "dob")).toBe(true);
  });

  test("full dates with Hindi month names", () => {
    expect(extractFields("जन्म तिथि 14 मार्च 1962").fields.dob.value).toBe("1962-03-14");
    expect(extractFields("date of birth 05/08/2004").fields.dob.value).toBe("2004-08-05");
  });

  test("monthly income becomes yearly", () => {
    expect(extractFields("aamdani 5 hazaar mahina").fields.annualIncome.value).toBe("60000");
  });

  test("marks and course for scholarship", () => {
    const r = extractFields("BA second year, pichhle saal 78 pratishat aaye, Government college Sehore", { allowed: allowedFor(scholarship) });
    expect(r.fields.marks.value).toBe("78");
    expect(r.fields.course.value).toBe("BA");
  });

  test("allowed filter keeps only recipe fields", () => {
    const r = extractFields("mera naam Ravi hai, 78 pratishat", { allowed: allowedFor(incomeCertificate) });
    expect(r.fields.marks).toBeUndefined();
  });

  test("runs fast enough for every partial transcript", () => {
    const t0 = performance.now();
    for (let i = 0; i < 100; i++) extractFields("मेरा नाम कमला बाई वर्मा है, साल की आमदनी पच्चीस हज़ार, खाता नंबर 30124578901");
    expect((performance.now() - t0) / 100).toBeLessThan(5);
  });
});

describe("Rejection Guard", () => {
  const base = {
    name: "Kamlabai Verma", fatherName: "Shankarlal Verma", dob: "1962-03-14", gender: "F", mobile: "9876543210", aadhaarLast4: "4821",
    village: "Ashta", district: "Sehore", pin: "466116", bankName: "State Bank of India", accountNumber: "30124578901",
    ifsc: "SBIN0030127", accountHolderName: "Kamlabai Verma", annualIncome: "25000",
  };

  test("clean pension application is green", () => {
    const r = runGuard(pension, fm(base), ["passbook", "ageProof"]);
    expect(r.verdict).toBe("green");
  });

  test("passbook spelling mismatch is caught with an Aadhaar fix", () => {
    const fields: FieldMap = { ...fm(base), name: { value: "Kamlabai Verma", source: "aadhaar" as const, confidence: 1, updatedAt: 0 } };
    fields.accountHolderName = { ...fields.accountHolderName, value: "Kamla Bai Verma" };
    const r = runGuard(pension, fields, ["passbook", "ageProof"]);
    const issue = r.issues.find((i) => i.ruleId === "name-passbook-match")!;
    expect(r.verdict).toBe("red");
    expect(issue.fix?.patch).toEqual({ accountHolderName: "Kamlabai Verma" });
    expect(issue.fix?.label.en).toMatch(/Aadhaar/);
  });

  test("income over the limit and malformed IFSC fail", () => {
    const r = runGuard(pension, fm({ ...base, annualIncome: "180000", ifsc: "sbin0030127" }), ["passbook", "ageProof"]);
    const ids = r.issues.map((i) => i.ruleId);
    expect(ids).toContain("income-limit");
    expect(ids).toContain("ifsc-format");
    expect(r.issues.find((i) => i.ruleId === "ifsc-format")?.fix?.patch.ifsc).toBe("SBIN0030127");
  });

  test("under-60 applicant fails pension age rule", () => {
    const r = runGuard(pension, fm({ ...base, dob: "1990-01-01" }), ["passbook", "ageProof"]);
    expect(r.issues.map((i) => i.ruleId)).toContain("age-60");
  });

  test("missing fields make the verdict amber", () => {
    const r = runGuard(pension, fm({ name: "A B" }));
    expect(r.verdict).toBe("amber");
    expect(r.missing).toContain("ifsc");
  });

  test("age calculation", () => {
    expect(ageFrom("1962-03-14", new Date("2026-11-30"))).toBe(64);
    expect(ageFrom("1956", new Date("2026-11-30"))).toBe(70);
  });

  test("jaro-winkler sanity", () => {
    expect(jaroWinkler("kamlabaiverma", "kamlabaivarma")).toBeGreaterThan(0.9);
    expect(jaroWinkler("kamlabaiverma", "rameshkumar")).toBeLessThan(0.6);
  });
});

describe("Aadhaar Secure QR", () => {
  test("synthetic QR round-trips", () => {
    const payload = encodeSyntheticQr(DEMO_AADHAAR);
    expect(payload).toMatch(/^\d+$/);
    const id = decodeSecureQr(payload);
    expect(id.name).toBe("Kamlabai Verma");
    expect(id.dob).toBe("1962-03-14");
    expect(id.aadhaarLast4).toBe("4821");
    expect(id.careOf).toBe("Shankarlal Verma");
    expect(id.signatureVerified).toBe(false);
  });

  test("rejects non-Aadhaar QR", () => {
    expect(() => decodeSecureQr("https://example.com")).toThrow();
  });
});

describe("merging and read-back", () => {
  test("voice never overwrites Aadhaar; it becomes a conflict", () => {
    const id = decodeSecureQr(encodeSyntheticQr(DEMO_AADHAAR));
    let { fields } = mergeFields({}, fieldsFromAadhaar(id), "aadhaar");
    ({ fields } = mergeFields(fields, { name: { value: "Kamla Bai Verma", confidence: 0.8 } }, "voice"));
    expect(fields.name.value).toBe("Kamlabai Verma");
    expect(fields.name.source).toBe("aadhaar");
    expect(fields.name.conflicts?.[0].value).toBe("Kamla Bai Verma");
  });

  test("read-back speaks dates, money and digits in Hindi", () => {
    const lines = buildReadback(pension, fm({ dob: "1962-03-14", annualIncome: "25000", mobile: "98" }));
    const text = lines.map((l) => l.text).join(" ");
    expect(text).toContain("चौदह मार्च उन्नीस सौ बासठ");
    expect(text).toContain("पच्चीस हज़ार रुपये");
    expect(text).toContain("नौ आठ");
    expect(speakDate("1956")).toBe("सन उन्नीस सौ छप्पन");
  });

  test("confirmation parsing", () => {
    expect(parseConfirmation("हाँ सही है")).toBe("yes");
    expect(parseConfirmation("nahi galat hai")).toBe("no");
    expect(parseConfirmation("kuch aur")).toBeNull();
  });

  test("eligibility advisor suggests schemes", () => {
    const s = suggestSchemes(fm({ dob: "1960-01-01", annualIncome: "40000", category: "OBC" }), []);
    expect(s.map((x) => x.recipe.id)).toContain("old-age-pension");
  });
});

describe("number words", () => {
  test("saat is 7 and saath is 60, in Latin and Devanagari", () => {
    expect(parseNumberTokens(["saat"])).toBe(7);
    expect(parseNumberTokens(["सात"])).toBe(7);
    expect(parseNumberTokens(["saath"])).toBe(60);
    expect(parseNumberTokens(["साठ"])).toBe(60);
  });
  test("mobile dictated digit by digit in Hindi words", () => {
    const r = extractFields("मोबाइल नौ आठ दो सात शून्य चार एक पाँच छह तीन", { allowed: allowedFor(pension) });
    expect(r.fields.mobile?.value).toBe("9827041563");
  });
  test("'no' is not the digit 9", () => {
    expect(isNumberWord("no")).toBe(false);
  });
  test("Gujarati pachis spelling", () => {
    expect(parseNumberTokens(["પચીસ", "હજાર"])).toBe(25000);
  });
});
