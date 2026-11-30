"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CircleCheck, Mic, Square } from "lucide-react";
import { RECIPES } from "@/core/recipes";
import { getLanguage, type LangCode } from "@/core/i18n/languages";
import { APPLICANT_LANGS, applicantStrings, isLangCode, scriptClass } from "@/lib/i18n";
import { useVoice } from "@/lib/voice/useVoice";
import { Waveform } from "@/components/counter/Waveform";
import { LogoMark } from "@/components/Logo";
import { cn } from "@/lib/cn";

const SERVICE_NAMES: Partial<Record<LangCode, Record<string, string>>> = {
  "en-IN": { "old-age-pension": "Pension", "post-matric-scholarship": "Scholarship", "income-certificate": "Income cert." },
  "mr-IN": { "old-age-pension": "पेन्शन", "post-matric-scholarship": "शिष्यवृत्ती", "income-certificate": "उत्पन्न दाखला" },
  "bn-IN": { "old-age-pension": "পেনশন", "post-matric-scholarship": "বৃত্তি", "income-certificate": "আয়ের শংসাপত্র" },
  "ta-IN": { "old-age-pension": "ஓய்வூதியம்", "post-matric-scholarship": "உதவித்தொகை", "income-certificate": "வருமானச் சான்று" },
  "te-IN": { "old-age-pension": "పెన్షన్", "post-matric-scholarship": "స్కాలర్‌షిప్", "income-certificate": "ఆదాయ ధ్రువపత్రం" },
};

export function ApplicantPage({ shopId }: { shopId: string }) {
  const [lang, setLang] = useState<LangCode>("hi-IN");
  const [recipeId, setRecipeId] = useState(RECIPES[0].id);
  const [text, setText] = useState("");
  const [token, setToken] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const t = applicantStrings(lang);
  const sc = scriptClass(lang);
  const voice = useVoice({ lang: getLanguage(lang).browserSpeech, sttLanguage: lang, onPartial: setText, onFinal: (r) => r.transcript && setText(r.transcript) });
  const listening = voice.state === "listening";

  // Pre-select the phone's language when we support it.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("kc-applicant-lang");
      if (isLangCode(saved)) return setLang(saved);
    } catch {}
    const nav = navigator.language?.slice(0, 2);
    const match = APPLICANT_LANGS.find((c) => c.startsWith(nav));
    if (match) setLang(match);
  }, []);

  function pick(l: LangCode) {
    setLang(l);
    try {
      localStorage.setItem("kc-applicant-lang", l);
    } catch {}
  }

  async function send() {
    setSending(true);
    const r = await fetch(`/api/queue/${shopId}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ recipeId, transcript: text, language: lang }) }).catch(() => null);
    setSending(false);
    if (r?.ok) setToken((await r.json()).token);
  }

  if (token) {
    return (
      <main className="grid min-h-dvh place-items-center bg-paper p-6 text-center">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={sc}>
          <CircleCheck className="mx-auto text-ok" size={48} />
          <p className="mt-4 text-[22px] font-semibold">{t.sent}</p>
          <p className="mt-1 text-ink-muted">{t.yourToken}</p>
          <p className="font-display text-[120px] leading-none">{token}</p>
          <p className="mt-2 text-[15px] text-ink-muted">{t.goToCounter}</p>
        </motion.div>
      </main>
    );
  }

  return (
    <main className={cn("mx-auto flex min-h-dvh max-w-md flex-col bg-paper px-5 py-6", sc)}>
      <div className="flex items-center gap-2">
        <LogoMark size={28} />
        <span className="font-sans text-[14px] font-semibold">Kiosk Copilot</span>
      </div>

      <div className="-mx-5 mt-5 flex gap-1.5 overflow-x-auto px-5 pb-1 scrollbar-thin" role="tablist" aria-label="Language">
        {APPLICANT_LANGS.map((l) => (
          <button key={l} role="tab" aria-selected={l === lang} onClick={() => pick(l)} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[14px]", scriptClass(l), l === lang ? "border-ink bg-ink text-paper" : "border-line-strong bg-surface text-ink-muted")}>
            {getLanguage(l).native}
          </button>
        ))}
      </div>

      <h1 className="mt-6 text-[26px] font-semibold leading-tight">{t.title}</h1>
      <p className="mt-2 text-[15px] text-ink-muted">{t.subtitle}</p>

      <p className="mb-2 mt-6 text-[14px] font-medium">{t.which}</p>
      <div className="grid grid-cols-3 gap-2">
        {RECIPES.map((r) => (
          <button key={r.id} onClick={() => setRecipeId(r.id)} className={cn("rounded-2xl border px-2 py-3 text-[14px]", r.id === recipeId ? "border-brand bg-brand-soft font-semibold text-brand" : "border-line-strong bg-surface")}>
            {SERVICE_NAMES[lang]?.[r.id] ?? r.short.hi}
          </button>
        ))}
      </div>

      <div className="mt-6 min-h-[120px] rounded-2xl border border-line bg-surface p-4">
        {text ? <p className="text-[17px] leading-relaxed">{text}</p> : <p className="text-[15px] text-ink-faint">{t.example}</p>}
      </div>
      {voice.error && <p className="hindi mt-2 text-[13px] text-bad">{voice.error}</p>}

      <div className="mt-auto flex flex-col items-center gap-4 pt-8">
        {listening && <Waveform read={voice.readLevels} active bars={28} height={36} />}
        <button onClick={() => (listening ? voice.stop() : voice.start())} className={cn("grid size-24 place-items-center rounded-full text-white shadow-float transition-colors", listening ? "bg-voice" : "bg-ink")} aria-label={listening ? "Stop" : "Speak"}>
          {listening ? <Square size={30} fill="currentColor" /> : <Mic size={36} />}
        </button>
        <p className="text-[14px] text-ink-muted">{listening ? t.tapToStop : t.tapToSpeak}</p>
        <button disabled={!text || sending} onClick={send} className="h-14 w-full rounded-full bg-brand text-[17px] font-semibold text-white disabled:opacity-40 dark:text-[#121110]">
          {sending ? t.sending : t.send}
        </button>
      </div>
    </main>
  );
}
