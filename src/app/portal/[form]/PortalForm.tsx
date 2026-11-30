"use client";
/**
 * Practice Portal: a deliberately generic state-portal style form used to show
 * the fill engine on a real, framework-controlled form. It is NOT a government
 * site and carries no government names, emblems or logos.
 */
import { useEffect, useMemo, useState } from "react";
import type { FieldDef, Recipe } from "@/core/types";

function idFromSelector(sel: string) {
  return sel.startsWith("#") ? sel.slice(1) : sel;
}
function nameFromSelector(sel: string) {
  return sel.match(/name=([a-z_]+)/)?.[1] ?? sel;
}

function makeCaptcha() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function Captcha({ text }: { text: string }) {
  return (
    <svg width="132" height="40" viewBox="0 0 132 40" aria-label="captcha image" className="rounded border border-[#c9d3e3] bg-[#eef2f8]">
      {[...Array(6)].map((_, i) => (
        <line key={i} x1={(i * 23) % 132} y1={(i * 13) % 40} x2={(i * 41 + 60) % 132} y2={(i * 29 + 20) % 40} stroke="#9fb0c9" strokeWidth="1" />
      ))}
      {text.split("").map((c, i) => (
        <text key={i} x={14 + i * 22} y={27 + ((i % 2) * 4 - 2)} fontSize="20" fontFamily="monospace" fontWeight="700" fill="#2d3e5c" transform={`rotate(${(i % 3) * 6 - 6} ${14 + i * 22} 24)`}>
          {c}
        </text>
      ))}
    </svg>
  );
}

