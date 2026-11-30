/**
 * Form recipes: how each practice-portal form maps to profile fields, plus the
 * rules Rejection Guard checks. Eligibility thresholds are DEMO values (marked
 * demoRule) and must be checked against current state notifications.
 */
import type { DocDef, FieldDef, Recipe, Rule } from "../types";

const GENDER_OPTIONS = [
  { value: "F", label: "Female" },
  { value: "M", label: "Male" },
  { value: "T", label: "Transgender" },
];
const CATEGORY_OPTIONS = [
  { value: "GEN", label: "General" },
  { value: "OBC", label: "OBC" },
  { value: "SC", label: "SC" },
  { value: "ST", label: "ST" },
];

const F = {
  name: { key: "name", group: "personal", type: "text", selector: "#applicant_name", required: true, transform: "upper", speakAs: "text",
    label: { en: "Applicant name", hi: "आवेदक का नाम" }, ask: { hi: "आपका पूरा नाम बताइए?", en: "What is your full name?" } },
  fatherName: { key: "fatherName", group: "personal", type: "text", selector: "#father_name", required: true, transform: "upper", speakAs: "text",
    label: { en: "Father / husband name", hi: "पिता / पति का नाम" }, ask: { hi: "पिताजी या पति का पूरा नाम बताइए?", en: "Father's or husband's full name?" } },
  dob: { key: "dob", group: "personal", type: "date", selector: "#dob", required: true, format: "DD/MM/YYYY", speakAs: "date",
    label: { en: "Date of birth", hi: "जन्म तिथि" }, ask: { hi: "आपकी जन्म तिथि क्या है?", en: "What is your date of birth?" } },
  gender: { key: "gender", group: "personal", type: "radio", selector: "input[name=gender]", required: true, options: GENDER_OPTIONS, speakAs: "text",
    label: { en: "Gender", hi: "लिंग" }, ask: { hi: "आप महिला हैं या पुरुष?", en: "Female or male?" } },
  category: { key: "category", group: "personal", type: "select", selector: "#category", required: true, options: CATEGORY_OPTIONS, speakAs: "text",
    label: { en: "Category", hi: "वर्ग" }, ask: { hi: "आपका वर्ग क्या है — सामान्य, ओबीसी, एससी या एसटी?", en: "Your category: General, OBC, SC or ST?" } },
  mobile: { key: "mobile", group: "personal", type: "tel", selector: "#mobile", required: true, speakAs: "digits",
    label: { en: "Mobile number", hi: "मोबाइल नंबर" }, ask: { hi: "आपका मोबाइल नंबर बताइए?", en: "Your mobile number?" } },
  aadhaarLast4: { key: "aadhaarLast4", group: "personal", type: "text", selector: "#aadhaar_last4", required: true, speakAs: "digits",
    label: { en: "Aadhaar (last 4 digits)", hi: "आधार (अंतिम 4 अंक)" }, ask: { hi: "आधार के आखिरी चार अंक बताइए?", en: "Last four digits of Aadhaar?" } },
  village: { key: "village", group: "address", type: "text", selector: "#village", required: true, transform: "title", speakAs: "text",
    label: { en: "Village / ward", hi: "गाँव / वार्ड" }, ask: { hi: "आपका गाँव या मोहल्ला कौन सा है?", en: "Which village or ward?" } },
  district: { key: "district", group: "address", type: "text", selector: "#district", required: true, transform: "title", speakAs: "text",
    label: { en: "District", hi: "जिला" }, ask: { hi: "आपका जिला कौन सा है?", en: "Which district?" } },
  pin: { key: "pin", group: "address", type: "text", selector: "#pin", required: true, speakAs: "digits",
    label: { en: "PIN code", hi: "पिन कोड" }, ask: { hi: "पिन कोड बताइए?", en: "PIN code?" } },
  bankName: { key: "bankName", group: "bank", type: "text", selector: "#bank_name", required: true, speakAs: "text",
    label: { en: "Bank name", hi: "बैंक का नाम" }, ask: { hi: "आपका खाता किस बैंक में है?", en: "Which bank is your account in?" } },
  accountNumber: { key: "accountNumber", group: "bank", type: "text", selector: "#account_number", required: true, speakAs: "digits",
    label: { en: "Account number", hi: "खाता नंबर" }, ask: { hi: "बैंक खाता नंबर बताइए?", en: "Bank account number?" } },
  ifsc: { key: "ifsc", group: "bank", type: "text", selector: "#ifsc", required: true, transform: "upper", speakAs: "letters",
    label: { en: "IFSC code", hi: "आईएफएससी कोड" }, ask: { hi: "पासबुक पर लिखा आईएफएससी कोड बताइए?", en: "IFSC code from the passbook?" } },
  accountHolderName: { key: "accountHolderName", group: "bank", type: "text", selector: "#account_holder", required: true, transform: "upper", speakAs: "text",
    label: { en: "Name as in passbook", hi: "पासबुक में नाम" }, ask: { hi: "पासबुक में नाम कैसे लिखा है?", en: "Name as printed in the passbook?" } },
  annualIncome: { key: "annualIncome", group: "income", type: "number", selector: "#annual_income", required: true, speakAs: "money",
    label: { en: "Annual family income (Rs)", hi: "परिवार की सालाना आय (रु.)" }, ask: { hi: "परिवार की साल भर की कुल आमदनी कितनी है?", en: "Total yearly family income?" } },
  institute: { key: "institute", group: "education", type: "text", selector: "#institute", required: true, transform: "title", speakAs: "text",
    label: { en: "Institute", hi: "संस्थान" }, ask: { hi: "आपके कॉलेज का नाम बताइए?", en: "Name of your college?" } },
  course: { key: "course", group: "education", type: "select", selector: "#course", required: true, speakAs: "text",
    options: ["BA", "BSc", "BCom", "MA", "ITI", "Polytechnic", "Class 12"].map((c) => ({ value: c, label: c })),
    label: { en: "Course", hi: "कोर्स" }, ask: { hi: "आप कौन सा कोर्स कर रहे हैं?", en: "Which course?" } },
  marks: { key: "marks", group: "education", type: "number", selector: "#marks", required: true, speakAs: "text",
    label: { en: "Last exam %", hi: "पिछली परीक्षा के अंक %" }, ask: { hi: "पिछली परीक्षा में कितने प्रतिशत आए?", en: "Percentage in the last exam?" } },
  purpose: { key: "purpose", group: "personal", type: "select", selector: "#purpose", required: true, speakAs: "text",
    options: [
      { value: "scholarship", label: "Scholarship" }, { value: "pension", label: "Pension" },
      { value: "admission", label: "Admission" }, { value: "other", label: "Other" },
    ],
    label: { en: "Purpose", hi: "उद्देश्य" }, ask: { hi: "आय प्रमाण पत्र किस काम के लिए चाहिए?", en: "What is the certificate for?" } },
} satisfies Record<string, FieldDef>;

