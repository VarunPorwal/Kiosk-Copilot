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
  // Main word always visible; the English hint hides on small screens so the pill stays one line.
  const [main, hint] =
    guard.verdict === "green"
      ? ["सब सही", "Ready"]
      : guard.verdict === "red"
        ? [`${fails} ${fails === 1 ? "problem" : "problems"}`, ""]
        : missing
          ? [`${missing} बाकी`, "to fill"]
          : [`${warns} ${warns === 1 ? "warning" : "warnings"}`, ""];
  const text = hint ? `${main} · ${hint}` : main;
  const Icon = tone === "ok" ? ShieldCheck : tone === "bad" ? CircleAlert : TriangleAlert;
  return (
    <motion.span
      layout
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border font-semibold",
        compact ? "h-7 px-2.5 text-[12px]" : "h-8 px-3 text-[12.5px] sm:h-9 sm:px-3.5 sm:text-[13px]",
        tone === "ok" && "border-ok/40 bg-ok-soft text-ok",
        tone === "bad" && "border-bad/40 bg-bad-soft text-bad",
        tone === "warn" && "border-warn/40 bg-warn-soft text-warn",
      )}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
    >
      <Icon size={compact ? 14 : 16} />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={text} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.18 }} className={tone === "ok" || missing ? "hindi" : ""}>
          {main}
          {hint && <span className="hidden sm:inline"> · {hint}</span>}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

export function GuardList({ guard, recipe, onFix, onFocusField }: { guard: GuardResult; recipe: Recipe; onFix: (issue: GuardIssue) => void; onFocusField: (key: string) => void }) {
  const labelOf = (k?: string) => recipe.fields.find((f) => f.key === k)?.label.hi;
  if (!guard.issues.length && !guard.missing.length) {
    return (
      <div className="flex items-center gap-2.5 rounded-[14px] border border-line bg-surface px-3.5 py-3 text-[13px] shadow-[0_1px_2px_rgba(26,23,20,0.04)]">
        <span className="grid size-7 place-items-center rounded-full bg-ok-soft text-ok">
          <ShieldCheck size={15} />
        </span>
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
            className="relative overflow-hidden rounded-[14px] border border-line bg-surface py-3 pl-4 pr-3.5 shadow-[0_1px_2px_rgba(26,23,20,0.04)]"
          >
            <span className={cn("absolute inset-y-0 left-0 w-[3px]", i.severity === "fail" ? "bg-bad" : "bg-warn")} aria-hidden />
            <div className="flex items-start gap-2.5">
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", i.severity === "fail" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn")}>
                {i.severity === "fail" ? <CircleAlert size={15} /> : <TriangleAlert size={15} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="hindi text-[13.5px] font-medium leading-snug">{i.reason.hi}</p>
                <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">{i.reason.en}</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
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
        <div className="flex flex-wrap items-center gap-1.5 rounded-[14px] border border-dashed border-line-strong px-3 py-2.5 text-[12.5px] text-ink-muted">
          <span className="hindi mr-0.5 font-medium">बाकी</span>
          {guard.missing.map((k) => (
            <button key={k} type="button" onClick={() => onFocusField(k)} className="hindi rounded-full bg-surface-2 px-2.5 py-0.5 transition-colors hover:bg-surface hover:text-ink">
              {labelOf(k)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
