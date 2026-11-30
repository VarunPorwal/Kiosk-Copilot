/**
 * Core domain types for Kiosk Copilot.
 * Framework-free so the same code runs in the web app, API routes, tests
 * and (later) the Chrome extension.
 */

export type Source = "aadhaar" | "document" | "voice" | "operator" | "profile";

export type Bilingual = { en: string; hi: string };

/** One value in an application, with where it came from and how sure we are. */
export interface FieldValue {
  value: string;
  source: Source;
  /** 0..1 */
  confidence: number;
  updatedAt: number;
  /** Values from other sources that disagree with `value` (kept for review). */
  conflicts?: { value: string; source: Source }[];
}

export type FieldMap = Record<string, FieldValue>;

export type FieldGroup = "personal" | "address" | "bank" | "education" | "income";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  key: string;
  label: Bilingual;
  group: FieldGroup;
  type: "text" | "date" | "select" | "radio" | "number" | "tel";
  /** CSS selector of the input on the portal form. */
  selector: string;
  required?: boolean;
  options?: FieldOption[];
  /** How the value is written into the portal. */
  transform?: "upper" | "title" | "none";
  /** Date format the portal expects. Values are stored as YYYY-MM-DD. */
  format?: "DD/MM/YYYY" | "YYYY-MM-DD";
  /** The question asked by voice when this field is missing. */
  ask?: Bilingual;
  /** How this field is spoken in the read-back (Hindi). */
  speakAs?: "text" | "digits" | "date" | "money" | "letters";
}

export type Severity = "fail" | "warn";

interface RuleBase {
  id: string;
  severity: Severity;
  reason: Bilingual;
  /** Thresholds are demo values that must be checked against state notifications. */
  demoRule?: boolean;
}

export type Rule = RuleBase &
  (
    | { type: "regex"; field: string; pattern: string; fix?: "upper" | "digitsOnly" }
    | { type: "range"; field: string; min?: number; max?: number }
    | { type: "enum"; field: string; values: string[] }
    | { type: "crossMatch"; fields: [string, string]; threshold: number }
    | { type: "docRequired"; doc: string }
  );

export interface DocDef {
  id: string;
  label: Bilingual;
}

export interface Recipe {
  id: string;
  version: number;
  title: Bilingual;
  short: Bilingual;
  /** Practice portal path that this recipe fills. */
  portalPath: string;
  /** Fields whose ids identify the form when detecting it on a page. */
  signature: string[];
  fields: FieldDef[];
  documents: DocDef[];
  rules: Rule[];
  /** Typical operator fee in INR, used by the business console. */
  fee: number;
  media?: { photo?: { w: number; h: number; minKb: number; maxKb: number } };
  /**
   * What to do when only the year of birth is known (common for elderly
   * applicants' Aadhaar). Demo policies; confirm with each portal.
   */
  policies?: { yobOnly?: "allow" | "first-of-january" | "ask" };
}

export interface GuardIssue {
  ruleId: string;
  severity: Severity;
  field?: string;
  reason: Bilingual;
  fix?: { label: Bilingual; patch: Record<string, string> };
}

export type Verdict = "green" | "amber" | "red";

export interface GuardResult {
  verdict: Verdict;
  issues: GuardIssue[];
  missing: string[];
  checkedAt: number;
}

/** What the extractor found in one utterance. */
export interface Extraction {
  fields: Record<string, { value: string; confidence: number }>;
  tags: ExtractionTag[];
  transcript: string;
  engine: "rules" | "llm";
  /** Field whose question was just asked and is still waiting for an answer. */
  awaiting?: string;
}

export type ExtractionTag =
  | { kind: "name-found"; field: string }
  | { kind: "correction"; field: string; from: string; to: string }
  | { kind: "filler-removed"; count: number }
  | { kind: "low-confidence"; field: string };
