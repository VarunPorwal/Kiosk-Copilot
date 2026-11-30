"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck, TriangleAlert, CircleAlert, WandSparkles } from "lucide-react";
import type { GuardIssue, GuardResult, Recipe } from "@/core/types";
import { cn } from "@/lib/cn";
import { Button } from "../ui";

export function VerdictPill({ guard, compact }: { guard: GuardResult; compact?: boolean }) {
  const fails = guard.issues.filter((i) => i.severity === "fail").length;
  const warns = guard.issues.length - fails;
  const missing = guard.missing.length;
  const tone = guard.verdict === "green" ? "ok" : guard.verdict === "red" ? "bad" : "warn";
  const text =
    guard.verdict === "green"
      ? "सब सही · Ready"
      : guard.verdict === "red"
        ? `${fails} ${fails === 1 ? "problem" : "problems"}`
        : missing
          ? `${missing} बाकी · to fill`
          : `${warns} ${warns === 1 ? "warning" : "warnings"}`;
  const Icon = tone === "ok" ? ShieldCheck : tone === "bad" ? CircleAlert : TriangleAlert;
  return (
    <motion.span
      layout
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold",
        compact ? "h-7 px-2.5 text-[12px]" : "h-9 px-3.5 text-[13px]",
        tone === "ok" && "border-ok/40 bg-ok-soft text-ok",
        tone === "bad" && "border-bad/40 bg-bad-soft text-bad",
        tone === "warn" && "border-warn/40 bg-warn-soft text-warn",
      )}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
    >
      <Icon size={compact ? 14 : 16} />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={text} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.18 }} className={tone === "ok" ? "hindi" : ""}>
          {text}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

export function GuardList({ guard, recipe, onFix, onFocusField }: { guard: GuardResult; recipe: Recipe; onFix: (issue: GuardIssue) => void; onFocusField: (key: string) => void }) {
  const labelOf = (k?: string) => recipe.fields.find((f) => f.key === k)?.label.hi;
  if (!guard.issues.length && !guard.missing.length) {
    return (
      <div className="flex items-center gap-2 rounded-[12px] border border-ok/30 bg-ok-soft px-3 py-2.5 text-[13px]">
        <ShieldCheck size={16} className="text-ok" />
        <span className="hindi">Rejection Guard: कोई समस्या नहीं मिली</span>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <AnimatePresence initial={false}>
        {guard.issues.map((i) => (
          <motion.div
            key={i.ruleId}
            layout
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
            className={cn("rounded-[12px] border px-3 py-2.5", i.severity === "fail" ? "border-bad/30 bg-bad-soft" : "border-warn/30 bg-warn-soft")}
          >
            <div className="flex items-start gap-2">
              {i.severity === "fail" ? <CircleAlert size={16} className="mt-0.5 shrink-0 text-bad" /> : <TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" />}
              <div className="min-w-0 flex-1">
                <p className="hindi text-[13.5px] leading-snug">{i.reason.hi}</p>
                <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">{i.reason.en}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {i.fix && (
                    <Button size="sm" variant="primary" onClick={() => onFix(i)}>
                      <WandSparkles size={14} />
                      <span className="hindi">{i.fix.label.hi}</span>
                    </Button>
                  )}
                  {i.field && (
                    <Button size="sm" variant="ghost" onClick={() => onFocusField(i.field!)}>
                      {labelOf(i.field) ? <span className="hindi">{labelOf(i.field)} देखें</span> : "Show field"}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      {guard.missing.length > 0 && (
        <div className="rounded-[12px] border border-line bg-surface-2 px-3 py-2 text-[12.5px] text-ink-muted">
          <span className="hindi">बाकी: </span>
          {guard.missing.map((k) => (
            <button key={k} type="button" onClick={() => onFocusField(k)} className="hindi mr-1.5 underline decoration-dotted underline-offset-2 hover:text-ink">
              {labelOf(k)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
