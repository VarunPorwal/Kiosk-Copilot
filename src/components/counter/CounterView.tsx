"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Camera, FileCheck2, PanelRight, RotateCcw, ScanLine, Users, Volume2, WandSparkles, Square, Zap } from "lucide-react";
import { RECIPES, getRecipe } from "@/core/recipes";
import { allowedFor } from "@/core/extractor/hinglish";
import { fieldsFromAadhaar, plainValues } from "@/core/application";
import { fillForm, formatForPortal } from "@/core/fill/domFill";
import { FIELD_SYNONYMS } from "@/core/fill/synonyms";
import { ageFrom } from "@/core/rules/guard";
import type { FieldDef, GuardIssue } from "@/core/types";
import type { LangCode } from "@/core/i18n/languages";
import { applicantLang, useSession } from "@/lib/session";
import { askIn, confirmIn, detectScriptLanguage, extractIn, phrase, readbackIn, sampleFor, scriptClass, toLangCode } from "@/lib/i18n";
import { getLanguage } from "@/core/i18n/languages";
import { LanguagePicker, DetectedChip } from "./LanguagePicker";
import { useVoice, voiceSupport } from "@/lib/voice/useVoice";
import { prefetchLines, sayOnce, speakLines, type SpeakHandle } from "@/lib/voice/speak";
import { engineName, getProviders, readDocument, refine, type Providers } from "@/lib/api";
import { blobToBase64, listVocab, logEvent, saveApplication, saveHousehold, saveMember, sha256Hex, type Member, type StoredConfirmation } from "@/lib/db";
import { Button, Dialog, Kbd } from "../ui";
import { CopilotPill, type PillMode } from "./CopilotPill";
import { FieldCard } from "./FieldCard";
import { GuardList, VerdictPill } from "./GuardCard";
import { AadhaarScanner } from "./AadhaarScanner";
import { FamilyFinder } from "./FamilyFinder";
import { SubmitSheet } from "./SubmitSheet";
import { cn } from "@/lib/cn";

const GROUP_TITLES: Record<FieldDef["group"], { hi: string; en: string }> = {
  personal: { hi: "व्यक्तिगत", en: "Personal" },
  address: { hi: "पता", en: "Address" },
  education: { hi: "शिक्षा", en: "Education" },
  income: { hi: "आय", en: "Income" },
  bank: { hi: "बैंक", en: "Bank" },
};

const TAG_TEXT = {
  "name-found": { hi: "नाम मिला", cls: "bg-brand-soft text-brand" },
  correction: { hi: "सुधार पकड़ा", cls: "bg-voice-soft text-voice" },
  "filler-removed": { hi: "फालतू शब्द हटाए", cls: "bg-surface-2 text-ink-muted" },
  "low-confidence": { hi: "शक है — जाँचें", cls: "bg-warn-soft text-warn" },
} as const;

