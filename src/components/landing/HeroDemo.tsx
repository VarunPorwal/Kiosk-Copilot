"use client";
/** The landing hero's live demo: the real pill, the real extractor, your own voice. */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { extractFields } from "@/core/extractor/hinglish";
import { useVoice, voiceSupport } from "@/lib/voice/useVoice";
import { CopilotPill, type PillMode } from "../counter/CopilotPill";
import { cn } from "@/lib/cn";

const FIELDS = [
  { key: "name", hi: "नाम", en: "Name" },
  { key: "mobile", hi: "मोबाइल", en: "Mobile" },
  { key: "annualIncome", hi: "सालाना आय", en: "Annual income" },
  { key: "bankName", hi: "बैंक", en: "Bank" },
];
const ALLOWED = new Set(FIELDS.map((f) => f.key));
const SCRIPT = "मेरा नाम सुनीता मालवीय है, मोबाइल 79873 21045, बैंक ग्रामीण बैंक, साल की आमदनी चालीस हज़ार";

export function HeroDemo() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [caption, setCaption] = useState("");
  const [mode, setMode] = useState<PillMode>("idle");
  const [hasVoice, setHasVoice] = useState(true);
  const autoplayed = useRef(false);

  const apply = (text: string) => {
    const ex = extractFields(text, { allowed: ALLOWED });
    setValues(Object.fromEntries(Object.entries(ex.fields).map(([k, v]) => [k, v.value])));
    setCaption(text);
  };
  const voice = useVoice({ onPartial: apply, onFinal: (r) => { apply(r.transcript); setMode("done"); } });

  useEffect(() => setHasVoice(voiceSupport().recognition), []);
  useEffect(() => {
    if (voice.state === "listening") setMode("listening");
    else if (voice.state === "understanding") setMode("understanding");
  }, [voice.state]);
  useEffect(() => {
    if (mode !== "done") return;
    const t = setTimeout(() => setMode("idle"), 1600);
    return () => clearTimeout(t);
  }, [mode]);

  async function playScript() {
    setValues({});
    setMode("listening");
    const words = SCRIPT.split(" ");
    for (let i = 1; i <= words.length; i++) {
      apply(words.slice(0, i).join(" "));
      await new Promise((r) => setTimeout(r, 110));
    }
    setMode("done");
  }

  useEffect(() => {
    if (autoplayed.current) return;
    autoplayed.current = true;
    const t = setTimeout(() => void playScript(), 900);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div className="rounded-[24px] border border-line bg-surface p-5 shadow-float">
        <div className="mb-3 flex items-center justify-between">
          <span className="hindi text-[13px] font-semibold">वृद्धावस्था पेंशन · आवेदन</span>
          <span className="text-[11px] text-ink-faint">live · runs in your browser</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {FIELDS.map((f) => (
            <div key={f.key} className={cn("rounded-[12px] border px-3 py-2 transition-colors duration-300", values[f.key] ? "border-ok/40 bg-ok-soft/50" : "border-line")}>
              <p className="text-[11px] text-ink-muted">
                <span className="hindi">{f.hi}</span> · {f.en}
              </p>
              <AnimatePresence mode="wait">
                <motion.p key={values[f.key] ?? "empty"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="truncate text-[15px] font-medium">
                  {values[f.key] ? (f.key === "annualIncome" ? `₹ ${Number(values[f.key]).toLocaleString("en-IN")}` : values[f.key]) : <span className="text-ink-faint">—</span>}
                </motion.p>
              </AnimatePresence>
            </div>
          ))}
        </div>
        <div className="mt-3 min-h-[48px] rounded-[12px] bg-surface-2 px-3 py-2">
          <p className="hindi line-clamp-2 text-[13.5px] text-ink-muted">{caption || "बटन दबाकर हिंदी में बोलिए — “मेरा नाम… मोबाइल… आमदनी…”"}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-col items-center gap-2">
        <CopilotPill mode={mode} elapsed={voice.elapsed} readLevels={voice.readLevels} onPress={() => (hasVoice ? (voice.state === "listening" ? void voice.stop() : void voice.start()) : void playScript())} doneText={`${Object.keys(values).length} जानकारी भरी`} />
        <button onClick={() => void playScript()} className="text-[12px] text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink">
          Replay the sample
        </button>
      </div>
    </div>
  );
}
