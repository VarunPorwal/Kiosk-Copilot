"use client";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { DOCS, FIELD_LABEL } from "@/core/doctor/documents";
import type { Cell, Diagnosis } from "@/core/doctor/diagnose";
import { cn } from "@/lib/cn";

const STYLE: Record<Cell["status"], string> = {
  reference: "bg-brand-soft/60 text-ink",
  ok: "bg-ok-soft text-ink",
  variant: "bg-warn-soft text-ink",
  conflict: "bg-bad-soft text-ink",
  missing: "bg-surface-2 text-ink-faint italic",
  na: "text-ink-faint",
};

const LEGEND: { k: Cell["status"]; en: string }[] = [
  { k: "reference", en: "Source of truth" },
  { k: "ok", en: "Matches" },
  { k: "variant", en: "Same person, written differently" },
  { k: "conflict", en: "Conflict" },
];

export function MismatchMatrix({ d }: { d: Diagnosis }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-surface">
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 w-[150px] border-b border-line bg-surface px-4 py-3 text-left text-[12px] font-medium text-ink-muted">Field</th>
              {d.docs.map((doc) => (
                <th key={doc.id} className="border-b border-line px-3 py-3 text-left">
                  <span className="hindi block text-[13.5px] font-semibold">{DOCS[doc.kind].label.hi}</span>
                  <span className="block text-[11.5px] font-normal text-ink-muted">{DOCS[doc.kind].label.en}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.fields.map((f, r) => (
              <tr key={f}>
                <th className="sticky left-0 z-10 border-b border-line bg-surface px-4 py-2.5 text-left align-top font-normal">
                  <span className="hindi block text-[13px] font-medium">{FIELD_LABEL[f].hi}</span>
                  <span className="block text-[11.5px] text-ink-muted">{FIELD_LABEL[f].en}</span>
                </th>
                {d.docs.map((doc, c) => {
                  const cell = d.cells[doc.id]?.[f] ?? { status: "na" as const };
                  return (
                    <td key={doc.id} className="border-b border-line p-1.5 align-top">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: Math.min(0.02 * (r * d.docs.length + c), 0.5) }}
                        title={cell.note?.en}
                        className={cn("min-h-[44px] rounded-[10px] px-2.5 py-2", STYLE[cell.status])}
                      >
                        {cell.status === "na" ? (
                          <span>—</span>
                        ) : cell.status === "missing" ? (
                          <span>not printed</span>
                        ) : (
                          <>
                            <span className="flex items-center gap-1 font-medium">
                              {cell.status === "reference" && <Star size={11} className="shrink-0 fill-brand text-brand" />}
                              <span className="truncate">{cell.value}</span>
                            </span>
                            {cell.note && <span className="hindi mt-0.5 block text-[11px] leading-snug text-ink-muted">{cell.note.hi}</span>}
                          </>
                        )}
                      </motion.div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-3 border-t border-line px-4 py-2.5 text-[11.5px] text-ink-muted">
        {LEGEND.map((l) => (
          <span key={l.k} className="inline-flex items-center gap-1.5">
            <span className={cn("size-3 rounded", STYLE[l.k])} /> {l.en}
          </span>
        ))}
      </div>
    </div>
  );
}
