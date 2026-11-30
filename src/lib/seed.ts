"use client";
/**
 * Seeds 30 days of SYNTHETIC counter activity so the console, tracker and
 * family vault have something to show on a fresh install. All names are made up.
 */
import { RECIPES } from "@/core/recipes";
import type { FieldMap } from "@/core/types";
import { db, saveApplication, saveHousehold, saveMember, type AppStatus } from "./db";

const FAMILIES = [
  { last: "Verma", first: "Ramesh Kumar", father: "Shankarlal Verma", village: "Ashta", district: "Sehore", mobile: "9827041563", dob: "1979-07-02" },
  { last: "Yadav", first: "Pooja", father: "Ramprasad Yadav", village: "Ichhawar", district: "Sehore", mobile: "9179022831", dob: "2005-01-19" },
  { last: "Khan", first: "Mohammad Arif", father: "Abdul Rashid Khan", village: "Budhni", district: "Sehore", mobile: "9425613370", dob: "1958-11-05" },
  { last: "Malviya", first: "Sunita", father: "Mohan Malviya", village: "Nasrullaganj", district: "Sehore", mobile: "7987321045", dob: "1961-03-28" },
  { last: "Patel", first: "Rajesh", father: "Kishore Patel", village: "Rehti", district: "Sehore", mobile: "8817264590", dob: "1985-09-14" },
  { last: "Bairagi", first: "Geeta", father: "Om Prakash Bairagi", village: "Ashta", district: "Sehore", mobile: "9754012388", dob: "2004-06-30" },
];

const fv = (value: string, source: FieldMap[string]["source"] = "profile"): FieldMap[string] => ({ value, source, confidence: 0.95, updatedAt: Date.now() });

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export async function seedDemo() {
  const r = rand(42);
  const now = Date.now();
  const memberIds: { id: string; name: string; fields: FieldMap }[] = [];

  for (const f of FAMILIES) {
    const h = await saveHousehold({ label: `${f.last} family`, village: f.village, district: f.district, mobile: f.mobile, consentAt: now - 20 * 864e5, retainUntil: now + 345 * 864e5 });
    const name = `${f.first} ${f.last}`;
    const fields: FieldMap = {
      name: fv(name, "aadhaar"),
      fatherName: fv(f.father),
      dob: fv(f.dob, "aadhaar"),
      gender: fv(["Pooja", "Sunita", "Geeta"].includes(f.first) ? "F" : "M", "aadhaar"),
      mobile: fv(f.mobile),
      aadhaarLast4: fv(String(1000 + Math.floor(r() * 8999)), "aadhaar"),
      village: fv(f.village, "aadhaar"),
      district: fv(f.district, "aadhaar"),
      pin: fv("466116", "aadhaar"),
      bankName: fv("State Bank of India", "document"),
      accountNumber: fv(String(30000000000 + Math.floor(r() * 9e9)), "document"),
      ifsc: fv("SBIN0030127", "document"),
      accountHolderName: fv(name, "document"),
      annualIncome: fv(String(20000 + Math.floor(r() * 9) * 10000)),
    };
    const m = await saveMember({ householdId: h.id, relation: "Self", name, fields, documents: ["aadhaar", "passbook", "ration"] });
    memberIds.push({ id: m.id, name, fields });
  }

  const statuses: AppStatus[] = ["approved", "approved", "approved", "review", "submitted", "docs", "approved", "rejected"];
  const events: { type: string; at: number; meta: Record<string, string | number | boolean> }[] = [];
  for (let d = 29; d >= 0; d--) {
    const dayStart = now - d * 864e5;
    // Deadline rush in the last 10 days of the month.
    const count = 3 + Math.floor(r() * 4) + (d < 10 ? 4 : 0);
    for (let i = 0; i < count; i++) {
      const recipe = RECIPES[Math.floor(r() * RECIPES.length)];
      const member = memberIds[Math.floor(r() * memberIds.length)];
      const at = dayStart - Math.floor(r() * 8 * 3600e3);
      // Before Kiosk Copilot (first 7 days) forms took ~8 min; after, ~2-3 min.
      const seconds = d > 22 ? 420 + Math.floor(r() * 180) : 110 + Math.floor(r() * 90);
      const status = d < 2 ? "submitted" : statuses[Math.floor(r() * statuses.length)];
      await saveApplication({
        memberId: member.id,
        memberName: member.name,
        recipeId: recipe.id,
        fields: member.fields,
        guard: { verdict: "green", issues: [], missing: [], checkedAt: at },
        overrides: [],
        appNumber: `PRAC/2026/${String(100000 + Math.floor(r() * 899999))}`,
        status,
        statusHistory: [{ status: "submitted", at }, ...(status !== "submitted" ? [{ status, at: at + 3 * 864e5 }] : [])],
        seconds,
        createdAt: at,
        demo: true,
      });
      events.push({ type: "submitted", at, meta: { recipe: recipe.id, seconds, fee: recipe.fee, profile: r() > 0.55, demo: true } });
      if (d <= 22 && r() > 0.6) events.push({ type: "guard_fix", at, meta: { rule: ["name-passbook-match", "ifsc-format", "income-limit", "mobile-format", "dob-full"][Math.floor(r() * 5)], demo: true } });
    }
  }
  await db().events.bulkAdd(events);
}

export async function clearDemo() {
  const rows = await db().events.toArray();
  await db().events.bulkDelete(rows.filter((e) => e.meta?.demo).map((e) => e.id!));
}