function initials(name?: string) {
  return (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function CounterView() {
  const s = useSession();
  const recipe = getRecipe(s.recipeId) ?? RECIPES[0];
  const allowed = useMemo(() => allowedFor(recipe), [recipe]);
  const lang = applicantLang(s);
  useEffect(() => useSession.getState().hydrateLang(), []);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [providers, setProviders] = useState<Providers | null>(null);
  const [vocab, setVocab] = useState<string[]>([]);
  const [pillMode, setPillMode] = useState<PillMode>("idle");
  const [doneText, setDoneText] = useState<string>();
  const [question, setQuestion] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [familyOpen, setFamilyOpen] = useState(false);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const [submitted, setSubmitted] = useState<{ appNumber: string; seconds: number } | null>(null);
  const [filling, setFilling] = useState<{ done: number; total: number } | null>(null);
  const [refining, setRefining] = useState(false);
  const [reading, setReading] = useState(false);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [mobileView, setMobileView] = useState<"copilot" | "portal">("copilot");
  const speakRef = useRef<SpeakHandle | null>(null);
  const readbackTextRef = useRef("");
  const readbackLangRef = useRef<string | null>(null);
  const confirmModeRef = useRef(false);
  const support = useMemo(() => (typeof window === "undefined" ? { recognition: true, mic: true } : voiceSupport()), []);

  useEffect(() => {
    getProviders().then(setProviders);
    listVocab().then((v) => setVocab(v.map((x) => x.word)));
  }, []);

  // ---------- voice ----------
  const voice = useVoice({
    lang: getLanguage(lang).browserSpeech,
    sttLanguage: s.autoDetect ? "auto" : lang,
    onPartial: (text) => {
      if (confirmModeRef.current) {
        // Close the mic the moment the applicant says yes or no.
        if (confirmIn(text, applicantLang(useSession.getState()))) void voiceRef.current?.stop();
        return;
      }
      const t0 = performance.now();
      const ex = extractIn(text, { allowed, vocabulary: vocab, lang, leadField: useSession.getState().pendingField ?? undefined });
      useSession.getState().applyPartial(ex.fields, text);
      useSession.getState().setAwaiting(ex.awaiting ?? null);
      setLastMs(Math.round(performance.now() - t0));
    },
    onFinal: async (r) => {
      if (confirmModeRef.current) {
        confirmModeRef.current = false;
        const ans = confirmIn(r.transcript, lang);
        if (ans === "yes") {
          s.setConfirmed(true);
          // Keep proof: what was read, what they said, when, and the recording (small clips only).
          const readbackText = readbackTextRef.current;
          void (async () => {
            const readbackHash = readbackText ? await sha256Hex(readbackText) : "";
            const audio = r.audio && r.audio.size > 0 && r.audio.size <= 300_000 ? r.audio : undefined;
            if (useSession.getState().confirmed) {
              useSession.getState().setConfirmation({ at: Date.now(), lang: readbackLangRef.current ?? lang, transcript: r.transcript.trim(), readbackText, readbackHash, audio });
            }
          })();
          setDoneText(phrase(lang, "confirmed"));
          setPillMode("done");
          s.toast("Applicant confirmed the read-back", "ok");
          void logEvent("readback_confirmed");
        } else if (ans === "no") {
          setPillMode("idle");
          setQuestion(phrase(lang, "wrongWhich"));
          void sayOnce(phrase(lang, "wrongWhich"), lang);
        } else {
          setPillMode("idle");
        }
        return;
      }
      const transcript = r.transcript.trim();
      if (!transcript) {
        setPillMode("idle");
        return;
      }
      // Language: what the server engine detected, else the script of the transcript.
      const st0 = useSession.getState();
      const detected = toLangCode(r.language) ?? detectScriptLanguage(transcript);
      if (st0.autoDetect && detected) st0.setDetected(detected);
      const effLang = st0.autoDetect && detected ? detected : st0.lang;
      const ex = extractIn(transcript, { allowed, vocabulary: vocab, lang: effLang, leadField: st0.pendingField ?? undefined });
      // If the mic stopped right after a question, remember it so the next recording's answer lands there.
      useSession.getState().setAwaiting(ex.awaiting ?? null);
      const before = Object.keys(useSession.getState().snapshot ?? {}).length;
      useSession.getState().applyFinal(ex.fields, transcript, ex.tags);
      void logEvent("utterance", { engine: r.engine, fields: Object.keys(ex.fields).length });
      const count = Math.max(0, Object.keys(useSession.getState().fields).length - before);
      setDoneText(count ? `${count} जानकारी भरी` : "समझ गया");
      setPillMode("done");

      // Refine pass (Gemini / Claude) in the background — upgrades fields, never blocks.
      const p = providers ?? (await getProviders());
      if (p.extract !== "rules") {
        setRefining(true);
        const known = plainValues(useSession.getState().fields);
        const res = await refine(transcript, recipe.id, vocab, known, effLang);
        setRefining(false);
        if (res) {
          const changed = useSession.getState().applySource(res.fields, "voice");
          if (res.corrections?.length) {
            const st = useSession.getState();
            useSession.setState({ tags: [...st.tags, ...res.corrections.map((c, i) => ({ id: Date.now() + i, tag: { kind: "correction" as const, field: c.key, from: c.from, to: c.to }, at: Date.now() }))].slice(-12) });
          }
          const refinedLang = toLangCode(res.language);
          if (refinedLang && useSession.getState().autoDetect && !detected) useSession.getState().setDetected(refinedLang);
          if (changed.length) s.toast(`${engineName(res.engine ?? p.extract)} refined ${changed.length} field${changed.length > 1 ? "s" : ""} in ${(res.ms / 1000).toFixed(1)}s`, "info");
        }
      }
      askNext();
    },
  });

  /** Streams a scripted utterance through the same pipeline as live speech (for demos without a mic, and tests). */
  const simulate = useCallback(
    async (text: string, sampleLang?: LangCode) => {
      if (voice.state !== "idle") return;
      const sl = sampleLang ?? detectScriptLanguage(text) ?? useSession.getState().lang;
      if (useSession.getState().autoDetect) useSession.getState().setDetected(sl);
      useSession.getState().beginUtterance();
      setPillMode("listening");
      const words = text.split(" ");
      for (let i = 1; i <= words.length; i++) {
        const partial = words.slice(0, i).join(" ");
        const ex = extractIn(partial, { allowed, vocabulary: vocab, lang: sl });
        useSession.getState().applyPartial(ex.fields, partial);
        useSession.getState().setAwaiting(ex.awaiting ?? null);
        // Pause a beat after each question, like a real exchange at the counter.
        await new Promise((r) => setTimeout(r, ex.awaiting ? 320 : 90));
      }
      useSession.getState().setAwaiting(null);
      setPillMode("understanding");
      await new Promise((r) => setTimeout(r, 250));
      const ex = extractIn(text, { allowed, vocabulary: vocab, lang: sl });
      useSession.getState().applyFinal(ex.fields, text, ex.tags);
      setDoneText(`${Object.keys(ex.fields).length} जानकारी भरी`);
      setPillMode("done");
      askNext();
      // Same refine pass as live speech, so the sample shows the real pipeline.
      const p = providers ?? (await getProviders());
      if (p.extract !== "rules") {
        setRefining(true);
        const res = await refine(text, recipe.id, vocab, plainValues(useSession.getState().fields), sl);
        setRefining(false);
        if (res) {
          const changed = useSession.getState().applySource(res.fields, "voice");
          if (changed.length) s.toast(`${engineName(res.engine ?? p.extract)} refined ${changed.length} field${changed.length > 1 ? "s" : ""} in ${(res.ms / 1000).toFixed(1)}s`, "info");
          askNext();
        }
      }
    },
    [voice.state, allowed, vocab, providers, recipe], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    (window as unknown as { __kc?: unknown }).__kc = { simulate };
  }, [simulate]);

  const askNext = useCallback(() => {
    const st = useSession.getState();
    // Continue after the field filled most recently (wrap around), not from the top of the form.
    let lastIdx = -1;
    let lastAt = 0;
    recipe.fields.forEach((f, i) => {
      const at = st.changed[f.key] ?? 0;
      if (at > lastAt) {
        lastAt = at;
        lastIdx = i;
      }
    });
    const ordered = [...recipe.fields.slice(lastIdx + 1), ...recipe.fields.slice(0, lastIdx + 1)];
    const pending = st.awaitingField ? recipe.fields.find((f) => f.key === st.awaitingField && st.guard.missing.includes(f.key)) : undefined;
    const next = pending ?? ordered.find((f) => st.guard.missing.includes(f.key) && f.ask);
    setQuestion(next ? askIn(recipe, next.key, applicantLang(st)) : null);
  }, [recipe]);

  useEffect(() => {
    if (voice.state === "listening") setPillMode(confirmModeRef.current ? "confirm" : "listening");
    else if (voice.state === "starting") setPillMode("starting");
    else if (voice.state === "understanding") setPillMode("understanding");
    else if (voice.state === "error") setPillMode("error");
  }, [voice.state]);

  useEffect(() => {
    if (pillMode !== "done") return;
    const t = setTimeout(() => setPillMode("idle"), 1400);
    return () => clearTimeout(t);
  }, [pillMode]);

  useEffect(() => {
    if (voice.error) s.toast(voice.error, "bad");
  }, [voice.error]); // eslint-disable-line react-hooks/exhaustive-deps

  const togglePill = useCallback(() => {
    if (voice.state === "listening") {
      void voice.stop();
      return;
    }
    if (voice.state !== "idle" && voice.state !== "error") return;
    speakRef.current?.stop();
    confirmModeRef.current = false;
    useSession.getState().beginUtterance();
    if (!useSession.getState().lastTranscript) void logEvent("intake_started", { recipe: recipe.id });
    void voice.start();
  }, [voice, recipe.id]);

  // Keep the field the operator just asked about in view while the applicant answers.
  const awaitingField = s.awaitingField;
  useEffect(() => {
    if (awaitingField) document.querySelector(`[data-field="${awaitingField}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [awaitingField]);

  const voiceRef = useRef(voice);
  voiceRef.current = voice;

  // Close the mic once every required field is filled and the speaker has paused.
  const missingCount = s.guard.missing.length;
  const caption = s.liveCaption;
  useEffect(() => {
    if (voice.state !== "listening" || confirmModeRef.current || missingCount > 0) return;
    const t = setTimeout(() => {
      if (useSession.getState().guard.missing.length === 0 && !confirmModeRef.current) {
        void voiceRef.current?.stop();
        useSession.getState().toast("सब जानकारी भर गई — माइक बंद · All fields filled, mic off", "ok");
      }
    }, 1500);
    return () => clearTimeout(t);
  }, [missingCount, caption, voice.state]);

  // ---------- Aadhaar & family ----------
  const onIdentity = useCallback(
    (id: Parameters<typeof fieldsFromAadhaar>[0], demo: boolean) => {
      const changed = useSession.getState().applySource(fieldsFromAadhaar(id), "aadhaar");
      if (!useSession.getState().documents.includes("aadhaar")) useSession.getState().toggleDoc("aadhaar");
      s.toast(`${demo ? "Demo " : ""}Aadhaar read · ${changed.length} verified fields`, "ok");
      void logEvent("aadhaar_scanned", { demo });
      askNext();
    },
    [s, askNext],
  );

  const onPickMember = useCallback(
    (m: Member) => {
      const fields = Object.fromEntries(Object.entries(m.fields).map(([k, v]) => [k, { value: v.value, confidence: Math.min(1, v.confidence) }]));
      useSession.getState().reset();
      useSession.getState().setRecipe(recipe.id);
      const changed = useSession.getState().applySource(fields, "profile");
      useSession.getState().setDocs(Array.from(new Set(["aadhaar", ...m.documents])));
      useSession.getState().setMember(m.id, m.householdId);
      setFamilyOpen(false);
      s.toast(`${m.name}: ${changed.length} fields from family profile`, "ok");
      void logEvent("profile_used");
      askNext();
    },
    [recipe.id, s, askNext],
  );

  // ---------- Document photos ----------
  const [docBusy, setDocBusy] = useState<string | null>(null);
  const onDocPhoto = useCallback(
    async (docId: string, file: File) => {
      if (!useSession.getState().documents.includes(docId)) useSession.getState().toggleDoc(docId);
      const p = providers ?? (await getProviders());
      if (p.vision === "manual") {
        s.toast("Photo attached. Add GEMINI_API_KEY or ANTHROPIC_API_KEY to read documents automatically.", "info");
        return;
      }
      setDocBusy(docId);
      // Compress in the browser first: smaller upload, faster answer.
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas");
      c.width = Math.round(bmp.width * scale);
      c.height = Math.round(bmp.height * scale);
      c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      const b64 = c.toDataURL("image/jpeg", 0.85).split(",")[1];
      const label = recipe.documents.find((d) => d.id === docId)?.label.en ?? docId;
      const res = await readDocument(b64, label, recipe.id);
      setDocBusy(null);
      if (!res) return s.toast("Could not read the photo — enter the values by hand", "warn");
      const changed = useSession.getState().applySource(res.fields, "document");
      void logEvent("document_read", { doc: docId, fields: changed.length });
      s.toast(`${label}: ${changed.length} fields read`, "ok");
    },
    [providers, recipe, s],
  );

  // ---------- Chrome extension hand-off ----------
  const [hasExtension, setHasExtension] = useState(false);
  useEffect(() => {
    const check = () => setHasExtension(document.documentElement.dataset.kcExtension === "1");
    check();
    const t = setInterval(check, 1500);
    return () => clearInterval(t);
  }, []);

  const sendToExtension = useCallback((silent = false) => {
    const st = useSession.getState();
    const fields = recipe.fields
      .filter((def) => st.fields[def.key]?.value)
      .map((def) => {
        const v = st.fields[def.key];
        const syn = FIELD_SYNONYMS[def.key] ?? { syn: [def.label.en] };
        return {
          key: def.key,
          label: def.label.en,
          labelHi: def.label.hi,
          value: formatForPortal(def, v.value),
          display: def.options?.find((o) => o.value === v.value)?.label,
          source: v.source,
          synonyms: [def.label.en, def.label.hi, ...syn.syn],
          not: syn.not ?? [],
        };
      });
    window.postMessage({ type: "kc-handoff", applicant: { name: st.fields.name?.value ?? "Applicant", service: recipe.title.en, fields } }, window.location.origin);
    void logEvent("extension_handoff", { fields: fields.length });
    if (!silent) s.toast(`${fields.length} fields sent to the side panel — open your portal tab and click Fill`, "ok");
  }, [recipe, s]);

  // Keep the Chrome extension in sync automatically: clicking its icon always shows the current applicant.
  const fieldsForSync = s.fields;
  useEffect(() => {
    if (!hasExtension || !Object.keys(fieldsForSync).length) return;
    const t = setTimeout(() => sendToExtension(true), 600);
    return () => clearTimeout(t);
  }, [hasExtension, fieldsForSync, sendToExtension]);

  // ---------- Guard fixes ----------
  const onFix = useCallback(
    (i: GuardIssue) => {
      if (!i.fix) return;
      useSession.getState().applyPatch(i.fix.patch);
      void logEvent("guard_fix", { rule: i.ruleId });
      s.toast("Fixed · " + i.fix.label.en, "ok");
    },
    [s],
  );

  const focusField = useCallback((key: string) => {
    const el = document.querySelector(`[data-field="${key}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    (el?.querySelector("button") as HTMLButtonElement | null)?.click();
  }, []);

  // ---------- Read-back ----------
  const lines = useMemo(() => readbackIn(recipe, s.fields, s.fields.nameHi?.value, lang), [recipe, s.fields, lang]);

  useEffect(() => {
    // Prefetch read-back audio while the guard is being resolved, so it plays instantly.
    if (s.guard.verdict === "green") {
      const t = setTimeout(() => void prefetchLines(lines.map((l) => l.text), lang), 400);
      return () => clearTimeout(t);
    }
  }, [s.guard.verdict, lines, lang]);

  const startReadback = useCallback(() => {
    if (reading) {
      speakRef.current?.stop();
      setReading(false);
      s.setReading(null);
      return;
    }
    if (voice.state === "listening") void voice.stop();
    setReading(true);
    void logEvent("readback_started");
    readbackTextRef.current = lines.map((l) => l.text).join("\n");
    readbackLangRef.current = lang;
    const h = speakLines(
      lines.map((l) => l.text),
      (i) => {
        const key = i >= 0 ? lines[i]?.field : null;
        useSession.getState().setReading(key && !key.startsWith("_") ? key : null);
        if (key && !key.startsWith("_")) document.querySelector(`[data-field="${key}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      },
      lang,
    );
    speakRef.current = h;
    void h.done.then(() => {
      setReading(false);
      useSession.getState().setReading(null);
      if (support.recognition) {
        confirmModeRef.current = true;
        useSession.getState().beginUtterance();
        void voice.start();
        setTimeout(() => {
          if (confirmModeRef.current) void voiceRef.current?.stop();
        }, 6000);
      }
    });
  }, [reading, lines, voice, s, support.recognition, lang]);

  // ---------- Fill ----------
  const doFill = useCallback(
    async (force = false) => {
      const st = useSession.getState();
      if (st.guard.verdict === "red" && !force) {
        setOverrideOpen(true);
        return;
      }
      setMobileView("portal");
      const doc = iframeRef.current?.contentDocument;
      if (!doc) return s.toast("Portal is still loading", "warn");
      const values = plainValues(st.fields);
      const total = recipe.fields.filter((f) => values[f.key]).length;
      setFilling({ done: 0, total });
      const report = await fillForm(doc, recipe, values, {
        stagger: 55,
        onField: (key, ok, i) => {
          const row = doc.querySelector(`[data-field-row="${key}"]`);
          if (row && ok) {
            row.classList.remove("kc-sweep");
            void (row as HTMLElement).offsetWidth;
            row.classList.add("kc-sweep");
            row.scrollIntoView({ behavior: "smooth", block: "nearest" });
          }
          setFilling({ done: i + 1, total });
        },
      });
      setFilling(null);
      useSession.getState().setFilled();
      void logEvent("fill_done", { filled: report.filled.length, failed: report.failed.length });
      doc.querySelector("[data-human-only]")?.scrollIntoView({ behavior: "smooth", block: "center" });
      (doc.querySelector("#captcha") as HTMLInputElement | null)?.focus();
      s.toast(`${report.filled.length} fields filled${report.failed.length ? ` · ${report.failed.length} need a hand` : ""} — आपकी बारी: captcha और Submit`, report.failed.length ? "warn" : "ok");
    },
    [recipe, s],
  );

  // Portal tells us when the operator submitted.
  useEffect(() => {
    const onMsg = async (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "kc-portal-submitted") return;
      const st = useSession.getState();
      const seconds = Math.round((Date.now() - st.startedAt) / 1000);
      const c = st.confirmed ? st.confirmation : null;
      const confirmation: StoredConfirmation | undefined = c
        ? { at: c.at, lang: c.lang, transcript: c.transcript, readbackText: c.readbackText, readbackHash: c.readbackHash, audio: c.audio ? { mime: c.audio.type || "audio/webm", base64: await blobToBase64(c.audio) } : undefined }
        : undefined;
      await saveApplication({
        confirmation,
        memberId: st.memberId ?? "",
        memberName: st.fields.name?.value ?? "Applicant",
        recipeId: st.recipeId,
        fields: st.fields,
        guard: st.guard,
        overrides: st.overrides,
        appNumber: e.data.appNumber,
        status: "submitted",
        statusHistory: [{ status: "submitted", at: Date.now() }],
        seconds,
        createdAt: Date.now(),
      });
      void logEvent("submitted", { recipe: st.recipeId, seconds, fee: getRecipe(st.recipeId)?.fee ?? 0, guardFixes: 0, profile: !!st.memberId });
      setSubmitted({ appNumber: e.data.appNumber, seconds });
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  const saveFamily = useCallback(async () => {
    const st = useSession.getState();
    const f = st.fields;
    const now = Date.now();
    let householdId = st.householdId;
    if (!householdId) {
      const h = await saveHousehold({
        label: `${(f.name?.value ?? "").split(" ").slice(-1)[0] || "New"} family`,
        village: f.village?.value ?? "",
        district: f.district?.value ?? "",
        mobile: f.mobile?.value ?? "",
        consentAt: now,
        retainUntil: now + 365 * 864e5,
      });
      householdId = h.id;
    }
    const keep = Object.fromEntries(Object.entries(f).filter(([k]) => !["marks", "purpose"].includes(k)));
    const m = await saveMember({ id: st.memberId ?? undefined, householdId, relation: "Self", name: f.name?.value ?? "Applicant", nameHi: f.nameHi?.value, fields: keep, documents: st.documents });
    useSession.getState().setMember(m.id, householdId);
    void logEvent("profile_saved");
    s.toast("Family profile saved (encrypted on this PC)", "ok");
  }, [s]);

  // ---------- keyboard ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement)?.isContentEditable) return;
      if (document.querySelector("[role=dialog]")) return;
      if (e.code === "Space") {
        e.preventDefault();
        togglePill();
      } else if (e.key === "f" || e.key === "F") void doFill();
      else if (e.key === "r" || e.key === "R") startReadback();
      else if (e.key === "/") {
        e.preventDefault();
        setFamilyOpen(true);
      } else if (e.key === "a" || e.key === "A") setScanOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePill, doFill, startReadback]);

  // ---------- derived ----------
  const groups = useMemo(() => {
    const order: FieldDef["group"][] = ["personal", "address", "education", "income", "bank"];
    return order.map((g) => ({ g, fields: recipe.fields.filter((f) => f.group === g) })).filter((x) => x.fields.length);
  }, [recipe]);
  const issueByField = useMemo(() => {
    const m: Record<string, "fail" | "warn"> = {};
    s.guard.issues.forEach((i) => i.field && (m[i.field] = m[i.field] === "fail" ? "fail" : i.severity));
    return m;
  }, [s.guard]);
  const filledCount = recipe.fields.filter((f) => s.fields[f.key]?.value).length;
  const name = s.fields.name?.value;
  const age = ageFrom(s.fields.dob?.value);
  const recentTags = s.tags.filter((t) => Date.now() - t.at < 8000).slice(-4);
  const step: "identify" | "speak" | "guard" | "readback" | "fill" | "submit" = !name ? "identify" : s.guard.missing.length ? "speak" : s.guard.verdict === "red" ? "guard" : !s.confirmed ? "readback" : !s.filledAt ? "fill" : "submit";
  const STEPS = [
    { id: "identify", hi: "पहचान" },
    { id: "speak", hi: "बोलें" },
    { id: "guard", hi: "जाँच" },
    { id: "readback", hi: "सुनाएँ" },
    { id: "fill", hi: "भरें" },
    { id: "submit", hi: "जमा" },
  ] as const;
  const stepIdx = STEPS.findIndex((x) => x.id === step);

  return (
    <div className="flex h-full flex-col">
      {/* Top bar */}
      <header className="relative z-30 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-surface/80 px-3 backdrop-blur sm:gap-3 sm:px-4">
        <div className="flex rounded-full border border-line bg-surface-2 p-1" role="tablist" aria-label="Service">
          {RECIPES.map((r) => (
            <button
              key={r.id}
              role="tab"
              aria-selected={r.id === recipe.id}
              onClick={() => s.setRecipe(r.id)}
              className={cn("relative rounded-full px-2.5 py-1.5 text-[12.5px] font-medium transition-colors sm:px-3.5 sm:text-[13px]", r.id === recipe.id ? "text-ink" : "text-ink-muted hover:text-ink")}
            >
              {r.id === recipe.id && <motion.span layoutId="svc" className="absolute inset-0 rounded-full bg-surface shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="hindi relative">{r.short.hi}</span>
            </button>
          ))}
        </div>

        <LanguagePicker lang={s.lang} autoDetect={s.autoDetect} detected={s.detectedLang} onLang={s.setLang} onAutoDetect={s.setAutoDetect} />

        <div className="mx-auto hidden min-w-0 items-center gap-2.5 md:flex">
          <AnimatePresence mode="wait">
            {name ? (
              <motion.div key="who" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex min-w-0 items-center gap-2.5 rounded-full border border-line bg-surface py-1 pl-1 pr-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-[12px] font-semibold text-white dark:text-[#121110]">{initials(name)}</span>
                <span className="font-display truncate text-[21px] leading-none">{name}</span>
                {age !== null && <span className="text-[13px] text-ink-muted">· {age} yrs</span>}
                {s.memberId && <span className="rounded-full bg-[color-mix(in_srgb,#8b5cf6_15%,transparent)] px-2 py-0.5 text-[11px] font-medium text-[#7c4ddb] dark:text-[#b69cff]">Returning family</span>}
              </motion.div>
            ) : (
              <motion.span key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="hindi text-[14px] text-ink-muted">
                नया आवेदक · New applicant
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-2">
          {providers && (
            <span title="Engines in use" className="hidden items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] text-ink-muted lg:inline-flex">
              <Zap size={12} className={providers.extract !== "rules" ? "text-brand" : ""} />
              {engineName(providers.stt)} + {engineName(providers.extract)}
              {lastMs !== null && <span className="tabular-nums">· {lastMs}ms</span>}
            </span>
          )}
          <VerdictPill guard={s.guard} />
          <Button
            variant="ghost"
            size="sm"
            aria-label="New applicant"
            onClick={() => {
              speakRef.current?.stop();
              s.reset();
              setQuestion(null);
              iframeRef.current?.contentWindow?.location.reload();
            }}
          >
            <RotateCcw size={15} /> <span className="hidden sm:inline">New</span>
          </Button>
        </div>
      </header>

      <div className="flex shrink-0 gap-1 border-b border-line bg-surface px-3 py-2 lg:hidden" role="tablist" aria-label="View">
        {(["copilot", "portal"] as const).map((v) => (
          <button key={v} role="tab" aria-selected={mobileView === v} onClick={() => setMobileView(v)} className={cn("flex-1 rounded-full py-1.5 text-[13px] font-medium", mobileView === v ? "bg-ink text-paper" : "text-ink-muted")}>
            {v === "copilot" ? "Copilot" : "Portal"}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Portal pane */}
        <section className={cn("dotgrid relative min-w-0 flex-1 p-2 pb-0 sm:p-5 sm:pb-0 lg:block", mobileView === "portal" ? "block" : "hidden")}>
          <div className="relative h-[calc(100%-88px)] overflow-hidden rounded-[28px] border-[1.5px] border-ink bg-white shadow-[0_30px_70px_-30px_rgba(15,19,17,0.45)]">
            <div className="flex h-10 items-center gap-2 bg-ink px-4">
              <span className="flex gap-1.5">
                <span className="size-2.5 rounded-full bg-[#f2b8b5]" />
                <span className="size-2.5 rounded-full bg-[#f5dca4]" />
                <span className="size-2.5 rounded-full bg-[#b9e3c6]" />
              </span>
              <span className="mx-auto truncate rounded-full bg-white/10 px-3 py-0.5 font-mono text-[11px] text-paper/70">practice-portal.demo/{recipe.portalPath.split("/").pop()}</span>
            </div>
            <iframe ref={iframeRef} key={recipe.id} src={`${recipe.portalPath}?embed=1`} title="Practice government portal" className="h-[calc(100%-36px)] w-full" />
            <AnimatePresence>
              {filling && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute right-4 top-12 rounded-full bg-ink px-3 py-1.5 text-[12px] font-medium text-paper shadow-float">
                  Filling {filling.done}/{filling.total}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Live caption + pill */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center gap-2 px-6">
            <AnimatePresence>
              {(s.liveCaption && (pillMode === "listening" || pillMode === "understanding" || pillMode === "done")) || question ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="pointer-events-auto max-w-[680px] rounded-2xl border border-line bg-surface/95 px-4 py-2.5 shadow-float backdrop-blur"
                >
                  {s.liveCaption && pillMode !== "idle" ? (
                    <p className={cn("line-clamp-2 text-[15px] leading-relaxed", scriptClass(detectScriptLanguage(s.liveCaption) ?? lang))}>{s.liveCaption}</p>
                  ) : question ? (
                    <p className="flex items-center gap-2 text-[15px]">
                      <span className="hindi text-ink-muted">अगला सवाल:</span> <span className={scriptClass(lang)}>{question}</span>
                      <button className="pointer-events-auto rounded-full p-1 text-ink-muted hover:bg-surface-2 hover:text-ink" aria-label="Ask aloud" onClick={() => void sayOnce(question, lang)}>
                        <Volume2 size={15} />
                      </button>
                    </p>
                  ) : null}
                  {(recentTags.length > 0 || (s.autoDetect && s.detectedLang)) && pillMode !== "listening" && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {s.autoDetect && s.detectedLang && <DetectedChip lang={s.detectedLang} />}
                      {recentTags.map((t) => (
                        <motion.span key={t.id} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={cn("hindi rounded-full px-2 py-0.5 text-[11.5px] font-medium", TAG_TEXT[t.tag.kind].cls)}>
                          {TAG_TEXT[t.tag.kind].hi}
                          {t.tag.kind === "correction" && <span className="font-sans"> · {t.tag.to}</span>}
                        </motion.span>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : null}
            </AnimatePresence>
            <div className="pointer-events-auto hidden lg:block">
              {support.recognition || (providers && providers.stt !== "browser") ? (
                <CopilotPill mode={pillMode} elapsed={voice.elapsed} readLevels={voice.readLevels} doneText={doneText} confirmText={phrase(lang, "sayYesNo")} onPress={togglePill} engine={refining && providers ? engineName(providers.extract) : undefined} />
              ) : (
                <div className="rounded-full border border-line bg-surface px-5 py-3 text-[13px] text-ink-muted shadow-float">Voice needs Chrome or Edge — you can still type in the panel.</div>
              )}
            </div>
          </div>
        </section>

        {/* Copilot panel */}
        <aside className={cn("w-full shrink-0 flex-col border-line bg-paper lg:flex lg:w-[400px] lg:border-l", mobileView === "copilot" ? "flex" : "hidden")} aria-label="Copilot">
          {/* Step rail */}
          <div className="flex items-center gap-1 border-b border-line px-4 py-3">
            {STEPS.map((st, i) => (
              <div key={st.id} className="flex flex-1 flex-col items-center gap-1">
                <div className={cn("h-1 w-full rounded-full transition-colors duration-500", i < stepIdx ? "bg-ok" : i === stepIdx ? "bg-brand" : "bg-line-strong")} />
                <span className={cn("hindi text-[11px]", i === stepIdx ? "font-semibold text-ink" : "text-ink-faint")}>{st.hi}</span>
              </div>
            ))}
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 scrollbar-thin">
            {!name && (
              <motion.div layout className="grid grid-cols-2 gap-2">
                <button onClick={() => setScanOpen(true)} className="flex flex-col items-start gap-2 rounded-[14px] border border-line bg-surface p-3 text-left hover:border-brand/40">
                  <ScanLine size={20} className="text-brand" />
                  <span>
                    <span className="hindi block text-[14px] font-medium">आधार स्कैन</span>
                    <span className="block text-[12px] text-ink-muted">
                      Scan Aadhaar QR <Kbd>A</Kbd>
                    </span>
                  </span>
                </button>
                <button onClick={() => setFamilyOpen(true)} className="flex flex-col items-start gap-2 rounded-[14px] border border-line bg-surface p-3 text-left hover:border-brand/40">
                  <Users size={20} className="text-brand" />
                  <span>
                    <span className="hindi block text-[14px] font-medium">परिवार खोजें</span>
                    <span className="block text-[12px] text-ink-muted">
                      Returning family <Kbd>/</Kbd>
                    </span>
                  </span>
                </button>
              </motion.div>
            )}

            {!s.lastTranscript && (
              <button
                onClick={() => {
                  const sample = sampleFor(recipe.id, lang);
                  const intro = !name && sample.lang === "hi-IN" ? "आपका नाम बताइए कमला बाई वर्मा, पति का नाम क्या है शंकरलाल वर्मा, जन्म तिथि बताइए 14 मार्च 1962, " : "";
                  void simulate(intro + sample.text, sample.lang);
                }}
                className="flex w-full items-center gap-2 rounded-[14px] border border-dashed border-line-strong px-3 py-2.5 text-left text-[13px] text-ink-muted hover:border-voice/50 hover:text-ink"
              >
                <Zap size={15} className="text-voice" />
                <span>
                  <span className="hindi">कोई माइक नहीं?</span> Play a sample {getLanguage(sampleFor(recipe.id, lang).lang).english} counter conversation
                </span>
              </button>
            )}

            <section aria-label="Rejection Guard">
              <GuardList guard={s.guard} recipe={recipe} onFix={onFix} onFocusField={focusField} />
            </section>

            <LayoutGroup>
              {groups.map(({ g, fields }) => (
                <section key={g} aria-label={GROUP_TITLES[g].en}>
                  <h3 className="mb-2 flex items-baseline gap-2 px-1">
                    <span className="hindi text-[13px] font-semibold">{GROUP_TITLES[g].hi}</span>
                    <span className="text-[11px] text-ink-faint">{GROUP_TITLES[g].en}</span>
                  </h3>
                  <div className="space-y-1.5">
                    {fields.map((def) => (
                      <FieldCard
                        key={def.key}
                        def={def}
                        fv={s.fields[def.key]}
                        changedAt={s.changed[def.key]}
                        reading={s.readingField === def.key}
                        awaiting={s.awaitingField === def.key && pillMode === "listening"}
                        issue={issueByField[def.key]}
                        onEdit={s.setField}
                        onAccept={(k, v) => s.applyPatch({ [k]: v })}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </LayoutGroup>

            <section aria-label="Documents">
              <h3 className="mb-2 flex items-baseline gap-2 px-1">
                <span className="hindi text-[13px] font-semibold">दस्तावेज़</span>
                <span className="text-[11px] text-ink-faint">Documents checked</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {recipe.documents.map((d) => {
                  const on = s.documents.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      onClick={() => s.toggleDoc(d.id)}
                      aria-pressed={on}
                      className={cn("hindi inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] transition-colors", on ? "border-ok/40 bg-ok-soft text-ink" : "border-line-strong bg-surface text-ink-muted hover:text-ink")}
                    >
                      <FileCheck2 size={13} className={on ? "text-ok" : ""} />
                      {d.label.hi}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {recipe.documents
                  .filter((d) => ["passbook", "marksheet", "incomeCert", "casteCert"].includes(d.id))
                  .map((d) => (
                    <label key={d.id} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-line-strong px-3 py-1.5 text-[12px] text-ink-muted hover:border-brand/50 hover:text-ink">
                      <Camera size={13} />
                      {docBusy === d.id ? "Reading…" : <span className="hindi">{d.label.hi} की फोटो</span>}
                      <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && void onDocPhoto(d.id, e.target.files[0])} />
                    </label>
                  ))}
              </div>
            </section>
          </div>

          {/* Mobile voice button */}
          <div className="flex justify-center border-t border-line bg-paper py-2 lg:hidden">
            <CopilotPill mode={pillMode} elapsed={voice.elapsed} readLevels={voice.readLevels} doneText={doneText} confirmText={phrase(lang, "sayYesNo")} onPress={togglePill} engine={refining && providers ? engineName(providers.extract) : undefined} />
          </div>
          {/* Action bar */}
          <div className="flex items-center gap-2 border-t border-line bg-surface px-3 py-3 sm:px-4">
            <div className="mr-auto text-[12px] tabular-nums text-ink-muted">
              {filledCount}/{recipe.fields.length} <span className="hindi">भरे</span>
            </div>
            {hasExtension && (
              <Button variant="ghost" size="sm" onClick={() => sendToExtension()} disabled={filledCount === 0} title="Send to the Chrome side panel to fill any portal">
                <PanelRight size={15} /> <span className="text-[12.5px]">Extension synced</span>
              </Button>
            )}
            <Button onClick={startReadback} disabled={filledCount === 0} aria-label="Read back">
              {reading ? <Square size={13} fill="currentColor" /> : <Volume2 size={16} />}
              <span className="hindi">{reading ? "रोकें" : "सुनाएँ"}</span>
              <Kbd className="hidden xl:inline">R</Kbd>
            </Button>
            <Button variant="primary" onClick={() => void doFill()} disabled={filledCount === 0 || !!filling}>
              <WandSparkles size={16} />
              <span className="hindi">पोर्टल भरें</span>
              <Kbd className="hidden border-white/30 bg-white/15 text-white xl:inline dark:text-[#121110]">F</Kbd>
            </Button>
          </div>
        </aside>
      </div>

      <AadhaarScanner open={scanOpen} onOpenChange={setScanOpen} onIdentity={onIdentity} />
      <FamilyFinder open={familyOpen} onOpenChange={setFamilyOpen} onPick={onPickMember} />

      <Dialog open={overrideOpen} onOpenChange={setOverrideOpen} title="Rejection Guard found problems" description="Filling now will likely get this application rejected. Fix the red items, or record why you are going ahead.">
        <textarea
          value={overrideReason}
          onChange={(e) => setOverrideReason(e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
          placeholder="Reason (e.g. applicant will correct the passbook name at the bank)"
          className="h-24 w-full rounded-[12px] border border-line-strong bg-surface-2 p-3 text-[14px] outline-none focus:border-brand"
        />
        <div className="mt-3 flex justify-end gap-2">
          <Button onClick={() => setOverrideOpen(false)}>Fix first</Button>
          <Button
            variant="danger"
            disabled={overrideReason.trim().length < 5}
            onClick={() => {
              s.addOverride(overrideReason.trim());
              void logEvent("guard_override");
              setOverrideOpen(false);
              setOverrideReason("");
              void doFill(true);
            }}
          >
            Fill anyway (logged)
          </Button>
        </div>
      </Dialog>

      {submitted && (
        <SubmitSheet
          open={!!submitted}
          onOpenChange={(v) => !v && setSubmitted(null)}
          appNumber={submitted.appNumber}
          recipe={recipe}
          fields={s.fields}
          documents={s.documents}
          seconds={submitted.seconds}
          confirmation={s.confirmed ? s.confirmation : null}
          alreadyInVault={!!s.memberId}
          onSaveFamily={saveFamily}
          onNext={() => {
            setSubmitted(null);
            s.reset();
            setQuestion(null);
            iframeRef.current?.contentWindow?.location.reload();
          }}
        />
      )}
    </div>
  );
}