const D: Record<string, DocDef> = {
  aadhaar: { id: "aadhaar", label: { en: "Aadhaar card", hi: "आधार कार्ड" } },
  passbook: { id: "passbook", label: { en: "Bank passbook", hi: "बैंक पासबुक" } },
  ageProof: { id: "ageProof", label: { en: "Age proof", hi: "आयु प्रमाण" } },
  incomeCert: { id: "incomeCert", label: { en: "Income certificate", hi: "आय प्रमाण पत्र" } },
  casteCert: { id: "casteCert", label: { en: "Caste certificate", hi: "जाति प्रमाण पत्र" } },
  marksheet: { id: "marksheet", label: { en: "Last marksheet", hi: "पिछली अंकसूची" } },
  feeReceipt: { id: "feeReceipt", label: { en: "Fee receipt", hi: "फीस रसीद" } },
  ration: { id: "ration", label: { en: "Ration card / Samagra ID", hi: "राशन कार्ड / समग्र आईडी" } },
  photo: { id: "photo", label: { en: "Passport photo", hi: "पासपोर्ट फोटो" } },
};

const FORMAT_RULES: Rule[] = [
  { id: "ifsc-format", type: "regex", field: "ifsc", pattern: "^[A-Z]{4}0[A-Z0-9]{6}$", severity: "fail", fix: "upper",
    reason: { hi: "IFSC कोड सही नहीं है — 4 अक्षर, फिर 0, फिर 6 अक्षर/अंक होने चाहिए", en: "IFSC must be 4 letters, a 0, then 6 letters or digits" } },
  { id: "mobile-format", type: "regex", field: "mobile", pattern: "^[6-9]\\d{9}$", severity: "fail", fix: "digitsOnly",
    reason: { hi: "मोबाइल नंबर 10 अंकों का होना चाहिए और 6-9 से शुरू होना चाहिए", en: "Mobile must be 10 digits starting with 6-9" } },
  { id: "pin-format", type: "regex", field: "pin", pattern: "^[1-9]\\d{5}$", severity: "fail", fix: "digitsOnly",
    reason: { hi: "पिन कोड 6 अंकों का होना चाहिए", en: "PIN code must be 6 digits" } },
  { id: "account-format", type: "regex", field: "accountNumber", pattern: "^\\d{9,18}$", severity: "fail", fix: "digitsOnly",
    reason: { hi: "खाता नंबर 9 से 18 अंकों का होना चाहिए", en: "Account number must be 9 to 18 digits" } },
  { id: "aadhaar-last4", type: "regex", field: "aadhaarLast4", pattern: "^\\d{4}$", severity: "fail", fix: "digitsOnly",
    reason: { hi: "आधार के अंतिम 4 अंक चाहिए", en: "Need the last 4 digits of Aadhaar" } },
  // Year-only DOB is handled by each recipe's yobOnly policy in Guard; this only catches malformed dates.
  { id: "dob-format", type: "regex", field: "dob", pattern: "^\\d{4}(-\\d{2}-\\d{2})?$", severity: "warn",
    reason: { hi: "जन्म तिथि का फॉर्मेट सही नहीं है — दिन/महीना/साल दोबारा देखें", en: "Date of birth is not a valid date — check day, month and year" } },
];

