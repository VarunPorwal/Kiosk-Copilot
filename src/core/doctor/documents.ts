/**
 * Document kinds a family brings to the counter: what each usually contains,
 * how authoritative it is per field, and where a citizen gets it corrected.
 */
import type { Bilingual } from "../types";

export type DocKind = "aadhaar" | "passbook" | "ration" | "birthCert" | "casteCert" | "incomeCert" | "marksheet" | "voterId" | "other";

export type DocField = "name" | "fatherName" | "dob" | "gender" | "village" | "pin";

export const DOC_FIELDS: DocField[] = ["name", "fatherName", "dob", "gender", "village", "pin"];

export const FIELD_LABEL: Record<DocField, Bilingual> = {
  name: { en: "Name", hi: "नाम" },
  fatherName: { en: "Father / husband", hi: "पिता / पति" },
  dob: { en: "Date of birth", hi: "जन्म तिथि" },
  gender: { en: "Gender", hi: "लिंग" },
  village: { en: "Village / address", hi: "गाँव / पता" },
  pin: { en: "PIN code", hi: "पिन कोड" },
};

export interface DocInfo {
  kind: DocKind;
  label: Bilingual;
  /** Where the citizen goes to correct this document. */
  fixAt: Bilingual;
  /** Fields this document normally carries. */
  carries: DocField[];
  /** Higher = more authoritative for that field (source of truth when documents disagree). */
  authority: Partial<Record<DocField, number>>;
}

export const DOCS: Record<DocKind, DocInfo> = {
  aadhaar: {
    kind: "aadhaar",
    label: { en: "Aadhaar", hi: "आधार" },
    fixAt: { en: "Aadhaar Seva Kendra (name, DOB with proof); UIDAI self-service for address", hi: "आधार सेवा केंद्र (नाम, जन्म तिथि — प्रमाण के साथ); पता UIDAI सेल्फ-सर्विस से" },
    carries: ["name", "fatherName", "dob", "gender", "village", "pin"],
    authority: { name: 10, fatherName: 8, dob: 8, gender: 10, village: 9, pin: 10 },
  },
  birthCert: {
    kind: "birthCert",
    label: { en: "Birth certificate", hi: "जन्म प्रमाण पत्र" },
    fixAt: { en: "Municipal / panchayat birth registrar", hi: "नगर पालिका / पंचायत जन्म पंजीयक" },
    carries: ["name", "fatherName", "dob", "gender"],
    authority: { dob: 10, fatherName: 9, name: 7, gender: 8 },
  },
  passbook: {
    kind: "passbook",
    label: { en: "Bank passbook", hi: "बैंक पासबुक" },
    fixAt: { en: "Your bank branch, with Aadhaar (ask for name correction / re-KYC)", hi: "अपनी बैंक शाखा, आधार के साथ (नाम सुधार / री-केवाईसी)" },
    carries: ["name", "village", "pin"],
    authority: { name: 5, fatherName: 3, village: 4, pin: 4 },
  },
  ration: {
    kind: "ration",
    label: { en: "Ration card / Samagra", hi: "राशन कार्ड / समग्र" },
    fixAt: { en: "Food & civil supplies office or Samagra portal (via janpad / ward office)", hi: "खाद्य आपूर्ति कार्यालय या समग्र पोर्टल (जनपद / वार्ड कार्यालय से)" },
    carries: ["name", "fatherName", "dob", "village"],
    authority: { name: 4, fatherName: 5, dob: 3, village: 6 },
  },
  casteCert: {
    kind: "casteCert",
    label: { en: "Caste certificate", hi: "जाति प्रमाण पत्र" },
    fixAt: { en: "Tehsil office (issuing SDM / tehsildar)", hi: "तहसील कार्यालय (जारी करने वाले एसडीएम / तहसीलदार)" },
    carries: ["name", "fatherName", "village"],
    authority: { name: 4, fatherName: 6, village: 5 },
  },
  incomeCert: {
    kind: "incomeCert",
    label: { en: "Income certificate", hi: "आय प्रमाण पत्र" },
    fixAt: { en: "Tehsil office / Lok Seva Kendra (re-issue)", hi: "तहसील कार्यालय / लोक सेवा केंद्र (दोबारा जारी)" },
    carries: ["name", "fatherName", "village"],
    authority: { name: 4, fatherName: 5, village: 5 },
  },
  marksheet: {
    kind: "marksheet",
    label: { en: "Marksheet", hi: "अंकसूची" },
    fixAt: { en: "School / board office (correction application)", hi: "स्कूल / बोर्ड कार्यालय (सुधार आवेदन)" },
    carries: ["name", "fatherName", "dob"],
    authority: { name: 6, fatherName: 7, dob: 9 },
  },
  voterId: {
    kind: "voterId",
    label: { en: "Voter ID", hi: "मतदाता पहचान पत्र" },
    fixAt: { en: "Voter portal (Form 8) or the booth-level officer", hi: "मतदाता पोर्टल (फॉर्म 8) या बूथ लेवल अधिकारी" },
    carries: ["name", "fatherName", "dob", "gender", "village"],
    authority: { name: 5, fatherName: 5, dob: 4, gender: 6, village: 6 },
  },
  other: {
    kind: "other",
    label: { en: "Other document", hi: "अन्य दस्तावेज़" },
    fixAt: { en: "The office that issued it", hi: "जारी करने वाला कार्यालय" },
    carries: ["name", "fatherName", "dob", "gender", "village", "pin"],
    authority: { name: 1, fatherName: 1, dob: 1, gender: 1, village: 1, pin: 1 },
  },
};

export const DOC_KINDS = Object.keys(DOCS) as DocKind[];
