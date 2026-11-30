"use client";
import { useEffect, useMemo, useState } from "react";
import { History, MessageCircle } from "lucide-react";
import { listApplications, updateStatus, type Application, type AppStatus } from "@/lib/db";
import { seedDemo } from "@/lib/seed";
import { getRecipe } from "@/core/recipes";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";

const STATUS: Record<AppStatus, { en: string; hi: string; cls: string }> = {
  submitted: { en: "Submitted", hi: "जमा", cls: "bg-brand-soft text-brand" },
  review: { en: "Under review", hi: "जाँच में", cls: "bg-warn-soft text-warn" },
  docs: { en: "Needs documents", hi: "दस्तावेज़ चाहिए", cls: "bg-voice-soft text-voice" },
  approved: { en: "Approved", hi: "स्वीकृत", cls: "bg-ok-soft text-ok" },
  rejected: { en: "Rejected", hi: "अस्वीकृत", cls: "bg-bad-soft text-bad" },
};

const FILTERS: ("all" | AppStatus)[] = ["all", "submitted", "review", "docs", "approved", "rejected"];

export default function TrackerPage() {
  const [apps, setApps] = useState<Application[] | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const load = () => listApplications().then(setApps);
  useEffect(() => {
    void load();
  }, []);

  const rows = useMemo(() => (apps ?? []).filter((a) => filter === "all" || a.status === filter), [apps, filter]);

  return (
    <div className="h-full overflow-y-auto pb-16 scrollbar-thin">
      <PageHeader hi="आवेदन" en="Tracker" sub="Every submitted application with its number and status. Share updates with the applicant on WhatsApp — fewer “mera form ka kya hua?” visits." />

      <div className="mb-4 flex flex-wrap gap-1.5 px-8">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={cn("rounded-full border px-3 py-1.5 text-[12.5px]", filter === f ? "border-ink bg-ink text-paper" : "border-line-strong bg-surface text-ink-muted hover:text-ink")}>
            {f === "all" ? `All · ${apps?.length ?? 0}` : `${STATUS[f].en} · ${apps?.filter((a) => a.status === f).length ?? 0}`}
          </button>
        ))}
      </div>

      {apps && apps.length === 0 && (
        <EmptyState icon={<History size={22} />} title="No applications yet" body="Applications appear here automatically when the operator clicks Submit on the portal.">
          <Button variant="primary" onClick={async () => { await seedDemo(); await load(); }}>
            Load demo history
          </Button>
        </EmptyState>
      )}

      {rows.length > 0 && (
        <div className="mx-8 overflow-hidden rounded-[16px] border border-line bg-surface">
          <table className="w-full text-left text-[13.5px]">
            <thead className="border-b border-line bg-surface-2 text-[12px] text-ink-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Applicant</th>
                <th className="px-4 py-2.5 font-medium">Service</th>
                <th className="px-4 py-2.5 font-medium">Application no.</th>
                <th className="px-4 py-2.5 font-medium">Date</th>
                <th className="px-4 py-2.5 font-medium">Time at counter</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 200).map((a) => {
                const r = getRecipe(a.recipeId);
                const mobile = a.fields.mobile?.value;
                const msg = `नमस्ते ${a.memberName} जी, आपके ${r?.title.hi ?? "आवेदन"} (संख्या ${a.appNumber}) की स्थिति: ${STATUS[a.status].hi}।`;
                return (
                  <tr key={a.id} className="border-b border-line last:border-0 hover:bg-paper">
                    <td className="px-4 py-2.5 font-medium">
                      {a.memberName}
                      {a.demo && <span className="ml-2 rounded bg-surface-2 px-1.5 text-[10px] text-ink-faint">demo</span>}
                    </td>
                    <td className="hindi px-4 py-2.5 text-ink-muted">{r?.title.hi}</td>
                    <td className="px-4 py-2.5 font-mono text-[12.5px]">{a.appNumber}</td>
                    <td className="px-4 py-2.5 text-ink-muted">{new Date(a.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</td>
                    <td className="px-4 py-2.5 tabular-nums text-ink-muted">
                      {Math.floor(a.seconds / 60)}m {a.seconds % 60}s
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        value={a.status}
                        onChange={async (e) => {
                          await updateStatus(a.id, e.target.value as AppStatus);
                          void load();
                        }}
                        className={cn("hindi h-7 rounded-full border-0 px-2.5 text-[12px] font-medium outline-none", STATUS[a.status].cls)}
                      >
                        {(Object.keys(STATUS) as AppStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {STATUS[s].hi} · {STATUS[s].en}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {mobile && (
                        <a href={`https://wa.me/91${mobile}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] text-ink-muted hover:bg-surface-2 hover:text-ink">
                          <MessageCircle size={14} /> Update
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
