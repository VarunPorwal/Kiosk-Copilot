"use client";
import { memo, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Mic, Pencil } from "lucide-react";
import type { FieldDef, FieldValue } from "@/core/types";
import { ConfidenceRing, SourceChip, SOURCE_META } from "../ui";
import { cn } from "@/lib/cn";
import { formatForPortal } from "@/core/fill/domFill";

/** Reveals new text character by character over ~250 ms. */
function TypeIn({ text, stamp }: { text: string; stamp: number }) {
  const [shown, setShown] = useState(text);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      setShown(text);
      return;
    }
    if (!stamp) return setShown(text);
    let i = 0;
    const step = Math.max(1, Math.ceil(text.length / 14));
    const id = setInterval(() => {
      i += step;
      setShown(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, 18);
    return () => clearInterval(id);
  }, [text, stamp]);
  return <>{shown}</>;
}

function display(def: FieldDef, v: string) {
  if (def.options) return def.options.find((o) => o.value === v)?.label ?? v;
  if (def.key === "annualIncome" && /^\d+$/.test(v)) return `₹ ${Number(v).toLocaleString("en-IN")}`;
  if (def.type === "date") return formatForPortal(def, v);
  return v;
}

export const FieldCard = memo(function FieldCard({
  def,
  fv,
  changedAt,
  reading,
  awaiting,
  issue,
  onEdit,
  onAccept,
}: {
  def: FieldDef;
  fv?: FieldValue;
  changedAt?: number;
  reading: boolean;
  awaiting?: boolean;
  issue?: "fail" | "warn";
  onEdit: (key: string, value: string) => void;
  onAccept: (key: string, value: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const fresh = !!changedAt && Date.now() - changedAt < 1500;

  const commit = () => {
    setEditing(false);
    if (draft.trim() !== (fv?.value ?? "")) onEdit(def.key, draft.trim());
  };

  return (
    <motion.div
      layout="position"
      data-field={def.key}
      className={cn(
        "group relative rounded-[14px] border px-3.5 py-2.5 transition-[border-color,box-shadow,background-color] duration-300",
        fv ? "bg-surface shadow-[0_1px_2px_rgba(26,23,20,0.04)]" : "border-dashed bg-transparent",
        awaiting ? "border-solid border-voice bg-surface shadow-[0_0_0_4px_var(--voice-soft)]" : reading ? "border-solid border-brand shadow-[0_0_0_4px_var(--brand-soft)]" : issue === "fail" ? "border-bad/50" : issue === "warn" ? "border-warn/50" : fv ? "border-line" : "border-line-strong",
        fresh && "bg-[color-mix(in_srgb,var(--voice)_6%,var(--surface))]",
      )}
      animate={reading ? { y: -2 } : { y: 0 }}
    >
      <div className="flex items-center gap-2">
        <span className="hindi truncate text-[12px] text-ink-muted">{def.label.hi}</span>
        <span className="truncate text-[11px] text-ink-faint">{def.label.en}</span>
        {awaiting && (
          <motion.span
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            role="img"
            aria-label="Listening for this field"
            title="Listening for this field"
            className="relative grid size-5 shrink-0 place-items-center rounded-full bg-voice text-white"
          >
            <motion.span className="absolute inset-0 rounded-full bg-voice" animate={{ scale: [1, 1.8], opacity: [0.45, 0] }} transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }} />
            <Mic size={11} strokeWidth={2.6} className="relative" />
          </motion.span>
        )}
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {fv && <SourceChip source={fv.source} />}
          {fv && <ConfidenceRing value={fv.confidence} />}
        </span>
      </div>
      {editing ? (
        def.options ? (
          <select autoFocus className="mt-1 h-8 w-full rounded-lg border border-line-strong bg-surface-2 px-2 text-[15px]" value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit}>
            <option value="">—</option>
            {def.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            autoFocus
            className="mt-1 h-8 w-full rounded-lg border border-line-strong bg-surface-2 px-2 text-[15px] outline-none focus:border-brand"
            value={draft}
            placeholder={def.type === "date" ? "YYYY-MM-DD" : ""}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") setEditing(false);
              e.stopPropagation();
            }}
          />
        )
      ) : (
        <button
          type="button"
          className="mt-0.5 flex w-full items-center gap-2 text-left"
          onClick={() => {
            setDraft(fv?.value ?? "");
            setEditing(true);
          }}
        >
          {fv ? (
            <span className="truncate text-[16.5px] font-medium tracking-[-0.01em]">
              <TypeIn text={display(def, fv.value)} stamp={changedAt ?? 0} />
            </span>
          ) : (
            <span className="text-[13px] text-ink-faint">{awaiting ? "…" : "—"}</span>
          )}
          <Pencil size={13} className="ml-auto shrink-0 text-ink-faint opacity-0 transition-opacity group-hover:opacity-100" />
        </button>
      )}
      {fv?.conflicts?.length ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12px]">
          {fv.conflicts.slice(-1).map((c) => (
            <button key={c.value} type="button" onClick={() => onAccept(def.key, c.value)} className="rounded-full border border-dashed border-line-strong px-2 py-0.5 text-ink-muted hover:border-ink-faint hover:text-ink">
              {SOURCE_META[c.source].label}: “{c.value}” — use this
            </button>
          ))}
        </div>
      ) : null}
    </motion.div>
  );
});
