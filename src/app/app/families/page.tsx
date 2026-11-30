"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Lock, Search, Users, ArrowRight } from "lucide-react";
import { listHouseholds, type Household, type Member } from "@/lib/db";
import { seedDemo } from "@/lib/seed";
import { useSession } from "@/lib/session";
import { suggestSchemes } from "@/core/eligibility";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Button, SourceChip } from "@/components/ui";

type H = Household & { members: Member[] };

export default function FamiliesPage() {
  const [items, setItems] = useState<H[] | null>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const router = useRouter();

  const load = () => listHouseholds().then(setItems);
  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    if (!items) return [];
    const t = q.toLowerCase().trim();
    if (!t) return items;
    return items.filter((h) => [h.label, h.village, h.district, h.mobile, ...h.members.map((m) => m.name)].join(" ").toLowerCase().includes(t));
  }, [items, q]);

  function startForm(m: Member) {
    const st = useSession.getState();
    st.reset();
    st.applySource(Object.fromEntries(Object.entries(m.fields).map(([k, v]) => [k, { value: v.value, confidence: v.confidence }])), "profile");
    st.setDocs(Array.from(new Set(["aadhaar", ...m.documents])));
    st.setMember(m.id, m.householdId);
    router.push("/app");
  }

  return (
    <div className="h-full overflow-y-auto pb-16 scrollbar-thin">
      <PageHeader hi="परिवार" en="Family vault" sub="Households you have served, encrypted on this PC. The second form for the same family takes seconds.">
        <div className="flex items-center gap-2 rounded-full border border-line-strong bg-surface px-3">
          <Search size={15} className="text-ink-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, village, mobile" className="h-10 w-64 bg-transparent text-[14px] outline-none" />
        </div>
      </PageHeader>

      <div className="mx-8 mb-5 flex items-center gap-2 rounded-[14px] border border-line bg-surface px-4 py-2.5 text-[12.5px] text-ink-muted">
        <Lock size={14} className="text-ok" />
        Encrypted at rest with a device-bound AES-256 key. Profiles are kept only with the applicant&apos;s consent and auto-expire after a year.
      </div>

      {items && items.length === 0 && (
        <EmptyState icon={<Users size={22} />} title="No families yet" body="After a submission, save the family with the applicant's consent. Or load synthetic demo families to explore.">
          <Button variant="primary" onClick={async () => { await seedDemo(); await load(); }}>
            Load demo families
          </Button>
        </EmptyState>
      )}

      <div className="grid grid-cols-1 gap-3 px-8 lg:grid-cols-2 2xl:grid-cols-3">
        {filtered.map((h, i) => {
          const isOpen = open === h.id;
          return (
            <motion.div key={h.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3) }} className="rounded-[16px] border border-line bg-surface p-4">
              <button className="flex w-full items-start gap-3 text-left" onClick={() => setOpen(isOpen ? null : h.id)}>
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft font-semibold text-brand">{h.label.slice(0, 1)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold">{h.label}</span>
                  <span className="block text-[12.5px] text-ink-muted">
                    {[h.village, h.district].filter(Boolean).join(", ")} · {h.members.length} member{h.members.length !== 1 && "s"}
                    {h.mobile && ` · •••${h.mobile.slice(-4)}`}
                  </span>
                </span>
                <span className="text-[11.5px] text-ink-faint">until {new Date(h.retainUntil).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span>
              </button>
              {isOpen && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 space-y-2 overflow-hidden">
                  {h.members.map((m) => {
                    const sugg = suggestSchemes(m.fields, m.documents);
                    return (
                      <div key={m.id} className="rounded-[12px] border border-line bg-paper p-3">
                        <div className="flex items-center gap-2">
                          <span className="text-[14.5px] font-medium">{m.name}</span>
                          <span className="text-[12px] text-ink-muted">{m.relation}</span>
                          <Button size="sm" variant="primary" className="ml-auto" onClick={() => startForm(m)}>
                            New form <ArrowRight size={14} />
                          </Button>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {Object.entries(m.fields)
                            .slice(0, 8)
                            .map(([k, v]) => (
                              <span key={k} className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 text-[11.5px] text-ink-muted">
                                {k === "accountNumber" ? `A/c •••${v.value.slice(-4)}` : v.value}
                                <SourceChip source={v.source} className="h-4 px-1.5 text-[10px]" />
                              </span>
                            ))}
                        </div>
                        {sugg.length > 0 && <p className="hindi mt-2 text-[12px] text-brand">संभावित योजनाएँ: {sugg.map((s) => s.recipe.title.hi).join(", ")}</p>}
                      </div>
                    );
                  })}
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
