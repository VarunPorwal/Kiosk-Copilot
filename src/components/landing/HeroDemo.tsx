"use client";
/** The landing hero's live demo: the real pill, the real extractor, your own voice — in Hindi, Tamil or Bengali. */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getLanguage, type LangCode } from "@/core/i18n/languages";
import { extractIn, scriptClass, toLangCode, detectScriptLanguage } from "@/lib/i18n";
import { getProviders, refine } from "@/lib/api";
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

const DEMO_LANGS: LangCode[] = ["hi-IN", "ta-IN", "bn-IN"];
const SCRIPTS: Record<string, { sample: string; hint: string }> = {
  "hi-IN": { sample: "मेरा नाम सुनीता मालवीय है, मोबाइल 79873 21045, बैंक ग्रामीण बैंक, साल की आमदनी चालीस हज़ार", hint: "बटन दबाकर हिंदी में बोलिए — “मेरा नाम… मोबाइल… आमदनी…”" },
  "ta-IN": { sample: "என் பெயர் முருகன் செல்வம், மொபைல் 98400 12345, வங்கி எஸ்பிஐ, வருட வருமானம் அறுபதாயிரம்", hint: "பொத்தானை அழுத்தி தமிழில் பேசுங்கள் — “என் பெயர்… மொபைல்… வருமானம்…”" },
  "bn-IN": { sample: "আমার নাম রিনা দাস, মোবাইল 98300 12345, ব্যাংক এসবিআই, বছরে আয় পঞ্চাশ হাজার", hint: "বোতাম চেপে বাংলায় বলুন — “আমার নাম… মোবাইল… আয়…”" },
};

