"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Mic, Square } from "lucide-react";
import { Waveform } from "./Waveform";
import { Kbd } from "../ui";
import { cn } from "@/lib/cn";

export type PillMode = "idle" | "starting" | "listening" | "understanding" | "done" | "confirm" | "error";

const spring = { type: "spring" as const, stiffness: 420, damping: 34 };

export function CopilotPill({
  mode,
  elapsed,
  readLevels,
  doneText,
  confirmText,
  hint,
  engine,
  onPress,
  className,
}: {
  mode: PillMode;
  elapsed: number;
  readLevels: () => Uint8Array | null;
  doneText?: string;
  /** Shown while listening for the applicant's yes/no after the read-back. */
  confirmText?: string;
  hint?: string;
  engine?: string;
  onPress: () => void;
  className?: string;
}) {
  const listening = mode === "listening" || mode === "confirm";
  const width = mode === "idle" || mode === "error" ? 196 : mode === "done" ? 236 : mode === "understanding" ? 260 : 440;
  const mm = Math.floor(elapsed / 60);
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <motion.button
      type="button"
      onClick={onPress}
      layout
      initial={false}
      animate={{ width }}
      transition={spring}
      aria-label={listening ? "Stop listening" : "Start speaking"}
      aria-pressed={listening}
      className={cn(
        "group relative flex h-14 items-center gap-3 overflow-hidden rounded-full border pl-2 pr-5 shadow-float outline-none",
        listening ? "border-voice/40 bg-surface" : "border-line-strong bg-surface hover:border-ink-faint",
        mode === "idle" && "kc-breathe",
        className,
      )}
    >
      {/* Mic orb */}
      <span className={cn("relative grid size-10 shrink-0 place-items-center rounded-full transition-colors", listening ? "bg-voice text-white" : mode === "done" ? "bg-ok text-white" : "bg-ink text-paper")}>
        {listening && <motion.span className="absolute inset-0 rounded-full bg-voice" animate={{ scale: [1, 1.5], opacity: [0.35, 0] }} transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }} />}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={mode === "done" ? "check" : listening ? "stop" : "mic"} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.14 }} className="relative">
            {mode === "done" ? <Check size={18} strokeWidth={2.6} /> : listening ? <Square size={14} fill="currentColor" /> : <Mic size={18} />}
          </motion.span>
        </AnimatePresence>
      </span>

      <AnimatePresence mode="wait" initial={false}>
        {(mode === "idle" || mode === "error") && (
          <motion.span key="idle" className="flex items-center gap-2 whitespace-nowrap" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
            <span className="hindi text-[16px] font-semibold">बोलिए</span>
            <Kbd>Space</Kbd>
          </motion.span>
        )}
        {mode === "starting" && (
          <motion.span key="starting" className="whitespace-nowrap text-[14px] text-ink-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            Mic on…
          </motion.span>
        )}
        {listening && (
          <motion.span key="listen" className="flex min-w-0 flex-1 items-center gap-3 whitespace-nowrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            <Waveform read={readLevels} active />
            <span className="indic hindi text-[15px] font-medium">{mode === "confirm" ? confirmText ?? "हाँ / नहीं बोलिए" : "सुन रहा हूँ"}</span>
            <span className="ml-auto font-mono text-[12px] tabular-nums text-ink-muted">
              {mm}:{ss}
            </span>
          </motion.span>
        )}
        {mode === "understanding" && (
          <motion.span key="und" className="flex items-center gap-3 whitespace-nowrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <span className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <motion.span key={i} className="size-1.5 rounded-full bg-voice" animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
              ))}
            </span>
            <span className="hindi text-[15px] font-medium">समझ रहा हूँ…</span>
            {engine && <span className="text-[11px] text-ink-faint">{engine}</span>}
          </motion.span>
        )}
        {mode === "done" && (
          <motion.span key="done" className="hindi whitespace-nowrap text-[15px] font-medium" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {doneText ?? "हो गया"}
          </motion.span>
        )}
      </AnimatePresence>
      {hint && mode === "idle" && <span className="sr-only">{hint}</span>}
    </motion.button>
  );
}
