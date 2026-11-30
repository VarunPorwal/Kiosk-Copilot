"use client";
/**
 * The counter session: one applicant, one form. Guard re-runs on every change.
 */
import { create } from "zustand";
import type { ExtractionTag, FieldMap, GuardResult, Source } from "@/core/types";
import { RECIPES, getRecipe } from "@/core/recipes";
import { runGuard } from "@/core/rules/guard";
import { mergeFields } from "@/core/application";
import { DEFAULT_LANG, type LangCode } from "@/core/i18n/languages";

const LANG_KEY = "kc-lang";
function saveLang(v: { lang: LangCode; autoDetect: boolean }) {
  try {
    localStorage.setItem(LANG_KEY, JSON.stringify(v));
  } catch {}
}

export type Step = "identify" | "speak" | "documents" | "guard" | "readback" | "fill";

/** Spoken confirmation of the read-back, kept as proof with the application. */
export interface Confirmation {
  at: number;
  lang: string;
  /** What the applicant said ("हाँ, सही है"). */
  transcript: string;
  /** The exact read-back lines that were played. */
  readbackText: string;
  /** SHA-256 (hex) of readbackText. */
  readbackHash: string;
  /** Recording of the confirmation (≤ ~300 KB); absent if too large or unavailable. */
  audio?: Blob;
}

export interface Toast {
  id: number;
  text: string;
  tone: "info" | "ok" | "warn" | "bad";
}

export interface SessionTag {
  id: number;
  tag: ExtractionTag;
  at: number;
}

interface SessionState {
  recipeId: string;
  fields: FieldMap;
  documents: string[];
  guard: GuardResult;
  memberId: string | null;
  householdId: string | null;
  applicantPhotoInitials: string;
  startedAt: number;
  /** Fields captured before the current utterance; partials re-apply on top of it. */
  snapshot: FieldMap | null;
  liveCaption: string;
  lastTranscript: string;
  tags: SessionTag[];
  changed: Record<string, number>;
  readingField: string | null;
  /** Field the operator just asked about; the applicant's answer goes here. */
  awaitingField: string | null;
  /** Question that was pending when the current recording started. */
  pendingField: string | null;
  confirmed: boolean;
  /** Proof that the applicant confirmed the read-back by voice. Cleared whenever fields change. */
  confirmation: Confirmation | null;
  overrides: string[];
  filledAt: number | null;
  toasts: Toast[];
  consent: boolean;
  /** Language the applicant speaks (chosen in the picker). */
  lang: LangCode;
  /** When on, the language detected from speech overrides `lang` for this applicant. */
  autoDetect: boolean;
  /** Last language detected from the applicant's speech. */
  detectedLang: LangCode | null;

  setLang: (lang: LangCode) => void;
  setAutoDetect: (v: boolean) => void;
  setDetected: (lang: LangCode | null) => void;
  /** Loads the saved language preference (call once on mount). */
  hydrateLang: () => void;
  setRecipe: (id: string) => void;
  beginUtterance: () => void;
  applyPartial: (fields: Record<string, { value: string; confidence: number }>, caption: string) => void;
  applyFinal: (fields: Record<string, { value: string; confidence: number }>, transcript: string, tags: ExtractionTag[]) => void;
  applySource: (fields: Record<string, { value: string; confidence: number }>, source: Source) => string[];
  setField: (key: string, value: string) => void;
  applyPatch: (patch: Record<string, string>) => void;
  toggleDoc: (id: string) => void;
  setDocs: (ids: string[]) => void;
  setReading: (key: string | null) => void;
  setAwaiting: (key: string | null) => void;
  setConfirmed: (v: boolean) => void;
  setConfirmation: (c: Confirmation | null) => void;
  addOverride: (reason: string) => void;
  setFilled: () => void;
  setMember: (memberId: string | null, householdId: string | null) => void;
  setConsent: (v: boolean) => void;
  toast: (text: string, tone?: Toast["tone"]) => void;
  dismissToast: (id: number) => void;
  reset: (recipeId?: string) => void;
}

let seq = 1;

function guardFor(recipeId: string, fields: FieldMap, docs: string[]): GuardResult {
  const recipe = getRecipe(recipeId) ?? RECIPES[0];
  return runGuard(recipe, fields, docs);
}

function markChanged(prev: Record<string, number>, keys: string[]) {
  const now = Date.now();
  const next = { ...prev };
  keys.forEach((k) => (next[k] = now));
  return next;
}

const initialRecipe = RECIPES[0].id;

