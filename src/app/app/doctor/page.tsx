"use client";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileSearch, Plus, QrCode, Sparkles, UserRound } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui";
import { AadhaarScanner } from "@/components/counter/AadhaarScanner";
import { AddDocDialog } from "@/components/doctor/AddDocDialog";
import { DocTile } from "@/components/doctor/DocTile";
import { MismatchMatrix } from "@/components/doctor/MismatchMatrix";
import { FixFirst } from "@/components/doctor/FixFirst";
import { demoDocuments, diagnose, type FamilyDoc } from "@/core/doctor/diagnose";
import type { AadhaarIdentity } from "@/core/aadhaar/secureQr";
import { listHouseholds, type Member } from "@/lib/db";
import { cn } from "@/lib/cn";

function fromAadhaar(id: AadhaarIdentity): FamilyDoc {
  return {
    id: crypto.randomUUID(),
    kind: "aadhaar",
    source: "qr",
    values: { name: id.name, fatherName: id.careOf || undefined, dob: id.dob, gender: id.gender || undefined, village: id.vtc || id.location || undefined, pin: id.pin || undefined },
  };
}

/** A saved member's verified values become their Aadhaar / passbook documents. */
function fromMember(m: Member): FamilyDoc[] {
  const f = m.fields;
  const docs: FamilyDoc[] = [];
  const aadhaarKeys = ["name", "fatherName", "dob", "gender", "village", "pin"] as const;
  const aadhaar: FamilyDoc["values"] = {};
  for (const k of aadhaarKeys) if (f[k]?.source === "aadhaar") aadhaar[k] = f[k].value;
  if (Object.keys(aadhaar).length) docs.push({ id: crypto.randomUUID(), kind: "aadhaar", source: "vault", values: aadhaar });
  if (f.accountHolderName?.value) docs.push({ id: crypto.randomUUID(), kind: "passbook", source: "vault", values: { name: f.accountHolderName.value } });
  return docs;
}

