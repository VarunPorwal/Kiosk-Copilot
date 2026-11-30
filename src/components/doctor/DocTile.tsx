"use client";
import { motion } from "framer-motion";
import { Camera, Keyboard, QrCode, Sparkles, Trash2, Archive } from "lucide-react";
import { DOCS, DOC_FIELDS, FIELD_LABEL } from "@/core/doctor/documents";
import type { FamilyDoc } from "@/core/doctor/diagnose";
import { cn } from "@/lib/cn";

const SOURCE = {
  qr: { icon: QrCode, label: "QR scan" },
  photo: { icon: Camera, label: "Photo" },
  manual: { icon: Keyboard, label: "Typed" },
  demo: { icon: Sparkles, label: "Demo" },
  vault: { icon: Archive, label: "Family vault" },
} as const;

export function DocTile({ doc, issues, onRemove }: { doc: FamilyDoc; issues: number; onRemove: () => void }) {
  const info = DOCS[doc.kind];
  const S = SOURCE[doc.source];
  const shown = DOC_FIELDS.filter((f) => doc.values[f]);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      className="group relative flex w-[236px] shrink-0 flex-col rounded-[16px] border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(26,23,20,0.04)]"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="hindi text-[15px] font-semibold leading-tight">{info.label.hi}</p>
          <p className="text-[12px] text-ink-muted">{info.label.en}</p>
        </div>
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", issues ? "bg-bad-soft text-bad" : "bg-ok-soft text-ok")}>{issues ? `${issues} issue${issues > 1 ? "s" : ""}` : "Matches"}</span>
      </div>
      <dl className="mt-3 space-y-1.5">
        {shown.map((f) => (
          <div key={f} className="flex items-baseline justify-between gap-2 text-[12.5px]">
            <dt className="hindi shrink-0 text-ink-faint">{FIELD_LABEL[f].hi}</dt>
            <dd className="truncate text-right font-medium" title={doc.values[f]}>
              {doc.values[f]}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto flex items-center justify-between pt-3 text-[11.5px] text-ink-faint">
        <span className="inline-flex items-center gap-1">
          <S.icon size={12} /> {S.label}
        </span>
        <button onClick={onRemove} className="rounded-full p-1 opacity-0 transition-opacity hover:bg-surface-2 hover:text-ink group-hover:opacity-100" aria-label={`Remove ${info.label.en}`}>
          <Trash2 size={13} />
        </button>
      </div>
    </motion.div>
  );
}
