"use client";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartColumn, Clock, IndianRupee, ShieldCheck, Users } from "lucide-react";
import { listEvents, type EventRow } from "@/lib/db";
import { seedDemo } from "@/lib/seed";
import { RECIPES } from "@/core/recipes";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui";

const RULE_LABEL: Record<string, string> = {
  "name-passbook-match": "Passbook name ≠ Aadhaar",
  "ifsc-format": "Malformed IFSC",
  "income-limit": "Income over limit",
  "mobile-format": "Invalid mobile",
  "dob-full": "Birth year only",
  "pin-format": "Invalid PIN",
  "account-format": "Invalid account no.",
  "age-60": "Under age limit",
  "category-eligible": "Category not eligible",
};

const DAY = 864e5;

function Tile({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-[16px] border border-line bg-surface p-4">
      <div className="flex items-center gap-2 text-[12.5px] text-ink-muted">
        <span className="text-brand">{icon}</span>
        {label}
      </div>
      <div className="mt-2 font-display text-[40px] tabular-nums">{value}</div>
      {sub && <div className="mt-0.5 text-[12px] text-ink-muted">{sub}</div>}
    </div>
  );
}

function ChartCard({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[16px] border border-line bg-surface p-4">
      <p className="text-[14px] font-semibold">{title}</p>
      <p className="mb-3 text-[12px] text-ink-muted">{sub}</p>
      <div className="h-[240px]">{children}</div>
    </div>
  );
}

const tooltipStyle = {
  contentStyle: { background: "var(--surface)", border: "1px solid var(--line-strong)", borderRadius: 12, fontSize: 12, color: "var(--ink)" },
  labelStyle: { color: "var(--ink-muted)" },
  itemStyle: { color: "var(--ink)" },
  cursor: { fill: "var(--surface-2)" },
};
const axisProps = { stroke: "var(--ink-faint)", fontSize: 11, tickLine: false, axisLine: false } as const;

