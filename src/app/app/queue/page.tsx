"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import QRCode from "qrcode";
import { ArrowRight, Maximize2, QrCode, Smartphone } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui";
import { getRecipe } from "@/core/recipes";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/cn";

interface Draft {
  id: string;
  token: number;
  recipeId: string;
  transcript: string;
  fields: Record<string, { value: string; confidence: number }>;
  createdAt: number;
}

function shopId() {
  try {
    let id = localStorage.getItem("kc-shop");
    if (!id) {
      id = `counter-${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem("kc-shop", id);
    }
    return id;
  } catch {
    return "counter-demo";
  }
}

export default function QueuePage() {
  const [shop, setShop] = useState("");
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [rush, setRush] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const id = shopId();
    setShop(id);
    const u = `${window.location.origin}/q/${id}`;
    setUrl(u);
    QRCode.toDataURL(u, { margin: 1, width: 360, color: { dark: "#1a1714", light: "#ffffff" } }).then(setQr);
    fetch(`/api/queue/${id}`)
      .then((r) => r.json())
      .then((j) => setDrafts(j.drafts ?? []));
    const es = new EventSource(`/api/queue/${id}/stream`);
    es.onmessage = (e) => {
      const d = JSON.parse(e.data) as Draft;
      setDrafts((s) => (s.some((x) => x.id === d.id) ? s : [...s, d]));
    };
    return () => es.close();
  }, []);

  function take(d: Draft) {
    const st = useSession.getState();
    st.reset(d.recipeId);
    st.applySource(d.fields, "voice");
    void fetch(`/api/queue/${shop}?id=${d.id}`, { method: "DELETE" });
    setDrafts((s) => s.filter((x) => x.id !== d.id));
    router.push("/app");
  }

  const next = drafts[0];

  if (rush) {
    return (
      <div className="grid h-full place-items-center bg-ink text-paper">
        <div className="text-center">
          <p className="hindi text-[28px] opacity-70">अगला टोकन</p>
          <p className="font-display text-[220px] leading-none tabular-nums">{next ? next.token : "—"}</p>
          <p className="mt-4 text-[18px] opacity-70">{drafts.length} waiting</p>
          <div className="mt-8 flex justify-center gap-3">
            <Button variant="voice" size="lg" disabled={!next} onClick={() => next && take(next)}>
              Call next <ArrowRight size={18} />
            </Button>
            <Button size="lg" onClick={() => setRush(false)}>
              Exit rush mode
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto pb-16 scrollbar-thin">
      <PageHeader hi="कतार" en="Queue pre-fill" sub="People waiting scan the shop QR and speak their details on their own phone. Their draft is ready before they reach the counter.">
        <Button onClick={() => setRush(true)}>
          <Maximize2 size={16} /> Deadline rush mode
        </Button>
      </PageHeader>
      <div className="grid grid-cols-1 gap-6 px-8 lg:grid-cols-[380px_1fr]">
        <div className="rounded-[20px] border border-line bg-surface p-5 text-center">
          <p className="hindi text-[18px] font-semibold">कतार में हैं? फ़ोन से बोलिए</p>
          <p className="text-[12.5px] text-ink-muted">Print this and stick it at the counter</p>
          {qr ? <img src={qr} alt="Shop QR code" className="mx-auto mt-4 w-full max-w-[280px] rounded-xl" /> : <div className="mx-auto mt-4 aspect-square w-full max-w-[280px] animate-pulse rounded-xl bg-surface-2" />}
          <a href={url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] text-brand underline">
            <Smartphone size={14} /> Open the applicant page
          </a>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[14px] font-semibold">Waiting · {drafts.length}</p>
            <span className="flex items-center gap-1.5 text-[12px] text-ink-muted">
              <span className="size-2 animate-pulse rounded-full bg-ok" /> Live
            </span>
          </div>
          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {drafts.map((d) => {
                const r = getRecipe(d.recipeId);
                return (
                  <motion.div key={d.id} layout initial={{ opacity: 0, y: -12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 60 }} transition={{ type: "spring", stiffness: 380, damping: 30 }} className="flex items-center gap-4 rounded-[16px] border border-line bg-surface p-4">
                    <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-soft font-display text-[30px] text-brand">{d.token}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-medium">
                        {d.fields.name?.value ?? "Applicant"} · <span className="hindi text-ink-muted">{r?.title.hi}</span>
                      </p>
                      <p className="hindi line-clamp-1 text-[13px] text-ink-muted">{d.transcript}</p>
                      <p className={cn("mt-1 text-[12px]", Object.keys(d.fields).length ? "text-ok" : "text-ink-faint")}>{Object.keys(d.fields).length} fields drafted</p>
                    </div>
                    <Button variant="primary" onClick={() => take(d)}>
                      Start <ArrowRight size={15} />
                    </Button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {!drafts.length && (
              <div className="rounded-[16px] border border-dashed border-line-strong p-10 text-center text-[13.5px] text-ink-muted">
                <QrCode className="mx-auto mb-2 text-ink-faint" />
                No one in the queue yet. Open the applicant page on a phone to try it.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
