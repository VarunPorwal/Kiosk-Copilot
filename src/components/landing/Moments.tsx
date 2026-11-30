"use client";
/** Auto-playing product moments for the landing page; each plays only while visible. */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { CircleAlert, ShieldCheck, Volume2, WandSparkles } from "lucide-react";
import { cn } from "@/lib/cn";

function useLoop(steps: number, ms: number) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20% 0px" });
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const t = setInterval(() => setI((x) => (x + 1) % steps), ms);
    return () => clearInterval(t);
  }, [inView, steps, ms]);
  return { ref, i };
}

function Tag({ children, tone = "ink", className }: { children: React.ReactNode; tone?: "ink" | "voice" | "ok"; className?: string }) {
  return (
    <span
      className={cn(
        "tc inline-flex items-center gap-1.5 rounded-md px-2 py-1",
        tone === "ink" && "bg-paper/10 text-paper/75 ring-1 ring-paper/15",
        tone === "voice" && "bg-lav text-ink",
        tone === "ok" && "bg-ok text-white",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function MessyToClean() {
  const { ref, i } = useLoop(4, 1700);
  const raw = "हाँ तो… मतलब मेरा नाम रमेश, नहीं नहीं, रमेश कुमार वर्मा है, खाता 3012 4578 901, आमदनी अट्ठाईस हज़ार";
  return (
    <div ref={ref} className="kc-grain overflow-hidden rounded-[26px] bg-ink text-paper shadow-[0_40px_80px_-40px_rgba(21,18,15,0.6)]">
      <div className="flex items-center justify-between border-b border-paper/10 px-6 py-3">
        <span className="tc flex items-center gap-2 text-paper/55">
          <span className="kc-blink size-2 rounded-full bg-[#e5484d]" /> Raw speech · 00:12
        </span>
        <span className="tc text-paper/35">हिन्दी + English</span>
      </div>
      <div className="px-6 pb-6 pt-5">
        <p className="hindi text-[20px] leading-[1.6] text-paper/85 sm:text-[22px]">
          {raw.split(" ").map((w, k) => {
            const filler = ["हाँ", "तो…", "मतलब"].includes(w);
            const corrected = k === 4 || k === 5;
            return (
              <span key={k} className={cn("transition-all duration-500", i >= 1 && filler && "text-paper/30 line-through decoration-paper/50", i >= 1 && corrected && "text-voice line-through decoration-voice")}>
                {w}{" "}
              </span>
            );
          })}
        </p>
        <div className="mt-4 flex min-h-7 flex-wrap gap-1.5">
          <AnimatePresence>
            {i >= 1 && (
              <motion.span key="f" initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>
                <Tag>
                  ✕ Filler removed · <span className="hindi normal-case">फालतू शब्द</span>
                </Tag>
              </motion.span>
            )}
            {i >= 1 && (
              <motion.span key="c" initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.15 }}>
                <Tag tone="voice">
                  ↺ Correction caught · <span className="hindi normal-case">सुधार पकड़ा</span>
                </Tag>
              </motion.span>
            )}
            {i >= 2 && (
              <motion.span key="n" initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.3 }}>
                <Tag>№ Number understood</Tag>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-px bg-paper/10">
        {[
          ["नाम", "Name", "Ramesh Kumar Verma"],
          ["खाता", "Account", "30124578901"],
          ["आय", "Income", "₹ 28,000"],
        ].map(([k, en, v], n) => (
          <motion.div key={k} animate={{ opacity: i >= 2 ? 1 : 0.25 }} transition={{ delay: n * 0.12 }} className="bg-surface px-4 py-3.5 text-ink">
            <p className="text-[11px] text-ink-muted">
              <span className="hindi">{k}</span> · {en}
            </p>
            <motion.p animate={{ y: i >= 2 ? 0 : 6 }} transition={{ delay: n * 0.12 }} className="truncate text-[14.5px] font-semibold tracking-tight">
              {v}
            </motion.p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function GuardMoment() {
  const { ref, i } = useLoop(3, 1900);
  const fixed = i === 2;
  return (
    <div ref={ref} className="relative rounded-[26px] border-[1.5px] border-ink bg-surface p-6 shadow-float sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-3">
        <span className="tc text-ink-faint">Rejection Guard · pre-submit check</span>
        <motion.span layout className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold", fixed ? "bg-ok text-white" : "bg-bad text-white")}>
          {fixed ? <ShieldCheck size={15} /> : <CircleAlert size={15} />}
          {fixed ? <span className="hindi">सब सही · Ready</span> : "1 problem"}
        </motion.span>
      </div>
      <div className="grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-2">
        <div className="rounded-[14px] bg-surface-2 px-4 py-3">
          <p className="tc text-ink-faint">Aadhaar</p>
          <p className="mt-1 text-[16px] font-semibold tracking-tight">Kamlabai Verma</p>
        </div>
        <div className={cn("rounded-[14px] border-2 px-4 py-3 transition-colors duration-500", fixed ? "border-ok bg-ok-soft/60" : "border-dashed border-bad bg-bad-soft/50")}>
          <p className="tc text-ink-faint">Passbook name on form</p>
          <AnimatePresence mode="wait">
            <motion.p key={fixed ? "a" : "b"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-1 text-[16px] font-semibold tracking-tight">
              {fixed ? (
                "Kamlabai Verma"
              ) : (
                <>
                  Kamla<span className="rounded bg-bad/15 px-0.5 text-bad">␣B</span>ai Verma
                </>
              )}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
      <AnimatePresence>
        {!fixed && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-ink px-4 py-3 text-paper">
              <p className="hindi text-[13.5px] text-paper/85">पासबुक का नाम आधार से अलग है — भुगतान अटक सकता है</p>
              <motion.span animate={i === 1 ? { scale: [1, 0.94, 1] } : {}} className="inline-flex items-center gap-1.5 rounded-[8px] border-[1.5px] border-paper bg-lav px-3 py-1.5 text-[12px] font-semibold text-ink">
                <WandSparkles size={13} /> <span className="hindi">आधार वाली स्पेलिंग लगाएँ</span>
              </motion.span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ReadbackMoment() {
  const lines = ["आवेदक का नाम: कमलाबाई वर्मा", "जन्म तिथि: चौदह मार्च उन्नीस सौ बासठ", "सालाना आय: अट्ठाईस हज़ार रुपये", "क्या सब सही है? हाँ या नहीं बोलिए।"];
  const { ref, i } = useLoop(lines.length + 1, 1500);
  return (
    <div ref={ref} className="rounded-[26px] border-[1.5px] border-ink bg-surface p-6 shadow-float sm:p-7">
      <div className="mb-4 flex items-center justify-between">
        <span className="tc flex items-center gap-2 text-ink-muted">
          <Volume2 size={14} className="text-voice" /> Read-back · हिन्दी
        </span>
        <span className="flex h-4 items-end gap-[3px]" aria-hidden>
          {[0.5, 1, 0.7, 0.9, 0.4].map((h, k) => (
            <motion.span key={k} className="w-[3px] rounded-full bg-voice" animate={{ height: [`${h * 40}%`, `${h * 100}%`, `${h * 40}%`] }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.12 }} />
          ))}
        </span>
      </div>
      <div className="space-y-1">
        {lines.map((l, k) => (
          <motion.p key={k} animate={{ opacity: k === i ? 1 : k < i ? 0.45 : 0.25 }} className={cn("hindi flex gap-3 rounded-[10px] px-2.5 py-1.5 text-[16px] sm:text-[17px]", k === i && "bg-voice-soft")}>
            <span className="tc mt-1.5 shrink-0 text-ink-faint">00:{String(4 + k * 3).padStart(2, "0")}</span>
            {l}
          </motion.p>
        ))}
      </div>
      <div className="mt-4 min-h-8">
        <AnimatePresence>
          {i === lines.length && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="hindi inline-flex rounded-full bg-ok px-3.5 py-1.5 text-[13.5px] font-semibold text-white">
              “हाँ, सही है” ✓ confirmed by voice
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function SpeedBars() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20% 0px" });
  return (
    <div ref={ref} className="space-y-6">
      {[
        { label: "Typing it in", hi: "टाइपिंग", min: 8, cls: "bg-ink/15", text: "text-ink-muted" },
        { label: "Speaking with Kiosk Copilot", hi: "बोलकर", min: 2, cls: "bg-voice", text: "text-voice" },
      ].map((b) => (
        <div key={b.label}>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <span className="text-[14px]">
              <span className="hindi font-semibold">{b.hi}</span> <span className="text-ink-muted">· {b.label}</span>
            </span>
            <span className={cn("font-grot text-[28px] tabular-nums", b.text)}>~{b.min} min</span>
          </div>
          <div className="h-10 overflow-hidden rounded-[10px] bg-surface-2">
            <motion.div className={cn("h-full rounded-[10px]", b.cls)} initial={{ width: 0 }} animate={{ width: inView ? `${(b.min / 8) * 100}%` : 0 }} transition={{ duration: 1.3, ease: [0.2, 0.8, 0.2, 1] }} />
          </div>
        </div>
      ))}
      <p className="tc text-ink-faint">Illustrative target per form · to be measured in operator pilots</p>
    </div>
  );
}
