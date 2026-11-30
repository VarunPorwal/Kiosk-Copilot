"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CircleCheck, MessageCircle, Mic, Play, Sparkles } from "lucide-react";
import { Button, Dialog } from "../ui";
import type { FieldMap, Recipe } from "@/core/types";
import { suggestSchemes } from "@/core/eligibility";
import type { Confirmation } from "@/lib/session";

/** "Applicant confirmed by voice · 12:41 · ▶ play" */
function ConfirmationRow({ c }: { c: Confirmation | null }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!c?.audio) return;
    const u = URL.createObjectURL(c.audio);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [c]);
  if (!c) return <p className="mt-3 text-[12.5px] text-ink-faint">Not confirmed by voice</p>;
  const time = new Date(c.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  return (
    <div className="mt-3 flex items-center gap-2 rounded-[12px] border border-ok/30 bg-surface px-3 py-2 text-[12.5px]">
      <Mic size={14} className="shrink-0 text-ok" />
      <span className="min-w-0 flex-1 truncate">
        Applicant confirmed by voice · {time} · <span className="hindi text-ink-muted">“{c.transcript}”</span>
      </span>
      {url && (
        <button type="button" onClick={() => void new Audio(url).play()} className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium text-brand hover:bg-brand-soft" aria-label="Play the confirmation">
          <Play size={12} fill="currentColor" /> play
        </button>
      )}
    </div>
  );
}

export function SubmitSheet({
  open,
  onOpenChange,
  appNumber,
  recipe,
  fields,
  documents,
  seconds,
  confirmation = null,
  alreadyInVault,
  onSaveFamily,
  onNext,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  appNumber: string;
  recipe: Recipe;
  fields: FieldMap;
  documents: string[];
  seconds: number;
  confirmation?: Confirmation | null;
  alreadyInVault: boolean;
  onSaveFamily: () => Promise<void>;
  onNext: () => void;
}) {
  const [consent, setConsent] = useState(false);
  const [saved, setSaved] = useState(alreadyInVault);
  const suggestions = useMemo(() => suggestSchemes(fields, documents, [recipe.id]), [fields, documents, recipe.id]);
  const mobile = fields.mobile?.value;
  const wa = mobile
    ? `https://wa.me/91${mobile}?text=${encodeURIComponent(`नमस्ते ${fields.name?.value ?? ""} जी, आपका ${recipe.title.hi} का आवेदन जमा हो गया है। आवेदन संख्या: ${appNumber}। — Kiosk Copilot`)}`
    : null;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Application submitted" className="w-[min(94vw,560px)]">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 300, damping: 22 }} className="flex items-center gap-3 rounded-[14px] bg-ok-soft p-4">
        <CircleCheck className="shrink-0 text-ok" size={28} />
        <div>
          <p className="font-mono text-[15px] font-semibold">{appNumber}</p>
          <p className="text-[12.5px] text-ink-muted">
            {recipe.title.en} · saved to tracker · {mins ? `${mins} min ` : ""}
            {secs}s at the counter
          </p>
        </div>
      </motion.div>
      <ConfirmationRow c={confirmation} />

      <div className="mt-4 grid gap-2">
        {wa && (
          <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface text-[14px] font-medium hover:bg-surface-2">
            <MessageCircle size={16} /> Send confirmation on WhatsApp
          </a>
        )}
        {!saved ? (
          <div className="rounded-[14px] border border-line p-3">
            <label className="flex items-start gap-2.5 text-[13.5px]">
              <input type="checkbox" className="mt-1 size-4 accent-[var(--brand)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                <span className="hindi block">आवेदक ने परिवार की प्रोफ़ाइल सेव करने की सहमति दी</span>
                <span className="block text-[12px] text-ink-muted">Applicant consents to keeping this family profile on this PC (encrypted, auto-deleted after 1 year).</span>
              </span>
            </label>
            <Button
              className="mt-3 w-full"
              variant="primary"
              disabled={!consent}
              onClick={async () => {
                await onSaveFamily();
                setSaved(true);
              }}
            >
              Save family profile
            </Button>
          </div>
        ) : (
          <p className="hindi rounded-[12px] bg-surface-2 px-3 py-2 text-[13px] text-ink-muted">परिवार की प्रोफ़ाइल सेव है — अगली बार 20 सेकंड में फॉर्म।</p>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
            <Sparkles size={15} className="text-brand" /> <span className="hindi">यह परिवार इनके लिए भी पात्र हो सकता है</span>
          </p>
          <div className="space-y-2">
            {suggestions.map((s) => (
              <div key={s.recipe.id} className="rounded-[12px] border border-line px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className="hindi text-[14px] font-medium">{s.recipe.title.hi}</span>
                  <span className={s.status === "likely" ? "text-[12px] font-medium text-ok" : "text-[12px] text-warn"}>{s.status === "likely" ? "Likely eligible" : "Check details"}</span>
                </div>
                {s.missingDocs.length > 0 && <p className="hindi mt-0.5 text-[12px] text-ink-muted">ज़रूरी दस्तावेज़: {s.missingDocs.join(", ")}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex gap-2">
        <Link href="/app/tracker" className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-line-strong text-[14px] font-medium hover:bg-surface-2">
          Open tracker
        </Link>
        <Button variant="primary" className="flex-1" onClick={onNext}>
          Next applicant →
        </Button>
      </div>
    </Dialog>
  );
}
