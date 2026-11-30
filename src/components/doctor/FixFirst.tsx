"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import { DOCS, FIELD_LABEL } from "@/core/doctor/documents";
import type { FixAction } from "@/core/doctor/diagnose";
import { cn } from "@/lib/cn";

export function FixFirst({ fixes }: { fixes: FixAction[] }) {
  if (!fixes.length) {
    return (
      <div className="flex items-center gap-3 rounded-[20px] border border-ok/30 bg-ok-soft px-5 py-4">
        <ShieldCheck className="text-ok" />
        <div>
          <p className="hindi text-[15px] font-semibold">सभी दस्तावेज़ आपस में मेल खाते हैं</p>
          <p className="text-[13px] text-ink-muted">All documents agree — safe to apply.</p>
        </div>
      </div>
    );
  }
  return (
    <ol className="space-y-2.5">
      <AnimatePresence initial={false}>
        {fixes.map((f) => (
          <motion.li
            key={`${f.docId}-${f.field}-${f.rank}`}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(f.rank * 0.05, 0.4) }}
            className="flex gap-4 rounded-[18px] border border-line bg-surface p-4"
          >
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-full font-display text-[20px]", f.severity === "high" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn")}>{f.rank}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="hindi text-[15px] font-semibold">
                  {DOCS[f.docKind].label.hi} में {FIELD_LABEL[f.field].hi} सुधारें
                </p>
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", f.severity === "high" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn")}>{f.severity === "high" ? "Fix before applying" : "Fix soon"}</span>
              </div>
              <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[14px]">
                <span className="rounded-md bg-surface-2 px-2 py-0.5 text-ink-muted line-through decoration-bad/50">{f.from}</span>
                <ArrowRight size={14} className="text-ink-faint" />
                <span className="rounded-md bg-ok-soft px-2 py-0.5 font-medium">{f.to}</span>
              </p>
              <p className="hindi mt-2 text-[13.5px] leading-relaxed">{f.why.hi}</p>
              <p className="text-[12.5px] text-ink-muted">{f.why.en}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px]">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <MapPin size={13} className="text-brand" /> <span className="hindi">{f.where.hi}</span>
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {f.blocks.map((b) => (
                  <span key={b.en} className="hindi rounded-full border border-line-strong px-2 py-0.5 text-[11.5px] text-ink-muted">
                    Blocks: {b.hi}
                  </span>
                ))}
              </div>
            </div>
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