export default function DoctorPage() {
  const [docs, setDocs] = useState<FamilyDoc[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [who, setWho] = useState<string>("new");
  const [scanOpen, setScanOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    listHouseholds()
      .then((hs) => setMembers(hs.flatMap((h) => h.members)))
      .catch(() => {});
  }, []);

  const d = useMemo(() => diagnose(docs), [docs]);
  const issuesByDoc = useMemo(() => {
    const m: Record<string, number> = {};
    d.fixes.forEach((f) => (m[f.docId] = (m[f.docId] ?? 0) + 1));
    return m;
  }, [d]);

  const verdict = d.fixes.some((f) => f.severity === "high") ? "bad" : d.fixes.length ? "warn" : docs.length > 1 ? "ok" : "none";

  return (
    <div className="h-full overflow-y-auto pb-20 scrollbar-thin">
      <PageHeader hi="दस्तावेज़ जाँच" en="Document Doctor" sub="Most rejections start before the form: a family's documents disagree with each other. Add every document once — see each mismatch and what to correct first.">
        <Button variant="secondary" onClick={() => { setWho("demo"); setDocs(demoDocuments()); }}>
          <Sparkles size={15} /> Load demo family
        </Button>
      </PageHeader>

      <div className="space-y-6 px-4 sm:px-8">
        {/* Who */}
        <section className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[12.5px] font-medium text-ink-muted">Person</span>
          <button onClick={() => { setWho("new"); setDocs([]); }} className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px]", who === "new" ? "border-ink bg-ink text-paper" : "border-line-strong bg-surface text-ink-muted hover:text-ink")}>
            <Plus size={13} /> New person
          </button>
          {members.slice(0, 8).map((m) => (
            <button key={m.id} onClick={() => { setWho(m.id); setDocs(fromMember(m)); }} className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px]", who === m.id ? "border-ink bg-ink text-paper" : "border-line-strong bg-surface text-ink-muted hover:text-ink")}>
              <UserRound size={13} /> {m.name}
            </button>
          ))}
          {who === "demo" && <span className="rounded-full bg-surface-2 px-3 py-1.5 text-[12px] text-ink-muted">Demo family · synthetic data</span>}
        </section>

        {/* Documents */}
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-[15px] font-semibold">
              <span className="hindi">दस्तावेज़</span> <span className="text-ink-muted">· {docs.length} added</span>
            </h2>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
            <AnimatePresence initial={false}>
              {docs.map((doc) => (
                <DocTile key={doc.id} doc={doc} issues={issuesByDoc[doc.id] ?? 0} onRemove={() => setDocs((s) => s.filter((x) => x.id !== doc.id))} />
              ))}
            </AnimatePresence>
            <div className="flex w-[236px] shrink-0 flex-col gap-2 rounded-[16px] border-2 border-dashed border-line-strong p-3">
              <button onClick={() => setScanOpen(true)} className="flex flex-1 items-center gap-3 rounded-[12px] bg-surface px-3 py-3 text-left hover:bg-brand-soft/40">
                <QrCode size={18} className="text-brand" />
                <span>
                  <span className="hindi block text-[14px] font-medium">आधार स्कैन</span>
                  <span className="block text-[11.5px] text-ink-muted">Source of truth for spellings</span>
                </span>
              </button>
              <button onClick={() => setAddOpen(true)} className="flex flex-1 items-center gap-3 rounded-[12px] bg-surface px-3 py-3 text-left hover:bg-brand-soft/40">
                <Plus size={18} className="text-brand" />
                <span>
                  <span className="hindi block text-[14px] font-medium">दूसरा दस्तावेज़</span>
                  <span className="block text-[11.5px] text-ink-muted">Passbook, ration card, certificates…</span>
                </span>
              </button>
            </div>
          </div>
        </section>

        {docs.length < 2 ? (
          <div className="grid place-items-center rounded-[20px] border border-line bg-surface px-6 py-14 text-center">
            <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
              <FileSearch size={22} />
            </span>
            <p className="text-[16px] font-semibold">Add at least two documents</p>
            <p className="mt-1 max-w-md text-[13.5px] text-ink-muted">Start with the Aadhaar QR, then the bank passbook and ration card. Or load the demo family to see a full diagnosis.</p>
          </div>
        ) : (
          <>
            {/* Verdict */}
            <motion.section layout className={cn("flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[20px] px-5 py-4", verdict === "bad" ? "bg-bad-soft" : verdict === "warn" ? "bg-warn-soft" : "bg-ok-soft")}>
              <p className="font-display text-[30px] leading-none">
                {d.fixes.length ? (
                  <>
                    <span className="hindi" style={{ fontFamily: "var(--font-serif)" }}>
                      {d.fixes.length} सुधार ज़रूरी
                    </span>{" "}
                    <em className="text-ink-muted">before applying</em>
                  </>
                ) : (
                  <span className="hindi" style={{ fontFamily: "var(--font-serif)" }}>
                    सब मेल खाता है
                  </span>
                )}
              </p>
              <div className="flex gap-4 text-[13px] text-ink-muted">
                <span>
                  <b className="text-bad">{d.summary.conflicts}</b> conflicts
                </span>
                <span>
                  <b className="text-warn">{d.summary.variants}</b> written differently
                </span>
                <span>
                  <b className="text-ok">{d.summary.ok}</b> matching
                </span>
              </div>
            </motion.section>

            <section>
              <h2 className="mb-3 text-[15px] font-semibold">
                <span className="hindi">मिलान तालिका</span> <span className="text-ink-muted">· every field across every document</span>
              </h2>
              <MismatchMatrix d={d} />
            </section>

            <section>
              <h2 className="mb-3 text-[15px] font-semibold">
                <span className="hindi">पहले यह सुधारें</span> <span className="text-ink-muted">· fix first, in this order</span>
              </h2>
              <FixFirst fixes={d.fixes} />
            </section>
          </>
        )}
      </div>

      <AadhaarScanner open={scanOpen} onOpenChange={setScanOpen} onIdentity={(id) => setDocs((s) => [...s.filter((x) => x.kind !== "aadhaar"), fromAadhaar(id)])} />
      <AddDocDialog open={addOpen} onOpenChange={setAddOpen} onAdd={(doc) => setDocs((s) => [...s, doc])} />
    </div>
  );
}