export default function ConsolePage() {
  const [events, setEvents] = useState<EventRow[] | null>(null);
  const load = () => listEvents(Date.now() - 30 * DAY).then(setEvents);
  useEffect(() => {
    void load();
  }, []);

  const data = useMemo(() => {
    const ev = events ?? [];
    const subs = ev.filter((e) => e.type === "submitted");
    const fixes = ev.filter((e) => e.type === "guard_fix");
    const today0 = new Date().setHours(0, 0, 0, 0);
    const days = Array.from({ length: 30 }, (_, i) => {
      const start = today0 - (29 - i) * DAY;
      const ds = subs.filter((e) => e.at >= start && e.at < start + DAY);
      const mins = ds.length ? ds.reduce((a, e) => a + Number(e.meta.seconds ?? 0), 0) / ds.length / 60 : null;
      return { day: new Date(start).toLocaleDateString("en-IN", { day: "numeric", month: "short" }), forms: ds.length, minutes: mins ? Math.round(mins * 10) / 10 : null, start };
    });
    const todayForms = subs.filter((e) => e.at >= today0).length;
    const recent = subs.filter((e) => e.at >= Date.now() - 7 * DAY);
    const avgMin = recent.length ? recent.reduce((a, e) => a + Number(e.meta.seconds ?? 0), 0) / recent.length / 60 : 0;
    const earnings = subs.filter((e) => e.at >= Date.now() - 30 * DAY).reduce((a, e) => a + Number(e.meta.fee ?? RECIPES.find((r) => r.id === e.meta.recipe)?.fee ?? 0), 0);
    const returning = subs.length ? Math.round((subs.filter((e) => e.meta.profile).length / subs.length) * 100) : 0;
    const byRule = Object.entries(
      fixes.reduce<Record<string, number>>((acc, e) => {
        const k = String(e.meta.rule);
        acc[k] = (acc[k] ?? 0) + 1;
        return acc;
      }, {}),
    )
      .map(([rule, count]) => ({ rule: RULE_LABEL[rule] ?? rule, count }))
      .sort((a, b) => b.count - a.count);
    const firstUse = days.findIndex((d, i) => i > 0 && d.minutes !== null && d.minutes < 4);
    return { days, todayForms, avgMin, earnings, returning, byRule, fixes: fixes.length, firstUse: firstUse > 0 ? days[firstUse].day : null };
  }, [events]);

  const empty = events !== null && !events.some((e) => e.type === "submitted");

  return (
    <div className="h-full overflow-y-auto pb-16 scrollbar-thin">
      <PageHeader hi="कमाई" en="Business console" sub="Your counter's last 30 days, computed from this PC. Numbers you can trust: every form, every fix, every rupee.">
        {!empty && events?.some((e) => e.meta?.demo) && <span className="rounded-full bg-surface-2 px-3 py-1 text-[12px] text-ink-muted">Includes synthetic demo history</span>}
      </PageHeader>

      {empty ? (
        <EmptyState icon={<ChartColumn size={22} />} title="No activity yet" body="Submit a form from the counter, or load 30 days of synthetic history to see the console.">
          <Button variant="primary" onClick={async () => { await seedDemo(); await load(); }}>
            Load demo history
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-4 px-8">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Tile icon={<ChartColumn size={15} />} label="Forms today" value={String(data.todayForms)} sub={`${data.days.reduce((a, d) => a + d.forms, 0)} in 30 days`} />
            <Tile icon={<Clock size={15} />} label="Avg time per form (7 days)" value={`${data.avgMin.toFixed(1)}m`} sub="from intake to Submit" />
            <Tile icon={<ShieldCheck size={15} />} label="Rejections prevented" value={String(data.fixes)} sub="issues fixed before Submit" />
            <Tile icon={<IndianRupee size={15} />} label="Earnings (30 days)" value={`₹${data.earnings.toLocaleString("en-IN")}`} sub={`${data.returning}% served from family profiles`} />
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            <ChartCard title="Forms per day" sub="Submitted applications, last 30 days">
              <ResponsiveContainer>
                <BarChart data={data.days} margin={{ left: -18, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="day" {...axisProps} interval={4} />
                  <YAxis {...axisProps} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} formatter={(v) => [v as number, "Forms"]} />
                  <Bar dataKey="forms" fill="var(--brand)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Minutes per form" sub="Average time at the counter per day — before and after Kiosk Copilot">
              <ResponsiveContainer>
                <LineChart data={data.days} margin={{ left: -18, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="day" {...axisProps} interval={4} />
                  <YAxis {...axisProps} unit="m" />
                  <Tooltip {...tooltipStyle} cursor={{ stroke: "var(--line-strong)" }} formatter={(v) => [`${v} min`, "Avg time"]} />
                  {data.firstUse && <ReferenceLine x={data.firstUse} stroke="var(--ink-faint)" strokeDasharray="4 4" label={{ value: "Copilot on", position: "insideTopRight", fill: "var(--ink-muted)", fontSize: 11 }} />}
                  <Line type="monotone" dataKey="minutes" stroke="var(--brand)" strokeWidth={2} dot={false} connectNulls activeDot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          <ChartCard title="What Rejection Guard caught" sub="Issues fixed before Submit, by reason — each one is a rejection and a second trip avoided">
            {data.byRule.length ? (
              <ResponsiveContainer>
                <BarChart data={data.byRule} layout="vertical" margin={{ left: 40, right: 24 }}>
                  <CartesianGrid horizontal={false} stroke="var(--line)" />
                  <XAxis type="number" {...axisProps} allowDecimals={false} />
                  <YAxis type="category" dataKey="rule" {...axisProps} width={150} />
                  <Tooltip {...tooltipStyle} formatter={(v) => [v as number, "Fixed"]} />
                  <Bar dataKey="count" fill="var(--brand)" radius={[0, 4, 4, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-[13px] text-ink-muted">
                <span className="flex items-center gap-2">
                  <Users size={15} /> No fixes recorded yet
                </span>
              </div>
            )}
          </ChartCard>
        </div>
      )}
    </div>
  );
}
