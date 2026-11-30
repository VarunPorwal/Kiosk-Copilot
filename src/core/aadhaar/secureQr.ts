/**
 * Aadhaar Secure QR decoder.
 *
 * The QR holds a large decimal integer. Converted to bytes it is a
 * GZip-compressed record whose text fields are separated by byte 255.
 * V2 codes start with a "V2" version field. We read identity fields only and
 * keep the last 4 digits of Aadhaar (the first 4 characters of the reference id).
 * Signature verification against UIDAI's certificate is on the roadmap.
 */
import { gzip, inflate, ungzip } from "pako";

export interface AadhaarIdentity {
  version: "V1" | "V2";
  aadhaarLast4: string;
  name: string;
  dob: string; // YYYY-MM-DD or YYYY
  gender: "M" | "F" | "T" | "";
  careOf: string;
  district: string;
  landmark: string;
  house: string;
  location: string;
  pin: string;
  postOffice: string;
  state: string;
  street: string;
  subDistrict: string;
  vtc: string;
  signatureVerified: false;
}

const FIELD_ORDER = ["indicator", "referenceId", "name", "dob", "gender", "careOf", "district", "landmark", "house", "location", "pin", "postOffice", "state", "street", "subDistrict", "vtc"] as const;

function decimalToBytes(dec: string): Uint8Array {
  const clean = dec.trim();
  if (!/^\d+$/.test(clean)) throw new Error("Not an Aadhaar Secure QR (expected a number)");
  let n = BigInt(clean);
  const bytes: number[] = [];
  while (n > BigInt(0)) {
    bytes.push(Number(n & BigInt(255)));
    n >>= BigInt(8);
  }
  return Uint8Array.from(bytes.reverse());
}

function bytesToDecimal(bytes: Uint8Array): string {
  let n = BigInt(0);
  for (const b of bytes) n = (n << BigInt(8)) | BigInt(b);
  return n.toString(10);
}

function decompress(bytes: Uint8Array): Uint8Array {
  try {
    return ungzip(bytes);
  } catch {
    return inflate(bytes);
  }
}

function splitFields(data: Uint8Array, count: number): string[] {
  const out: string[] = [];
  let start = 0;
  const dec = new TextDecoder("iso-8859-1");
  for (let i = 0; i < data.length && out.length < count; i++) {
    if (data[i] === 255) {
      out.push(dec.decode(data.subarray(start, i)));
      start = i + 1;
    }
  }
  return out;
}

function toIsoDate(dob: string): string {
  const m = dob.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  const y = dob.match(/^\d{4}$/);
  return y ? dob : dob;
}

export function decodeSecureQr(payload: string): AadhaarIdentity {
  const data = decompress(decimalToBytes(payload));
  const raw = splitFields(data, FIELD_ORDER.length + 1);
  const isV2 = raw[0]?.startsWith("V");
  const f = isV2 ? raw.slice(1) : raw;
  const get = (k: (typeof FIELD_ORDER)[number]) => (f[FIELD_ORDER.indexOf(k)] ?? "").trim();
  const ref = get("referenceId");
  const name = get("name");
  if (!name || !/^\d{4}/.test(ref)) throw new Error("This QR is not an Aadhaar Secure QR");
  const g = get("gender").toUpperCase();
  return {
    version: isV2 ? "V2" : "V1",
    aadhaarLast4: ref.slice(0, 4),
    name,
    dob: toIsoDate(get("dob")),
    gender: g === "M" || g === "F" || g === "T" ? g : "",
    careOf: get("careOf").replace(/^(C\/O|S\/O|D\/O|W\/O)[:\s]*/i, ""),
    district: get("district"),
    landmark: get("landmark"),
    house: get("house"),
    location: get("location"),
    pin: get("pin"),
    postOffice: get("postOffice"),
    state: get("state"),
    street: get("street"),
    subDistrict: get("subDistrict"),
    vtc: get("vtc"),
    signatureVerified: false,
  };
}

/**
 * Builds a SYNTHETIC Secure-QR-shaped payload for demos and tests.
 * It has no valid UIDAI signature and must never be presented as a real Aadhaar.
 */
export function encodeSyntheticQr(p: Omit<AadhaarIdentity, "version" | "aadhaarLast4" | "signatureVerified"> & { aadhaarLast4: string }): string {
  const [y, m, d] = p.dob.split("-");
  const values = [
    "V2", "3", `${p.aadhaarLast4}20261130120000000`, p.name, d ? `${d}-${m}-${y}` : p.dob, p.gender, p.careOf,
    p.district, p.landmark, p.house, p.location, p.pin, p.postOffice, p.state, p.street, p.subDistrict, p.vtc,
  ];
  const enc = new TextEncoder();
  const parts: number[] = [];
  for (const v of values) {
    parts.push(...enc.encode(v), 255);
  }
  parts.push(...new Array(256).fill(0)); // placeholder where the signature would be
  return bytesToDecimal(gzip(Uint8Array.from(parts)));
}

/** The synthetic demo applicant used across the app, tests and video. */
export const DEMO_AADHAAR = {
  aadhaarLast4: "4821",
  name: "Kamlabai Verma",
  dob: "1962-03-14",
  gender: "F" as const,
  careOf: "W/O Shankarlal Verma",
  district: "Sehore",
  landmark: "Near Hanuman Mandir",
  house: "112",
  location: "Ward 7",
  pin: "466116",
  postOffice: "Ashta",
  state: "Madhya Pradesh",
  street: "Gandhi Marg",
  subDistrict: "Ashta",
  vtc: "Ashta",
};