export function HeroDemo() {
  const [lang, setLang] = useState<LangCode>("hi-IN");
  const [values, setValues] = useState<Record<string, string>>({});
  const [caption, setCaption] = useState("");
  const [mode, setMode] = useState<PillMode>("idle");
  const [hasVoice, setHasVoice] = useState(true);
  const [engine, setEngine] = useState<string | null>(null);
  const autoplayed = useRef(false);
  const run = useRef(0);

  const apply = (text: string, l: LangCode) => {
    const ex = extractIn(text, { allowed: ALLOWED, lang: l });
    setValues((prev) => ({ ...prev, ...Object.fromEntries(Object.entries(ex.fields).map(([k, v]) => [k, v.value])) }));
    setCaption(text);
  };

  /** With a server engine, upgrade the instant result (this is what makes Tamil/Bengali exact). */
  async function refineFinal(text: string, l: LangCode, id: number) {
    const p = await getProviders();
    if (p.extract === "rules") return;
    setEngine(p.extract);
    const res = await refine(text, "old-age-pension", [], {}, l);
    if (!res || run.current !== id) return;
    const picked = Object.fromEntries(Object.entries(res.fields).filter(([k]) => ALLOWED.has(k)).map(([k, v]) => [k, v.value]));
    setValues((prev) => ({ ...prev, ...picked }));
  }

  const voice = useVoice({
    lang: getLanguage(lang).browserSpeech,
    sttLanguage: lang,
    onPartial: (t) => apply(t, lang),
    onFinal: (r) => {
      const l = toLangCode(r.language) ?? detectScriptLanguage(r.transcript) ?? lang;
      apply(r.transcript, l);
      setMode("done");
      void refineFinal(r.transcript, l, ++run.current);
    },
  });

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

  async function playScript(l: LangCode = lang) {
    const id = ++run.current;
    setValues({});
    setMode("listening");
    const text = SCRIPTS[l].sample;
    const words = text.split(" ");
    for (let i = 1; i <= words.length; i++) {
      if (run.current !== id) return;
      apply(words.slice(0, i).join(" "), l);
      await new Promise((r) => setTimeout(r, 110));
    }
    setMode("done");
    void refineFinal(text, l, id);
  }

  useEffect(() => {
    if (autoplayed.current) return;
    autoplayed.current = true;
    const t = setTimeout(() => void playScript("hi-IN"), 900);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filled = Object.keys(values).length;
  return (
    <div className="relative mx-auto w-full max-w-[620px]">
      {/* Floating annotation tags around the live card */}
      <AnimatePresence>
        {filled > 0 && (
          <motion.span
            key="tag-lang"
            initial={{ opacity: 0, y: 6, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: -4 }}
            exit={{ opacity: 0 }}
            className="tc absolute -left-3 -top-4 z-10 hidden rounded-md bg-ink px-2 py-1 text-paper shadow-float sm:block lg:-left-16"
          >
            ↳ Language detected · <span className={cn("normal-case", scriptClass(lang))}>{getLanguage(lang).native}</span>
          </motion.span>
        )}
        {filled >= 3 && (
          <motion.span
            key="tag-fill"
            initial={{ opacity: 0, y: 6, rotate: -3 }}
            animate={{ opacity: 1, y: 0, rotate: -3 }}
            exit={{ opacity: 0 }}
            className="tc absolute -right-2 -bottom-3 z-10 hidden rounded-md border-[1.5px] border-ink bg-lav px-2 py-1 text-ink shadow-float sm:block lg:-right-10"
          >
            {filled} fields filled while speaking
          </motion.span>
        )}
      </AnimatePresence>

      <div className="overflow-hidden rounded-[22px] border-[1.5px] border-ink bg-surface shadow-[0_40px_80px_-40px_rgba(21,18,15,0.45),0_2px_8px_rgba(21,18,15,0.06)]">
        {/* Window bar: recording state + timecode */}
        <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2/60 px-4 py-2.5">
          <span className="tc flex items-center gap-2 text-ink-muted">
            <span className={cn("size-2 rounded-full", mode === "listening" ? "kc-blink bg-[#e5484d]" : "bg-ink-faint")} />
            {mode === "listening" ? "REC" : "LIVE"} · 00:{String(Math.min(59, voice.elapsed)).padStart(2, "0")}
          </span>
          <div className="flex rounded-full border border-line bg-surface p-0.5" role="tablist" aria-label="Demo language">
            {DEMO_LANGS.map((l) => (
              <button
                key={l}
                role="tab"
                aria-selected={l === lang}
                onClick={() => {
                  setLang(l);
                  void playScript(l);
                }}
                className={cn("relative rounded-full px-2.5 py-1 text-[12px] font-medium", scriptClass(l), l === lang ? "text-paper" : "text-ink-muted hover:text-ink")}
              >
                {l === lang && <motion.span layoutId="hero-lang" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className="relative">{getLanguage(l).native}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <span className="hindi text-[17px] font-semibold tracking-tight">वृद्धावस्था पेंशन · आवेदन</span>
            <span className="tc hidden text-ink-faint sm:inline">Form 04 / Pension</span>
          </div>
          <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {FIELDS.map((f, n) => (
              <div key={f.key} className={cn("relative border-b py-2.5 transition-colors duration-300", values[f.key] ? "border-ok" : "border-line")}>
                <p className="flex items-center gap-1.5 text-[11.5px] text-ink-muted">
                  <span className="tc text-ink-faint">{String(n + 1).padStart(2, "0")}</span>
                  <span className="hindi">{f.hi}</span> · {f.en}
                  {values[f.key] && <span className="ml-auto size-1.5 rounded-full bg-ok" />}
                </p>
                <AnimatePresence mode="wait">
                  <motion.p key={values[f.key] ?? "empty"} initial={{ opacity: 0, y: 4, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} className="mt-0.5 truncate text-[17px] font-medium tracking-tight">
                    {values[f.key] ? (f.key === "annualIncome" && /^\d+$/.test(values[f.key]) ? `₹ ${Number(values[f.key]).toLocaleString("en-IN")}` : values[f.key]) : <span className="text-ink-faint/60">—</span>}
                  </motion.p>
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>

        {/* Transcript strip */}
        <div className="bg-ink px-5 py-4 text-paper sm:px-6">
          <p className="tc mb-1.5 text-paper/45">Applicant says</p>
          <p className={cn("line-clamp-2 min-h-[44px] text-[14.5px] leading-snug text-paper/90", scriptClass(detectScriptLanguage(caption) ?? lang))}>{caption || SCRIPTS[lang].hint}</p>
          <p className="tc mt-2 text-right text-paper/40">{engine ? `refined by ${engine === "gemini" ? "Gemini" : "Claude"}` : "runs in your browser"}</p>
        </div>
      </div>
      <div className="mt-6 flex flex-col items-center gap-2.5">
        <CopilotPill mode={mode} elapsed={voice.elapsed} readLevels={voice.readLevels} onPress={() => (hasVoice ? (voice.state === "listening" ? void voice.stop() : void voice.start()) : void playScript())} doneText={`${Object.keys(values).length} जानकारी भरी`} />
        <button onClick={() => void playScript()} className="tc text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink">
          ↻ Replay the {getLanguage(lang).english} sample
        </button>
      </div>
    </div>
  );
}
