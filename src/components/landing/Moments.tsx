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

export function MessyToClean() {
  const { ref, i } = useLoop(4, 1600);
  const raw = "हाँ तो… मतलब मेरा नाम रमेश, नहीं नहीं, रमेश कुमार वर्मा है, खाता 3012 4578 901, आमदनी अट्ठाईस हज़ार";
  return (
    <div ref={ref} className="rounded-[24px] border border-line bg-surface p-6 shadow-float">
      <p className="hindi text-[17px] leading-relaxed text-ink-muted">
        {raw.split(" ").map((w, k) => {
          const filler = ["हाँ", "तो…", "मतलब"].includes(w);
          const corrected = k === 4 || k === 5;
          return (
            <span key={k} className={cn("transition-all duration-500", i >= 1 && filler && "text-ink-faint line-through", i >= 1 && corrected && "text-voice line-through")}>
              {w}{" "}
            </span>
          );
        })}
      </p>
      <div className="mt-4 flex min-h-7 flex-wrap gap-1.5">
        <AnimatePresence>
          {i >= 1 && (
            <motion.span key="f" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} className="hindi rounded-full bg-surface-2 px-2.5 py-1 text-[12px] text-ink-muted">
              फालतू शब्द हटाए
            </motion.span>
          )}
          {i >= 1 && (
            <motion.span key="c" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.15 }} className="hindi rounded-full bg-voice-soft px-2.5 py-1 text-[12px] font-medium text-voice">
              सुधार पकड़ा
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          ["नाम", "Ramesh Kumar Verma"],
          ["खाता", "30124578901"],
          ["आय", "₹ 28,000"],
        ].map(([k, v], n) => (
          <motion.div key={k} animate={{ opacity: i >= 2 ? 1 : 0.3, y: i >= 2 ? 0 : 6 }} transition={{ delay: n * 0.12 }} className="rounded-[12px] border border-line px-3 py-2">
            <p className="hindi text-[11px] text-ink-muted">{k}</p>
            <p className="truncate text-[14px] font-medium">{v}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function GuardMoment() {
  const { ref, i } = useLoop(3, 1800);
  const fixed = i === 2;
  return (
    <div ref={ref} className="rounded-[24px] border border-line bg-surface p-6 shadow-float">
      <motion.div layout className={cn("inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold", fixed ? "border-ok/40 bg-ok-soft text-ok" : "border-bad/40 bg-bad-soft text-bad")}>
        {fixed ? <ShieldCheck size={16} /> : <CircleAlert size={16} />}
        {fixed ? <span className="hindi">सब सही · Ready</span> : "1 problem"}
      </motion.div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-[13px]">
        <div className="rounded-[12px] border border-line px-3 py-2">
          <p className="text-[11px] text-ink-muted">Aadhaar</p>
          <p className="font-medium">Kamlabai Verma</p>
        </div>
        <div className={cn("rounded-[12px] border px-3 py-2 transition-colors duration-500", fixed ? "border-ok/40" : "border-bad/50")}>
          <p className="text-[11px] text-ink-muted">Passbook name on form</p>
          <AnimatePresence mode="wait">
            <motion.p key={fixed ? "a" : "b"} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-medium">
              {fixed ? "Kamlabai Verma" : "Kamla Bai Verma"}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
      <AnimatePresence>
        {!fixed && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-3 overflow-hidden rounded-[12px] bg-bad-soft px-3 py-2.5">
            <p className="hindi text-[13px]">पासबुक का नाम आधार से अलग लिखा है — भुगतान अटक सकता है</p>
            <motion.span animate={i === 1 ? { scale: [1, 0.94, 1] } : {}} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[12px] font-medium text-white dark:text-[#121110]">
              <WandSparkles size={13} /> <span className="hindi">आधार वाली स्पेलिंग लगाएँ</span>
            </motion.span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ReadbackMoment() {
  const lines = ["आवेदक का नाम: कमलाबाई वर्मा", "जन्म तिथि: चौदह मार्च उन्नीस सौ बासठ", "सालाना आय: अट्ठाईस हज़ार रुपये", "क्या सब सही है? हाँ या नहीं बोलिए।"];
  const { ref, i } = useLoop(lines.length + 1, 1400);
  return (
    <div ref={ref} className="rounded-[24px] border border-line bg-surface p-6 shadow-float">
      <div className="mb-3 flex items-center gap-2 text-[12px] text-ink-muted">
        <Volume2 size={15} className="text-brand" /> Read-back in Hindi
      </div>
      <div className="space-y-1.5">
        {lines.map((l, k) => (
          <motion.p key={k} animate={{ opacity: k === i ? 1 : 0.35, x: k === i ? 4 : 0 }} className={cn("hindi rounded-lg px-2 py-1 text-[15px]", k === i && "bg-brand-soft")}>
            {l}
          </motion.p>
        ))}
      </div>
      <AnimatePresence>
        {i === lines.length && (
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="hindi mt-3 inline-flex rounded-full bg-ok-soft px-3 py-1 text-[13px] font-medium text-ok">
            “हाँ, सही है” ✓
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SpeedBars() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20% 0px" });
  return (
    <div ref={ref} className="space-y-4">
      {[
        { label: "Typing", hi: "टाइपिंग", min: 8, cls: "bg-line-strong" },
        { label: "Speaking with Kiosk Copilot", hi: "बोलकर", min: 2, cls: "bg-voice" },
      ].map((b) => (
        <div key={b.label}>
          <div className="mb-1.5 flex justify-between text-[13px]">
            <span>
              <span className="hindi font-medium">{b.hi}</span> <span className="text-ink-muted">· {b.label}</span>
            </span>
            <span className="tabular-nums text-ink-muted">~{b.min} min / form</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-surface-2">
            <motion.div className={cn("h-full rounded-full", b.cls)} initial={{ width: 0 }} animate={{ width: inView ? `${(b.min / 8) * 100}%` : 0 }} transition={{ duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }} />
          </div>
        </div>
      ))}
      <p className="text-[12px] text-ink-faint">Target figures, to be measured in operator pilots.</p>
    </div>
  );
}