export function PortalForm({ recipe, embedded }: { recipe: Recipe; embedded: boolean }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [captcha, setCaptcha] = useState("     ");
  useEffect(() => setCaptcha(makeCaptcha()), []);
  const [captchaInput, setCaptchaInput] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const groups = useMemo(() => {
    const order: FieldDef["group"][] = ["personal", "address", "education", "income", "bank"];
    const titles: Record<FieldDef["group"], string> = {
      personal: "1. Applicant details",
      address: "2. Address",
      education: "3. Education",
      income: "4. Income",
      bank: "5. Bank details (DBT)",
    };
    return order
      .map((g) => ({ g, title: titles[g], fields: recipe.fields.filter((f) => f.group === g) }))
      .filter((x) => x.fields.length);
  }, [recipe]);

  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const missing = recipe.fields.filter((f) => f.required && !values[f.key]);
    if (missing.length) {
      setError(`Please fill: ${missing.map((m) => m.label.en).join(", ")}`);
      return;
    }
    if (captchaInput.trim().toUpperCase() !== captcha) {
      setError("Captcha does not match. Please try again.");
      setCaptcha(makeCaptcha());
      setCaptchaInput("");
      return;
    }
    const num = `PRAC/${new Date().getFullYear()}/${String(Math.floor(100000 + Math.random() * 899999))}`;
    setSubmitted(num);
    window.parent?.postMessage({ type: "kc-portal-submitted", appNumber: num, recipeId: recipe.id }, window.location.origin);
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="rounded border border-[#9bd3ae] bg-[#eefaf2] p-6 text-[#1c4a2c]">
          <h2 className="text-lg font-bold">Application submitted successfully</h2>
          <p className="mt-2 text-sm">
            Application number: <b className="font-mono">{submitted}</b>
          </p>
          <p className="mt-1 text-xs text-[#3c6b4d]">Practice portal — no real application was filed.</p>
          <button className="mt-4 rounded bg-[#1d4f91] px-4 py-2 text-sm font-semibold text-white" onClick={() => { setSubmitted(null); setValues({}); setCaptchaInput(""); setCaptcha(makeCaptcha()); }}>
            New application
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#f3f5f9] font-[Arial,Helvetica,sans-serif] text-[#1f2a3d]" style={{ fontSize: 13 }}>
      <header className="bg-[#1d4f91] px-5 py-3 text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[15px] font-bold tracking-wide">Jan Seva Practice Portal</div>
            <div className="text-[11px] opacity-80">Online Services · Citizen Application</div>
          </div>
          <div className="rounded bg-[#ffd166] px-2 py-0.5 text-[10px] font-bold uppercase text-[#4a3500]">Practice portal · not a government site</div>
        </div>
      </header>
      <div className="border-b border-[#d5dcea] bg-white px-5 py-2 text-[12px] text-[#4b5a75]">
        Home &rsaquo; Services &rsaquo; <b>{recipe.title.en}</b>
      </div>

      <form onSubmit={submit} className={embedded ? "p-4" : "mx-auto max-w-3xl p-5"} autoComplete="off" noValidate>
        <h1 className="mb-3 text-[16px] font-bold text-[#1d4f91]">
          {recipe.title.en} — Application Form <span className="hindi font-normal text-[#4b5a75]">({recipe.title.hi})</span>
        </h1>

        {groups.map(({ g, title, fields }) => (
          <fieldset key={g} className="mb-4 rounded border border-[#d5dcea] bg-white">
            <legend className="mx-3 px-1 text-[12px] font-bold text-[#1d4f91]">{title}</legend>
            <div className="grid grid-cols-1 gap-x-4 gap-y-3 p-3 md:grid-cols-2">
              {fields.map((f) => {
                const id = idFromSelector(f.selector);
                return (
                  <div key={f.key} data-field-row={f.key} className="rounded px-1 py-0.5">
                    <label htmlFor={id} className="mb-1 block text-[12px] font-semibold">
                      {f.label.en} {f.required && <span className="text-[#c0392b]">*</span>}
                    </label>
                    {f.type === "radio" ? (
                      <div className="flex gap-4 py-1">
                        {f.options!.map((o) => (
                          <label key={o.value} className="flex items-center gap-1.5">
                            <input type="radio" name={nameFromSelector(f.selector)} value={o.value} checked={values[f.key] === o.value} onChange={() => set(f.key, o.value)} />
                            {o.label}
                          </label>
                        ))}
                      </div>
                    ) : f.type === "select" ? (
                      <select id={id} value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} className="h-8 w-full rounded border border-[#b9c4d8] bg-white px-2">
                        <option value="">-- Select --</option>
                        {f.options!.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={id}
                        type="text"
                        inputMode={f.type === "number" || f.type === "tel" ? "numeric" : undefined}
                        placeholder={f.type === "date" ? "DD/MM/YYYY" : ""}
                        value={values[f.key] ?? ""}
                        onChange={(e) => set(f.key, e.target.value)}
                        className="h-8 w-full rounded border border-[#b9c4d8] bg-white px-2 outline-none focus:border-[#1d4f91] focus:ring-2 focus:ring-[#1d4f91]/20"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}

        <fieldset className="mb-4 rounded border border-[#d5dcea] bg-white">
          <legend className="mx-3 px-1 text-[12px] font-bold text-[#1d4f91]">Documents (upload by operator)</legend>
          <div className="grid grid-cols-1 gap-2 p-3 md:grid-cols-2">
            {recipe.documents.map((d) => (
              <label key={d.id} className="flex items-center justify-between gap-2 rounded border border-dashed border-[#b9c4d8] px-2 py-1.5">
                <span>{d.label.en}</span>
                <input type="file" accept="image/*,application/pdf" className="max-w-[170px] text-[11px]" />
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-end gap-3 rounded border border-[#d5dcea] bg-white p-3" data-human-only>
          <div>
            <label className="mb-1 block text-[12px] font-semibold">Enter captcha *</label>
            <div className="flex items-center gap-2">
              <Captcha text={captcha} />
              <input id="captcha" value={captchaInput} onChange={(e) => setCaptchaInput(e.target.value)} className="h-8 w-28 rounded border border-[#b9c4d8] px-2 uppercase" aria-label="Captcha" />
              <button type="button" onClick={() => setCaptcha(makeCaptcha())} className="text-[11px] text-[#1d4f91] underline">
                Refresh
              </button>
            </div>
          </div>
          <button type="submit" id="submit" className="ml-auto h-9 rounded bg-[#1d8a4f] px-6 text-[13px] font-bold text-white hover:bg-[#177443]">
            Submit Application
          </button>
        </div>
        {error && <p className="mt-2 rounded border border-[#e3a1a1] bg-[#fdeeee] px-3 py-2 text-[12px] text-[#8a1f1f]">{error}</p>}
        <p className="mt-3 text-[11px] text-[#6b7891]">Captcha: type the characters shown — try &quot;{captcha}&quot;.</p>
      </form>
    </div>
  );
}
