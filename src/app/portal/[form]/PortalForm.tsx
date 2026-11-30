"use client";
/**
 * Practice form: a neutral, modern application form used to show the fill
 * engine on a real, framework-controlled form. It is NOT a government site and
 * carries no government names, emblems or logos.
 *
 * Contract with the fill engine and tests (keep): element ids from recipe
 * selectors, radio `name`s, `data-field-row`, `data-human-only`, `#captcha`,
 * `#submit`, and the `kc-portal-submitted` postMessage.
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
    <svg width="148" height="44" viewBox="0 0 148 44" aria-label="captcha image" className="shrink-0 rounded-xl border border-line bg-surface-2">
      {[...Array(5)].map((_, i) => (
        <path key={i} d={`M${(i * 31) % 148} ${8 + ((i * 9) % 30)} Q 74 ${(i * 17) % 44} ${148 - ((i * 23) % 148)} ${12 + ((i * 13) % 26)}`} stroke="var(--line-strong)" strokeWidth="1.2" fill="none" />
      ))}
      {text.split("").map((c, i) => (
        <text key={i} x={18 + i * 24} y={30 + ((i % 2) * 4 - 2)} fontSize="21" fontFamily="ui-monospace, monospace" fontWeight="700" fill="var(--ink)" transform={`rotate(${(i % 3) * 7 - 7} ${18 + i * 24} 26)`}>
          {c}
        </text>
      ))}
    </svg>
  );
}

const GROUP_META: Record<FieldDef["group"], { title: string; hint: string }> = {
  personal: { title: "Applicant", hint: "As printed on Aadhaar" },
  address: { title: "Address", hint: "Where the applicant lives" },
  education: { title: "Education", hint: "Current course and last exam" },
  income: { title: "Income", hint: "Total yearly family income" },
  bank: { title: "Bank account", hint: "Benefit is paid here" },
};

const inputCls =
  "h-11 w-full rounded-xl border border-line-strong bg-surface px-3.5 text-[14.5px] text-ink shadow-[inset_0_1px_0_rgba(26,23,20,0.02)] outline-none transition-[border-color,box-shadow] placeholder:text-ink-faint focus:border-brand focus:shadow-[0_0_0_4px_var(--brand-soft)]";

function Check() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PortalForm({ recipe }: { recipe: Recipe }) {
  // Read ?embed=1 in the browser so the page stays fully static (instant load).
  const [embedded, setEmbedded] = useState(true);
  useEffect(() => setEmbedded(new URLSearchParams(window.location.search).get("embed") === "1"), []);
  const [values, setValues] = useState<Record<string, string>>({});
  const [captcha, setCaptcha] = useState("     ");
  useEffect(() => setCaptcha(makeCaptcha()), []);
  const [captchaInput, setCaptchaInput] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const groups = useMemo(() => {
    const order: FieldDef["group"][] = ["personal", "address", "education", "income", "bank"];
    return order.map((g) => ({ g, ...GROUP_META[g], fields: recipe.fields.filter((f) => f.group === g) })).filter((x) => x.fields.length);
  }, [recipe]);

  const required = recipe.fields.filter((f) => f.required);
  const done = required.filter((f) => values[f.key]).length;
  const pct = required.length ? Math.round((done / required.length) * 100) : 0;

  const set = (k: string, v: string) => setValues((s) => ({ ...s, [k]: v }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const missing = recipe.fields.filter((f) => f.required && !values[f.key]);
    if (missing.length) {
      setError(`Please complete: ${missing.map((m) => m.label.en).join(", ")}`);
      return;
    }
    if (captchaInput.trim().toUpperCase() !== captcha) {
      setError("The captcha doesn't match. Please try again.");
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
      <div className="grid min-h-full place-items-center bg-paper p-6">
        <div className="w-full max-w-md rounded-[24px] border border-line bg-surface p-8 text-center shadow-float">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-ok-soft text-ok">
            <svg viewBox="0 0 24 24" className="size-7" aria-hidden>
              <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2 className="mt-4 font-display text-[34px]">Application submitted</h2>
          <p className="mt-2 text-[14px] text-ink-muted">Application number</p>
          <p className="mt-1 font-mono text-[17px] font-semibold tracking-wide">{submitted}</p>
          <p className="mt-4 text-[12px] text-ink-faint">Practice form — no real application was filed.</p>
          <button
            className="mt-6 h-11 rounded-full bg-ink px-6 text-[14px] font-medium text-paper hover:opacity-90"
            onClick={() => {
              setSubmitted(null);
              setValues({});
              setCaptchaInput("");
              setCaptcha(makeCaptcha());
            }}
          >
            Start a new application
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-paper text-ink">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-line bg-paper/85 backdrop-blur">
        <div className={embedded ? "px-6 py-4" : "mx-auto max-w-3xl px-6 py-5"}>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
              <span className="size-1.5 rounded-full bg-voice" /> Practice form · demo
            </span>
            <span className="ml-auto text-[12px] tabular-nums text-ink-muted">
              {done} of {required.length} complete
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-4">
            <h1 className="font-display text-[30px] leading-none">
              {recipe.title.en} <span className="hindi text-[18px] text-ink-muted" style={{ fontFamily: "var(--font-hindi)" }}>{recipe.title.hi}</span>
            </h1>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-line" aria-hidden>
            <div className="h-full rounded-full bg-ok transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </header>

      <form onSubmit={submit} className={embedded ? "space-y-4 px-6 py-5" : "mx-auto max-w-3xl space-y-4 px-6 py-6"} autoComplete="off" noValidate>
        {groups.map(({ g, title, hint, fields }, gi) => (
          <section key={g} className="rounded-[20px] border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(26,23,20,0.03)]">
            <div className="mb-4 flex items-baseline gap-3">
              <span className="grid size-6 place-items-center rounded-full bg-surface-2 text-[11.5px] font-semibold tabular-nums text-ink-muted">{gi + 1}</span>
              <h2 className="text-[15px] font-semibold">{title}</h2>
              <span className="text-[12.5px] text-ink-faint">{hint}</span>
            </div>
            <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
              {fields.map((f) => {
                const id = idFromSelector(f.selector);
                const filled = !!values[f.key];
                return (
                  <div key={f.key} data-field-row={f.key} className="kc-row -m-1.5 rounded-2xl p-1.5">
                    <label htmlFor={f.type === "radio" ? undefined : id} className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-medium text-ink-muted">
                      {f.label.en}
                      {f.required && <span className="text-voice">*</span>}
                      {filled && (
                        <span className="ml-auto text-ok" aria-label="Filled">
                          <Check />
                        </span>
                      )}
                    </label>
                    {f.type === "radio" ? (
                      <div className="flex gap-2" role="radiogroup" aria-label={f.label.en}>
                        {f.options!.map((o) => {
                          const on = values[f.key] === o.value;
                          return (
                            <label
                              key={o.value}
                              className={`relative flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border text-[13.5px] transition-colors ${on ? "border-ink bg-ink font-medium text-paper" : "border-line-strong bg-surface text-ink hover:border-ink-faint"}`}
                            >
                              <input type="radio" className="sr-only" name={nameFromSelector(f.selector)} value={o.value} checked={on} onChange={() => set(f.key, o.value)} />
                              {o.label}
                            </label>
                          );
                        })}
                      </div>
                    ) : f.type === "select" ? (
                      <div className="relative">
                        <select id={id} value={values[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} className={`${inputCls} appearance-none pr-9`}>
                          <option value="">Select…</option>
                          {f.options!.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        <svg viewBox="0 0 16 16" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden>
                          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    ) : (
                      <input
                        id={id}
                        type="text"
                        inputMode={f.type === "number" || f.type === "tel" ? "numeric" : undefined}
                        placeholder={f.type === "date" ? "DD/MM/YYYY" : ""}
                        value={values[f.key] ?? ""}
                        onChange={(e) => set(f.key, e.target.value)}
                        className={inputCls}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        <section className="rounded-[20px] border border-line bg-surface p-5">
          <div className="mb-4 flex items-baseline gap-3">
            <span className="grid size-6 place-items-center rounded-full bg-surface-2 text-[11.5px] font-semibold tabular-nums text-ink-muted">{groups.length + 1}</span>
            <h2 className="text-[15px] font-semibold">Documents</h2>
            <span className="text-[12.5px] text-ink-faint">Uploaded by the operator</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {recipe.documents.map((d) => (
              <label key={d.id} className="group flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line-strong px-3.5 py-3 transition-colors hover:border-ink-faint hover:bg-surface-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-ink-muted group-hover:bg-surface">
                  <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
                    <path d="M8 10.5V3m0 0L5 6m3-3l3 3M3 11.5v1A1.5 1.5 0 004.5 14h7a1.5 1.5 0 001.5-1.5v-1" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="text-[13.5px]">{d.label.en}</span>
                <input type="file" accept="image/*,application/pdf" className="sr-only" />
                <span className="ml-auto text-[12px] text-ink-faint">Upload</span>
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-[20px] border border-line bg-surface p-5" data-human-only>
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <label htmlFor="captcha" className="mb-1.5 block text-[12.5px] font-medium text-ink-muted">
                Type the characters <span className="text-voice">*</span>
              </label>
              <div className="flex items-center gap-2.5">
                <Captcha text={captcha} />
                <input id="captcha" value={captchaInput} onChange={(e) => setCaptchaInput(e.target.value)} className={`${inputCls} w-32 font-mono uppercase tracking-[0.2em]`} aria-label="Captcha" />
                <button type="button" onClick={() => setCaptcha(makeCaptcha())} className="grid size-11 place-items-center rounded-xl text-ink-muted hover:bg-surface-2 hover:text-ink" aria-label="New captcha">
                  <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
                    <path d="M13 8a5 5 0 11-1.6-3.7M13 3v2.5h-2.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
            <button type="submit" id="submit" className="ml-auto h-11 rounded-full bg-ink px-7 text-[14.5px] font-medium text-paper shadow-sm transition-opacity hover:opacity-90">
              Submit application
            </button>
          </div>
          {error && <p className="mt-4 rounded-xl bg-bad-soft px-3.5 py-2.5 text-[13px] text-bad">{error}</p>}
          <p className="mt-3 text-[11.5px] text-ink-faint">
            Demo captcha — type “{captcha}”. Captcha, OTP and Submit always stay with the operator.
          </p>
        </section>
      </form>
    </div>
  );
}