const NAME_MATCH: Rule = {
  id: "name-passbook-match", type: "crossMatch", fields: ["name", "accountHolderName"], threshold: 0.85, severity: "fail",
  reason: { hi: "पासबुक का नाम आधार के नाम से अलग लिखा है — भुगतान अटक सकता है", en: "Passbook name is spelt differently from Aadhaar — payment can bounce" },
};

export const pension: Recipe = {
  id: "old-age-pension",
  version: 1,
  title: { en: "Old Age Pension", hi: "वृद्धावस्था पेंशन" },
  short: { en: "Pension", hi: "पेंशन" },
  portalPath: "/portal/pension",
  signature: ["applicant_name", "ifsc", "account_holder"],
  fee: 50,
  policies: { yobOnly: "first-of-january" },
  fields: [F.name, F.fatherName, F.dob, F.gender, F.mobile, F.aadhaarLast4, F.village, F.district, F.pin, F.bankName, F.accountNumber, F.ifsc, F.accountHolderName, F.annualIncome],
  documents: [D.aadhaar, D.passbook, D.ageProof, D.ration],
  rules: [
    ...FORMAT_RULES,
    NAME_MATCH,
    { id: "age-60", type: "range", field: "age", min: 60, severity: "fail", demoRule: true,
      reason: { hi: "आवेदक की उम्र 60 वर्ष से कम है — पेंशन के लिए पात्र नहीं", en: "Applicant is under 60 — not eligible for old age pension" } },
    { id: "income-limit", type: "range", field: "annualIncome", max: 100000, severity: "fail", demoRule: true,
      reason: { hi: "सालाना आय ₹1,00,000 से अधिक है — योजना की सीमा पार", en: "Annual income above ₹1,00,000 — over the scheme limit" } },
    { id: "doc-passbook", type: "docRequired", doc: "passbook", severity: "warn", reason: { hi: "बैंक पासबुक की फोटो लगानी है", en: "Bank passbook photo is needed" } },
    { id: "doc-ageproof", type: "docRequired", doc: "ageProof", severity: "warn", reason: { hi: "आयु प्रमाण लगाना है", en: "Age proof is needed" } },
  ],
  media: { photo: { w: 350, h: 450, minKb: 20, maxKb: 50 } },
};

