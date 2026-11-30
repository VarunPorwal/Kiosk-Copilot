"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Languages, Sparkles } from "lucide-react";
import { LANGUAGES, getLanguage, type LangCode } from "@/core/i18n/languages";
import { scriptClass } from "@/lib/i18n";
import { cn } from "@/lib/cn";

/**
 * Compact language picker: the applicant's language, plus an auto-detect switch.
 * Shows native names ("தமிழ்") so an operator can hand it to the applicant.
 */
export function LanguagePicker({
  lang,
  autoDetect,
  detected,
  onLang,
  onAutoDetect,
  compact,
}: {
  lang: LangCode;
  autoDetect: boolean;
  detected?: LangCode | null;
  onLang: (l: LangCode) => void;
  onAutoDetect?: (v: boolean) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const shown = autoDetect && detected ? detected : lang;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Applicant language: ${getLanguage(shown).english}`}
        className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface pl-2.5 pr-2 text-[13px] font-medium transition-colors hover:bg-surface-2", compact && "h-8 px-2")}
      >
        <Languages size={15} className="text-brand" />
        <span className={scriptClass(shown)}>{getLanguage(shown).native}</span>
        {autoDetect && <span className="hidden rounded-full bg-brand-soft px-1.5 text-[10px] font-semibold uppercase tracking-wide text-brand sm:inline">Auto</span>}
        <ChevronDown size={14} className={cn("text-ink-faint transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 500, damping: 36 }}
            className="absolute left-0 top-11 z-50 w-[260px] rounded-[16px] border border-line bg-surface p-1.5 shadow-float"
          >
            {onAutoDetect && (
              <button
                type="button"
                onClick={() => onAutoDetect(!autoDetect)}
                className="mb-1 flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[13px] hover:bg-surface-2"
              >
                <Sparkles size={15} className="text-brand" />
                <span className="flex-1">
                  <span className="block font-medium">Auto-detect from speech</span>
                  <span className="block text-[11.5px] text-ink-muted">Switches to the language the applicant speaks</span>
                </span>
                <span className={cn("relative h-5 w-9 rounded-full transition-colors", autoDetect ? "bg-brand" : "bg-line-strong")}>
                  <motion.span layout className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow-sm", autoDetect ? "right-0.5" : "left-0.5")} />
                </span>
              </button>
            )}
            <div role="listbox" aria-label="Language" className="grid max-h-[320px] grid-cols-2 gap-0.5 overflow-y-auto scrollbar-thin">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  role="option"
                  aria-selected={l.code === lang}
                  type="button"
                  onClick={() => {
                    onLang(l.code);
                    setOpen(false);
                  }}
                  className={cn("flex items-center gap-1.5 rounded-[10px] px-2.5 py-2 text-left hover:bg-surface-2", l.code === lang && "bg-brand-soft/60")}
                >
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-[14px] font-medium", scriptClass(l.code))}>{l.native}</span>
                    <span className="block text-[11px] text-ink-muted">{l.english}</span>
                  </span>
                  {l.code === lang && <Check size={14} className="shrink-0 text-brand" />}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Small chip shown after an utterance: "தமிழ் detected". */
export function DetectedChip({ lang }: { lang: LangCode }) {
  return (
    <motion.span
      key={lang}
      initial={{ scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11.5px] font-medium text-brand"
    >
      <span className={scriptClass(lang)}>{getLanguage(lang).native}</span> detected
    </motion.span>
  );
}
