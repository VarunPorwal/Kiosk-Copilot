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

  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div className="rounded-[24px] border border-line bg-surface p-5 shadow-float">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="hindi text-[13px] font-semibold">वृद्धावस्था पेंशन · आवेदन</span>
          <div className="flex rounded-full border border-line bg-surface-2 p-0.5" role="tablist" aria-label="Demo language">
            {DEMO_LANGS.map((l) => (
              <button
                key={l}
                role="tab"
                aria-selected={l === lang}
                onClick={() => {
                  setLang(l);
                  void playScript(l);
                }}
                className={cn("relative rounded-full px-2.5 py-1 text-[12px] font-medium", scriptClass(l), l === lang ? "text-ink" : "text-ink-muted hover:text-ink")}
              >
                {l === lang && <motion.span layoutId="hero-lang" className="absolute inset-0 rounded-full bg-surface shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className="relative">{getLanguage(l).native}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {FIELDS.map((f) => (
            <div key={f.key} className={cn("rounded-[12px] border px-3 py-2 transition-colors duration-300", values[f.key] ? "border-ok/40 bg-ok-soft/50" : "border-line")}>
              <p className="text-[11px] text-ink-muted">
                <span className="hindi">{f.hi}</span> · {f.en}
              </p>
              <AnimatePresence mode="wait">
                <motion.p key={values[f.key] ?? "empty"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="truncate text-[15px] font-medium">
                  {values[f.key] ? (f.key === "annualIncome" && /^\d+$/.test(values[f.key]) ? `₹ ${Number(values[f.key]).toLocaleString("en-IN")}` : values[f.key]) : <span className="text-ink-faint">—</span>}
                </motion.p>
              </AnimatePresence>
            </div>
          ))}
        </div>
        <div className="mt-3 min-h-[48px] rounded-[12px] bg-surface-2 px-3 py-2">
          <p className={cn("line-clamp-2 text-[13.5px] text-ink-muted", scriptClass(detectScriptLanguage(caption) ?? lang))}>{caption || SCRIPTS[lang].hint}</p>
        </div>
        <p className="mt-2 text-right text-[11px] text-ink-faint">{engine ? `live · refined by ${engine === "gemini" ? "Gemini" : "Claude"}` : "live · runs in your browser"}</p>
      </div>
      <div className="mt-5 flex flex-col items-center gap-2">
        <CopilotPill mode={mode} elapsed={voice.elapsed} readLevels={voice.readLevels} onPress={() => (hasVoice ? (voice.state === "listening" ? void voice.stop() : void voice.start()) : void playScript())} doneText={`${Object.keys(values).length} जानकारी भरी`} />
        <button onClick={() => void playScript()} className="text-[12px] text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink">
          Replay the {getLanguage(lang).english} sample
        </button>
      </div>
    </div>
  );
}