export const scholarship: Recipe = {
  id: "post-matric-scholarship",
  version: 1,
  title: { en: "Post-Matric Scholarship", hi: "पोस्ट-मैट्रिक छात्रवृत्ति" },
  short: { en: "Scholarship", hi: "छात्रवृत्ति" },
  portalPath: "/portal/scholarship",
  signature: ["applicant_name", "institute", "marks"],
  fee: 60,
  policies: { yobOnly: "ask" },
  fields: [F.name, F.fatherName, F.dob, F.gender, F.category, F.mobile, F.aadhaarLast4, F.district, F.institute, F.course, F.marks, F.annualIncome, F.bankName, F.accountNumber, F.ifsc, F.accountHolderName],
  documents: [D.aadhaar, D.marksheet, D.casteCert, D.incomeCert, D.feeReceipt, D.passbook],
  rules: [
    ...FORMAT_RULES,
    NAME_MATCH,
    { id: "category-eligible", type: "enum", field: "category", values: ["SC", "ST", "OBC"], severity: "fail", demoRule: true,
      reason: { hi: "यह छात्रवृत्ति SC / ST / OBC वर्ग के लिए है", en: "This scholarship is for SC / ST / OBC students" } },
    { id: "income-limit", type: "range", field: "annualIncome", max: 250000, severity: "fail", demoRule: true,
      reason: { hi: "परिवार की आय ₹2,50,000 से अधिक है", en: "Family income above ₹2,50,000" } },
    { id: "marks-min", type: "range", field: "marks", min: 50, severity: "warn", demoRule: true,
      reason: { hi: "50% से कम अंक — कुछ योजनाओं में अपात्र", en: "Below 50% — some schemes may reject" } },
    { id: "doc-caste", type: "docRequired", doc: "casteCert", severity: "warn", reason: { hi: "जाति प्रमाण पत्र लगाना है", en: "Caste certificate is needed" } },
    { id: "doc-income", type: "docRequired", doc: "incomeCert", severity: "warn", reason: { hi: "आय प्रमाण पत्र लगाना है", en: "Income certificate is needed" } },
  ],
};

export const incomeCertificate: Recipe = {
  id: "income-certificate",
  version: 1,
  title: { en: "Income Certificate", hi: "आय प्रमाण पत्र" },
  short: { en: "Income cert.", hi: "आय प्रमाण" },
  portalPath: "/portal/income",
  signature: ["applicant_name", "purpose"],
  fee: 30,
  policies: { yobOnly: "allow" },
  fields: [F.name, F.fatherName, F.dob, F.gender, F.mobile, F.aadhaarLast4, F.village, F.district, F.pin, F.annualIncome, F.purpose],
  documents: [D.aadhaar, D.ration, D.photo],
  rules: [
    ...FORMAT_RULES,
    { id: "doc-ration", type: "docRequired", doc: "ration", severity: "warn", reason: { hi: "राशन कार्ड / समग्र आईडी लगानी है", en: "Ration card or Samagra ID is needed" } },
  ],
};

export const RECIPES: Recipe[] = [pension, scholarship, incomeCertificate];

export function getRecipe(id: string): Recipe | undefined {
  return RECIPES.find((r) => r.id === id);
}

/** Detects which recipe a page is showing from its URL or field ids. */
export function detectRecipe(path: string, fieldIds: string[] = []): Recipe | undefined {
  const byPath = RECIPES.find((r) => path.startsWith(r.portalPath));
  if (byPath) return byPath;
  const ids = new Set(fieldIds);
  return RECIPES.find((r) => r.signature.every((s) => ids.has(s)));
}
