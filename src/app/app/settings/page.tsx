"use client";
import { useEffect, useState } from "react";
import { Cpu, Download, Lock, Mic, Trash2, Volume2, Zap } from "lucide-react";
import { clearPin, getPrefs, hasPin, setPin, setPrefs } from "@/lib/prefs";
import { PinPad } from "@/components/app/PinPad";
import { getProviders, type Providers } from "@/lib/api";
import { exportAll, wipeAll } from "@/lib/db";
import { voiceSupport } from "@/lib/voice/useVoice";
import { sayOnce } from "@/lib/voice/speak";
import { PageHeader } from "@/components/app/PageHeader";
import { Button, Dialog } from "@/components/ui";
import { cn } from "@/lib/cn";

function Engine({ icon, name, premium, active, fallback }: { icon: React.ReactNode; name: string; premium: string; active: boolean; fallback: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-4 py-3">
      <span className="grid size-9 place-items-center rounded-xl bg-surface-2 text-ink-muted">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium">{name}</p>
        <p className="text-[12.5px] text-ink-muted">{active ? premium : `${fallback} · add a key in .env for ${premium}`}</p>
      </div>
      <span className={cn("rounded-full px-2.5 py-1 text-[11.5px] font-medium", active ? "bg-ok-soft text-ok" : "bg-surface-2 text-ink-muted")}>{active ? "Premium engine" : "Built-in engine"}</span>
    </div>
  );
}

export default function SettingsPage() {
  const [p, setP] = useState<Providers | null>(null);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [support, setSupport] = useState({ recognition: true, mic: true });
  const [pinOpen, setPinOpen] = useState(false);
  const [pinSet, setPinSet] = useState(false);
  const [counterName, setCounterName] = useState<string | null>(null);
  useEffect(() => {
    getProviders(true).then(setP);
    setSupport(voiceSupport());
    setPinSet(hasPin());
    setCounterName(getPrefs().counterName);
  }, []);

  return (
    <div className="h-full overflow-y-auto pb-16 scrollbar-thin">
      <PageHeader hi="सेटिंग्स" en="Settings" sub="Engines, voice and your data. API keys live only on the server and are never shown here." />
      <div className="max-w-3xl space-y-8 px-8">
        <section>
          <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-ink-muted">Engines</h2>
          <div className="space-y-2">
            <Engine icon={<Mic size={17} />} name="Speech to text" premium="Sarvam (Hindi + Hinglish)" fallback="Browser speech recognition" active={p?.stt === "sarvam"} />
            <Engine icon={<Cpu size={17} />} name="Understanding" premium="Claude refine pass" fallback="Instant rule-based extractor" active={p?.extract === "claude"} />
            <Engine icon={<Volume2 size={17} />} name="Read-back voice" premium="Sarvam natural Hindi voice" fallback="Browser Hindi voice" active={p?.tts === "sarvam"} />
            <Engine icon={<Zap size={17} />} name="Document reading" premium="Claude vision" fallback="Manual entry" active={p?.vision === "claude"} />
          </div>
          {p?.capReached && <p className="mt-2 rounded-lg bg-warn-soft px-3 py-2 text-[13px]">Daily limit reached on this server — built-in engines are in use until tomorrow.</p>}
          {!support.recognition && <p className="mt-2 rounded-lg bg-warn-soft px-3 py-2 text-[13px]">This browser has no speech recognition. Use Chrome or Edge for live captions.</p>}
        </section>

        <section>
          <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-ink-muted">Counter & lock</h2>
          <div className="flex flex-wrap items-center gap-2">
            {counterName !== null && <input
              defaultValue={counterName}
              onBlur={(e) => setPrefs({ counterName: e.target.value.trim() })}
              placeholder="Counter name"
              className="h-10 w-64 rounded-full border border-line-strong bg-surface px-4 text-[14px] outline-none focus:border-brand"
            />}
            <Button onClick={() => setPinOpen(true)}>
              <Lock size={16} /> {pinSet ? "Change PIN" : "Set a PIN"}
            </Button>
            {pinSet && (
              <Button
                variant="ghost"
                onClick={() => {
                  clearPin();
                  setPinSet(false);
                }}
              >
                Remove PIN
              </Button>
            )}
          </div>
          <p className="mt-2 text-[12.5px] text-ink-muted">With a PIN, the counter locks after 10 minutes of no activity.</p>
        </section>

        <section>
          <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-ink-muted">Voice check</h2>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void sayOnce("नमस्ते! किओस्क कोपायलट की आवाज़ ठीक सुनाई दे रही है?")}>
              <Volume2 size={16} /> Test read-back voice
            </Button>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-ink-muted">Your data</h2>
          <p className="mb-3 text-[13.5px] text-ink-muted">Family profiles and applications are encrypted in this browser with a device-bound key. Nothing is stored on our servers.</p>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={async () => {
                const data = await exportAll();
                const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
                const a = document.createElement("a");
                a.href = url;
                a.download = `kiosk-copilot-export-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download size={16} /> Export data
            </Button>
            <Button variant="danger" onClick={() => setWipeOpen(true)}>
              <Trash2 size={16} /> Delete all data
            </Button>
          </div>
        </section>

        <section className="text-[12.5px] text-ink-faint">
          Keyboard: <b>Space</b> speak · <b>F</b> fill portal · <b>R</b> read back · <b>A</b> scan Aadhaar · <b>/</b> find family
        </section>
      </div>

      <Dialog open={pinOpen} onOpenChange={setPinOpen} title="Choose a 4-digit PIN" description="Type it on the pad or the keyboard.">
        <PinPad
          onComplete={async (pin) => {
            await setPin(pin);
            setPinSet(true);
            setPinOpen(false);
          }}
        />
      </Dialog>

      <Dialog open={wipeOpen} onOpenChange={setWipeOpen} title="Delete all data on this PC?" description="Families, applications, vocabulary and history will be permanently removed from this browser.">
        <div className="flex justify-end gap-2">
          <Button onClick={() => setWipeOpen(false)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={async () => {
              await wipeAll();
              setWipeOpen(false);
            }}
          >
            Delete everything
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
