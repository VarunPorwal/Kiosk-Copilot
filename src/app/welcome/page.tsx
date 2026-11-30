"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Lock, Mic, Store } from "lucide-react";
import { setPin, setPrefs } from "@/lib/prefs";
import { useVoice, voiceSupport } from "@/lib/voice/useVoice";
import { Waveform } from "@/components/counter/Waveform";
import { PinPad } from "@/components/app/PinPad";
import { Button } from "@/components/ui";
import { LogoMark } from "@/components/Logo";
import { cn } from "@/lib/cn";

const STEPS = [
  { icon: Store, title: "Name your counter", hi: "आपका काउंटर" },
  { icon: Lock, title: "Set a PIN", hi: "PIN लगाएँ" },
  { icon: Mic, title: "Test your mic", hi: "माइक जाँचें" },
];

export default function Welcome() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [counter, setCounter] = useState("");
  const [operator, setOperator] = useState("");
  const [pinStage, setPinStage] = useState<{ first?: string; mismatch?: boolean }>({});
  const [heard, setHeard] = useState("");
  const voice = useVoice({ onPartial: setHeard, onFinal: (r) => setHeard(r.transcript) });
  const listening = voice.state === "listening";

  function finish() {
    setPrefs({ onboarded: true, counterName: counter.trim() || "My counter", operatorName: operator.trim() });
    voice.cancel();
    router.replace("/app");
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-5 py-10">
      <div className="w-full max-w-[520px]">
        <div className="mb-8 flex items-center gap-3">
          <LogoMark size={36} />
          <div>
            <p className="text-[15px] font-semibold">Welcome to Kiosk Copilot</p>
            <p className="text-[13px] text-ink-muted">Three quick steps. Under a minute.</p>
          </div>
          <button onClick={finish} className="ml-auto text-[13px] text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink">
            Skip for now
          </button>
        </div>

        <div className="mb-6 flex gap-2">
          {STEPS.map((s, i) => (
            <div key={s.title} className="flex-1">
              <div className={cn("h-1 rounded-full transition-colors duration-500", i <= step ? "bg-brand" : "bg-line-strong")} />
              <p className={cn("mt-2 text-[12px]", i === step ? "font-semibold text-ink" : "text-ink-faint")}>{s.title}</p>
            </div>
          ))}
        </div>

        <div className="rounded-[24px] border border-line bg-surface p-7 shadow-float">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div key="s0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h1 className="font-display text-[40px]">
                  <span className="hindi" style={{ fontFamily: "var(--font-serif)" }}>
                    आपका <em className="text-brand">काउंटर</em>
                  </span>
                </h1>
                <p className="mb-6 text-[14px] text-ink-muted">Shown on the lock screen and on receipts.</p>
                <label className="mb-1 block text-[13px] font-medium">Counter name</label>
                <input autoFocus value={counter} onChange={(e) => setCounter(e.target.value)} placeholder="e.g. Sharma CSC, Ashta" className="mb-4 h-11 w-full rounded-[12px] border border-line-strong bg-surface-2 px-3 text-[15px] outline-none focus:border-brand" />
                <label className="mb-1 block text-[13px] font-medium">Your name (optional)</label>
                <input value={operator} onChange={(e) => setOperator(e.target.value)} placeholder="e.g. Ravi" className="h-11 w-full rounded-[12px] border border-line-strong bg-surface-2 px-3 text-[15px] outline-none focus:border-brand" />
                <Button variant="primary" size="lg" className="mt-6 w-full" onClick={() => setStep(1)}>
                  Continue <ArrowRight size={16} />
                </Button>
              </motion.div>
            )}
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col items-center text-center">
                <p className="text-[17px] font-semibold">{pinStage.first ? "Enter the PIN again" : "Choose a 4-digit PIN"}</p>
                <p className="mb-6 mt-1 text-[13px] text-ink-muted">Locks citizen data after 10 minutes away from the counter.</p>
                <PinPad
                  error={pinStage.mismatch}
                  onComplete={async (pin) => {
                    if (!pinStage.first) return setPinStage({ first: pin });
                    if (pin !== pinStage.first) return setPinStage({ mismatch: true });
                    await setPin(pin);
                    setStep(2);
                  }}
                />
                {pinStage.mismatch && <p className="mt-3 text-[13px] text-bad">PINs didn&apos;t match — start again.</p>}
                <button onClick={() => setStep(2)} className="mt-5 text-[13px] text-ink-muted underline decoration-dotted underline-offset-4">
                  No PIN on this PC
                </button>
              </motion.div>
            )}
            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col items-center text-center">
                <p className="text-[17px] font-semibold">Say something in Hindi</p>
                <p className="hindi mb-6 mt-1 text-[14px] text-ink-muted">जैसे: “मेरा नाम रवि है, मैं आष्टा में रहता हूँ”</p>
                {!voiceSupport().recognition && <p className="mb-4 rounded-lg bg-warn-soft px-3 py-2 text-[13px]">Live captions need Chrome or Edge. Everything else works here.</p>}
                <button onClick={() => (listening ? voice.stop() : voice.start())} className={cn("grid size-20 place-items-center rounded-full text-white shadow-float transition-colors", listening ? "bg-voice" : "bg-ink")} aria-label="Test microphone">
                  <Mic size={30} />
                </button>
                <div className="mt-4 h-9">{listening && <Waveform read={voice.readLevels} active bars={28} height={36} />}</div>
                <div className="mt-2 min-h-[52px] w-full rounded-[12px] bg-surface-2 px-3 py-2.5">
                  {heard ? <p className="hindi text-[15px]">{heard}</p> : <p className="text-[13px] text-ink-faint">Your words will appear here.</p>}
                </div>
                {voice.error && <p className="hindi mt-2 text-[13px] text-bad">{voice.error}</p>}
                <Button variant="primary" size="lg" className="mt-6 w-full" onClick={finish}>
                  {heard ? (
                    <>
                      <Check size={16} /> Mic works — open the counter
                    </>
                  ) : (
                    <>
                      Open the counter <ArrowRight size={16} />
                    </>
                  )}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}