export const useSession = create<SessionState>((set, get) => ({
  recipeId: initialRecipe,
  fields: {},
  documents: ["aadhaar"],
  guard: guardFor(initialRecipe, {}, ["aadhaar"]),
  memberId: null,
  householdId: null,
  applicantPhotoInitials: "",
  startedAt: Date.now(),
  snapshot: null,
  liveCaption: "",
  lastTranscript: "",
  tags: [],
  changed: {},
  readingField: null,
  awaitingField: null,
  pendingField: null,
  confirmed: false, confirmation: null,
  overrides: [],
  filledAt: null,
  toasts: [],
  consent: false,
  lang: DEFAULT_LANG,
  autoDetect: true,
  detectedLang: null,

  setLang: (lang) => {
    set({ lang, detectedLang: null });
    saveLang({ lang, autoDetect: get().autoDetect });
  },
  setAutoDetect: (autoDetect) => {
    set({ autoDetect });
    saveLang({ lang: get().lang, autoDetect });
  },
  setDetected: (detectedLang) => set({ detectedLang }),
  hydrateLang: () => {
    try {
      const v = JSON.parse(localStorage.getItem(LANG_KEY) || "null");
      if (v && typeof v.lang === "string") set({ lang: v.lang, autoDetect: v.autoDetect !== false });
    } catch {}
  },

  setRecipe: (id) => {
    const s = get();
    set({ recipeId: id, guard: guardFor(id, s.fields, s.documents), confirmed: false, confirmation: null, filledAt: null });
  },

  beginUtterance: () => set((s) => ({ snapshot: s.fields, liveCaption: "", pendingField: s.awaitingField })),

  applyPartial: (incoming, caption) => {
    const s = get();
    const base = s.snapshot ?? s.fields;
    const { fields, changed } = mergeFields(base, incoming, "voice");
    const really = changed.filter((k) => s.fields[k]?.value !== fields[k]?.value);
    set({ fields, liveCaption: caption, changed: markChanged(s.changed, really), guard: guardFor(s.recipeId, fields, s.documents), confirmed: false, confirmation: null });
  },

  applyFinal: (incoming, transcript, tags) => {
    const s = get();
    const base = s.snapshot ?? s.fields;
    const { fields } = mergeFields(base, incoming, "voice");
    const really = Object.keys(fields).filter((k) => s.fields[k]?.value !== fields[k]?.value);
    const now = Date.now();
    set({
      fields,
      snapshot: null,
      liveCaption: transcript,
      lastTranscript: transcript,
      changed: markChanged(s.changed, really),
      tags: [...s.tags, ...tags.map((tag) => ({ id: seq++, tag, at: now }))].slice(-12),
      guard: guardFor(s.recipeId, fields, s.documents),
      confirmed: false, confirmation: null,
    });
  },

  applySource: (incoming, source) => {
    const s = get();
    const { fields, changed } = mergeFields(s.fields, incoming, source);
    set({ fields, changed: markChanged(s.changed, changed), guard: guardFor(s.recipeId, fields, s.documents), confirmed: false, confirmation: null });
    return changed;
  },

  setField: (key, value) => {
    const s = get();
    const fields: FieldMap = { ...s.fields };
    if (!value) delete fields[key];
    else fields[key] = { value, source: "operator", confidence: 1, updatedAt: Date.now() };
    set({ fields, changed: markChanged(s.changed, [key]), guard: guardFor(s.recipeId, fields, s.documents), confirmed: false, confirmation: null });
  },

  applyPatch: (patch) => {
    const s = get();
    const fields: FieldMap = { ...s.fields };
    for (const [k, v] of Object.entries(patch)) {
      const prev = fields[k];
      fields[k] = { value: v, source: prev?.source === "aadhaar" ? "aadhaar" : "operator", confidence: 1, updatedAt: Date.now() };
    }
    set({ fields, changed: markChanged(s.changed, Object.keys(patch)), guard: guardFor(s.recipeId, fields, s.documents), confirmed: false, confirmation: null });
  },

  toggleDoc: (id) => {
    const s = get();
    const documents = s.documents.includes(id) ? s.documents.filter((d) => d !== id) : [...s.documents, id];
    set({ documents, guard: guardFor(s.recipeId, s.fields, documents) });
  },

  setDocs: (ids) => {
    const s = get();
    set({ documents: ids, guard: guardFor(s.recipeId, s.fields, ids) });
  },

  setReading: (key) => set({ readingField: key }),
  setAwaiting: (key) => set((st) => (st.awaitingField === key ? st : { awaitingField: key })),
  setConfirmed: (v) => set(v ? { confirmed: true } : { confirmed: false, confirmation: null }),
  setConfirmation: (c) => set({ confirmation: c }),
  addOverride: (reason) => set((s) => ({ overrides: [...s.overrides, reason] })),
  setFilled: () => set({ filledAt: Date.now() }),
  setMember: (memberId, householdId) => set({ memberId, householdId }),
  setConsent: (v) => set({ consent: v }),

  toast: (text, tone = "info") => {
    const id = seq++;
    set((s) => ({ toasts: [...s.toasts, { id, text, tone }].slice(-3) }));
    setTimeout(() => get().dismissToast(id), 3200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  reset: (recipeId) => {
    const id = recipeId ?? get().recipeId;
    set({
      recipeId: id,
      fields: {},
      documents: ["aadhaar"],
      guard: guardFor(id, {}, ["aadhaar"]),
      memberId: null,
      householdId: null,
      startedAt: Date.now(),
      snapshot: null,
      liveCaption: "",
      lastTranscript: "",
      tags: [],
      changed: {},
      readingField: null,
  awaitingField: null,
  pendingField: null,
      confirmed: false, confirmation: null,
      overrides: [],
      filledAt: null,
      consent: false,
      detectedLang: null,
    });
  },
}));

/** The language to talk to the current applicant in. */
export function applicantLang(st: { lang: LangCode; autoDetect: boolean; detectedLang: LangCode | null }): LangCode {
  return st.autoDetect && st.detectedLang ? st.detectedLang : st.lang;
}
