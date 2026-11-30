/**
 * Portal Fill Engine: writes values into a live form the way a person typing
 * would, so framework-controlled inputs (React, Angular) accept them.
 * Captcha, OTP, uploads, payment and Submit are never touched.
 */
import type { FieldDef, Recipe } from "../types";
import { toTitleCase } from "../text/transliterate";

export interface FillReport {
  filled: string[];
  skipped: string[];
  failed: { key: string; value: string; reason: string }[];
}

export function formatForPortal(def: FieldDef, value: string): string {
  let v = value;
  if (def.type === "date" && def.format === "DD/MM/YYYY") {
    const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) v = `${m[3]}/${m[2]}/${m[1]}`;
  }
  if (def.transform === "upper") v = v.toUpperCase();
  if (def.transform === "title") v = toTitleCase(v);
  return v;
}

function setNativeValue(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, value: string) {
  const proto = Object.getPrototypeOf(el);
  const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.dispatchEvent(new Event("blur", { bubbles: true }));
}

function fillSelect(el: HTMLSelectElement, value: string): boolean {
  const v = value.toLowerCase();
  const opts = Array.from(el.options);
  const hit =
    opts.find((o) => o.value.toLowerCase() === v) ??
    opts.find((o) => o.text.toLowerCase() === v) ??
    opts.find((o) => o.text.toLowerCase().startsWith(v) || v.startsWith(o.text.toLowerCase()));
  if (!hit) return false;
  setNativeValue(el, hit.value);
  return true;
}

function fillRadio(doc: Document, selector: string, value: string): boolean {
  const radios = Array.from(doc.querySelectorAll<HTMLInputElement>(selector));
  const hit = radios.find((r) => r.value.toLowerCase() === value.toLowerCase());
  if (!hit) return false;
  hit.click();
  hit.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface FillOptions {
  /** Delay between fields so the fill is visible (ms). 0 for instant. */
  stagger?: number;
  onField?: (key: string, ok: boolean, index: number) => void;
}

export async function fillForm(doc: Document, recipe: Recipe, values: Record<string, string>, opts: FillOptions = {}): Promise<FillReport> {
  const report: FillReport = { filled: [], skipped: [], failed: [] };
  let i = 0;
  for (const def of recipe.fields) {
    const raw = values[def.key];
    if (!raw) {
      report.skipped.push(def.key);
      continue;
    }
    const value = formatForPortal(def, raw);
    let ok = false;
    let reason = "Field not found on the page";
    try {
      if (def.type === "radio") {
        ok = fillRadio(doc, def.selector, value);
        reason = "No matching option";
      } else {
        const el = doc.querySelector<HTMLInputElement | HTMLSelectElement>(def.selector);
        if (el instanceof (doc.defaultView?.HTMLSelectElement ?? HTMLSelectElement)) {
          ok = fillSelect(el as HTMLSelectElement, value);
          reason = "No matching option";
        } else if (el) {
          el.focus?.();
          setNativeValue(el, value);
          ok = true;
        }
      }
    } catch (e) {
      reason = e instanceof Error ? e.message : "Unknown error";
    }
    if (ok) report.filled.push(def.key);
    else report.failed.push({ key: def.key, value, reason });
    opts.onField?.(def.key, ok, i++);
    if (opts.stagger) await sleep(opts.stagger);
  }
  return report;
}
