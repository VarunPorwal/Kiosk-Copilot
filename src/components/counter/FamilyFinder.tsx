"use client";
import { useEffect, useState } from "react";
import { Mic, Search, Square, UserRound } from "lucide-react";
import { Dialog } from "../ui";
import { searchMembers, type Member } from "@/lib/db";
import { useVoice } from "@/lib/voice/useVoice";
import { transliterate } from "@/core/text/transliterate";
import { cn } from "@/lib/cn";

export function FamilyFinder({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (v: boolean) => void; onPick: (m: Member) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Member[]>([]);
  const [busy, setBusy] = useState(false);
  const voice = useVoice({
    onPartial: (t) => setQ(transliterate(t, "name")),
    onFinal: (r) => setQ(transliterate(r.transcript, "name")),
  });

  useEffect(() => {
    if (!open) {
      setQ("");
      setResults([]);
    }
  }, [open]);

  useEffect(() => {
    let alive = true;
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setBusy(true);
    const t = setTimeout(async () => {
      const r = await searchMembers(q);
      if (alive) {
        setResults(r);
        setBusy(false);
      }
    }, 80);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q]);

  const listening = voice.state === "listening";

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Find a family" description="Say or type a name, village or mobile number — e.g. “Ramesh Kumar, Sehore wale”.">
      <div className="flex items-center gap-2 rounded-full border border-line-strong bg-surface-2 py-1 pl-4 pr-1">
        <Search size={16} className="text-ink-faint" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter" && results[0]) onPick(results[0]);
          }}
          placeholder="Name, village, mobile…"
          className="h-9 flex-1 bg-transparent text-[15px] outline-none"
        />
        <button
          type="button"
          onClick={() => (listening ? voice.stop() : voice.start())}
          className={cn("grid size-9 place-items-center rounded-full", listening ? "bg-voice text-white" : "bg-ink text-paper")}
          aria-label={listening ? "Stop" : "Search by voice"}
        >
          {listening ? <Square size={13} fill="currentColor" /> : <Mic size={16} />}
        </button>
      </div>
      <div className="mt-3 max-h-[320px] space-y-1.5 overflow-y-auto scrollbar-thin">
        {results.map((m) => (
          <button key={m.id} type="button" onClick={() => onPick(m)} className="flex w-full items-center gap-3 rounded-[12px] border border-line bg-surface px-3 py-2.5 text-left hover:border-brand/40 hover:bg-brand-soft/40">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
              <UserRound size={17} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium">{m.name}</span>
              <span className="block truncate text-[12px] text-ink-muted">
                {[m.relation, m.fields.village?.value, m.fields.district?.value, m.fields.mobile?.value && `•••${m.fields.mobile.value.slice(-4)}`].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span className="text-[12px] text-ink-faint">{Object.keys(m.fields).length} fields</span>
          </button>
        ))}
        {q && !busy && !results.length && <p className="hindi px-1 py-4 text-center text-[13px] text-ink-muted">कोई परिवार नहीं मिला — नया आवेदक शुरू करें</p>}
        {!q && <p className="px-1 py-4 text-center text-[13px] text-ink-faint">Families you save after a submission appear here.</p>}
      </div>
    </Dialog>
  );
}
