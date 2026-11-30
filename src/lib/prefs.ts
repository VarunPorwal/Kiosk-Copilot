"use client";
/**
 * Operator preferences (per browser). The PIN is never stored: only a salted
 * PBKDF2-SHA-256 hash, so the lock screen can verify it.
 */
export interface Prefs {
  onboarded: boolean;
  counterName: string;
  operatorName: string;
  pinSalt?: string;
  pinHash?: string;
  lockMinutes: number;
}

const KEY = "kc-prefs";
const DEFAULTS: Prefs = { onboarded: false, counterName: "", operatorName: "", lockMinutes: 10 };

export function getPrefs(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return DEFAULTS;
  }
}

export function setPrefs(patch: Partial<Prefs>): Prefs {
  const next = { ...getPrefs(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  return next;
}

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(pin: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as Uint8Array<ArrayBuffer>, iterations: 200_000 }, key, 256);
  return b64(new Uint8Array(bits));
}

export async function setPin(pin: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  setPrefs({ pinSalt: b64(salt), pinHash: await derive(pin, salt) });
}

export function clearPin() {
  setPrefs({ pinSalt: undefined, pinHash: undefined });
}

export async function checkPin(pin: string): Promise<boolean> {
  const p = getPrefs();
  if (!p.pinHash || !p.pinSalt) return true;
  return (await derive(pin, unb64(p.pinSalt))) === p.pinHash;
}

export function hasPin(): boolean {
  return !!getPrefs().pinHash;
}
