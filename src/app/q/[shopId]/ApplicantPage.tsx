"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { CircleCheck, Mic, Square } from "lucide-react";
import { RECIPES } from "@/core/recipes";
import { useVoice } from "@/lib/voice/useVoice";
import { Waveform } from "@/components/counter/Waveform";
import { LogoMark } from "@/components/Logo";
import { cn } from "@/lib/cn";

export function ApplicantPage({ shopId }: { shopId: string }) {
  const [recipeId, setRecipeId] = useState(RECIPES[0].id);
  const [text, setText] = useState("");
  const [token, setToken] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const voice = useVoice({ onPartial: setText, onFinal: (r) => setText(r.transcript) });
  const listening = voice.state === "listening";

  async function send() {
    setSending(true);
    const r = await fetch(`/api/queue/${shopId}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ recipeId, transcript: text }) }).catch(() => null);
    setSending(false);
    if (r?.ok) setToken((await r.json()).token);
  }

  if (token) {
    return (
      <main className="grid min-h-dvh place-items-center bg-paper p-6 text-center">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <CircleCheck className="mx-auto text-ok" size={48} />
          <p className="hindi mt-4 text-[22px] font-semibold">भेज दिया!</p>
          <p className="hindi mt-1 text-ink-muted">आपका टोकन नंबर</p>
          <p className="font-display text-[120px] leading-none">{token}</p>
          <p className="hindi mt-2 text-[15px] text-ink-muted">अपनी बारी आने पर काउंटर पर जाइए।</p>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col bg-paper px-5 py-6">
      <div className="flex items-center gap-2">
        <LogoMark size={28} />
        <span className="text-[14px] font-semibold">Kiosk Copilot</span>
      </div>
      <h1 className="hindi mt-8 text-[28px] font-semibold leading-tight">कतार में बैठे-बैठे अपनी जानकारी बोलिए</h1>
      <p className="hindi mt-2 text-[15px] text-ink-muted">काउंटर पर पहुँचने तक आपका फॉर्म तैयार रहेगा।</p>

      <p className="hindi mb-2 mt-6 text-[14px] font-medium">कौन सा काम है?</p>
      <div className="grid grid-cols-3 gap-2">
        {RECIPES.map((r) => (
          <button key={r.id} onClick={() => setRecipeId(r.id)} className={cn("hindi rounded-2xl border px-2 py-3 text-[14px]", r.id === recipeId ? "border-brand bg-brand-soft font-semibold text-brand" : "border-line-strong bg-surface")}>
            {r.short.hi}
          </button>
        ))}
      </div>

      <div className="mt-6 min-h-[120px] rounded-2xl border border-line bg-surface p-4">
        {text ? <p className="hindi text-[17px] leading-relaxed">{text}</p> : <p className="hindi text-[15px] text-ink-faint">जैसे: “मेरा नाम पूजा यादव है, पिता का नाम रामप्रसाद यादव, मोबाइल 9179022831…”</p>}
      </div>
      {voice.error && <p className="hindi mt-2 text-[13px] text-bad">{voice.error}</p>}

      <div className="mt-auto flex flex-col items-center gap-4 pt-8">
        {listening && <Waveform read={voice.readLevels} active bars={28} height={36} />}
        <button onClick={() => (listening ? voice.stop() : voice.start())} className={cn("grid size-24 place-items-center rounded-full text-white shadow-float transition-colors", listening ? "bg-voice" : "bg-ink")} aria-label={listening ? "Stop" : "Speak"}>
          {listening ? <Square size={30} fill="currentColor" /> : <Mic size={36} />}
        </button>
        <p className="hindi text-[14px] text-ink-muted">{listening ? "बोलिए… फिर रोकने के लिए दबाइए" : "बोलने के लिए दबाइए"}</p>
        <button disabled={!text || sending} onClick={send} className="hindi h-14 w-full rounded-full bg-brand text-[17px] font-semibold text-white disabled:opacity-40 dark:text-[#121110]">
          {sending ? "भेज रहे हैं…" : "काउंटर पर भेजें"}
        </button>
      </div>
    </main>
  );
}
