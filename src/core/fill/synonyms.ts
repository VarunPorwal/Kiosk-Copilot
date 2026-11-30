/**
 * How each profile field is labelled on real portals (English, Hindi,
 * abbreviations). Used by the Chrome extension's label-based smart fill.
 */
export const FIELD_SYNONYMS: Record<string, { syn: string[]; not?: string[] }> = {
  name: { syn: ["applicant name", "name of applicant", "applicant's name", "full name", "candidate name", "student name", "beneficiary name", "name", "आवेदक का नाम", "नाम"], not: ["father", "husband", "mother", "bank", "holder", "institute", "college", "school", "user"] },
  fatherName: { syn: ["father name", "father's name", "father husband name", "father/husband", "guardian name", "husband name", "पिता का नाम", "पति का नाम", "पिता / पति"] },
  dob: { syn: ["date of birth", "dob", "birth date", "जन्म तिथि", "जन्म दिनांक"] },
  gender: { syn: ["gender", "sex", "लिंग"] },
  category: { syn: ["category", "caste category", "social category", "वर्ग", "श्रेणी"] },
  mobile: { syn: ["mobile number", "mobile no", "mobile", "phone", "contact number", "मोबाइल"] },
  aadhaarLast4: { syn: ["aadhaar last 4", "last 4 digits", "aadhaar (last 4", "uid last"] },
  village: { syn: ["village", "village ward", "gram", "ward", "locality", "गाँव", "ग्राम"] },
  district: { syn: ["district", "जिला"] },
  pin: { syn: ["pin code", "pincode", "postal code", "pin", "पिन कोड"], not: ["otp"] },
  bankName: { syn: ["bank name", "name of bank", "bank", "बैंक का नाम"], not: ["account", "ifsc", "holder", "branch"] },
  accountNumber: { syn: ["account number", "bank account number", "account no", "a c no", "khata", "खाता संख्या", "खाता नंबर"], not: ["confirm", "re enter", "holder"] },
  ifsc: { syn: ["ifsc code", "ifsc", "आईएफएससी"] },
  accountHolderName: { syn: ["account holder name", "name as in passbook", "name as per bank", "name in bank", "पासबुक में नाम"] },
  annualIncome: { syn: ["annual family income", "annual income", "family income", "yearly income", "income", "वार्षिक आय", "सालाना आय", "आय"] },
  institute: { syn: ["institute", "institution name", "college name", "college", "school name", "संस्थान"] },
  course: { syn: ["course", "course name", "class", "कोर्स"] },
  marks: { syn: ["percentage", "marks", "last exam", "% marks", "प्रतिशत"] },
  purpose: { syn: ["purpose", "उद्देश्य"] },
};
