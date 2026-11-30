"use client";
/**
 * Local-first encrypted vault (IndexedDB via Dexie).
 *
 * Citizen data never leaves the operator's PC. Every record's payload is
 * encrypted with AES-GCM using a device key that is generated in the browser,
 * stored as a NON-EXTRACTABLE CryptoKey, and therefore cannot be read out of
 * the browser even by page scripts. Only a few search tokens stay in clear.
 */
import Dexie, { type Table } from "dexie";
import type { FieldMap, GuardResult } from "@/core/types";

interface Encrypted {
  iv: Uint8Array;
  data: ArrayBuffer;
}

interface Row {
  id: string;
  updatedAt: number;
  blob: Encrypted;
}

export interface HouseholdRow extends Row {
  search: string; // lower-case tokens: names, village, mobile
}
export interface MemberRow extends Row {
  householdId: string;
  search: string;
}
export interface ApplicationRow extends Row {
  memberId: string;
  recipeId: string;
  status: AppStatus;
  createdAt: number;
}
export interface EventRow {
  id?: number;
  type: string;
  at: number;
  meta: Record<string, string | number | boolean>;
}
export interface KeyRow {
  id: string;
  key: CryptoKey;
}
export interface VocabRow {
  word: string;
  addedAt: number;
  uses: number;
}

export type AppStatus = "submitted" | "review" | "approved" | "rejected" | "docs";

export interface Household {
  id: string;
  label: string;
  village: string;
  district: string;
  mobile: string;
  consentAt: number;
  retainUntil: number;
  createdAt: number;
}

export interface Member {
  id: string;
  householdId: string;
  relation: string;
  name: string;
  nameHi?: string;
  fields: FieldMap;
  documents: string[];
  createdAt: number;
}

export interface Application {
  id: string;
  memberId: string;
  memberName: string;
  recipeId: string;
  fields: FieldMap;
  guard: GuardResult;
  overrides: string[];
  appNumber: string;
  status: AppStatus;
  statusHistory: { status: AppStatus; at: number }[];
  seconds: number;
  createdAt: number;
  demo?: boolean;
  /** Proof the applicant confirmed the read-back by voice (encrypted with the rest of the record). */
  confirmation?: StoredConfirmation;
}

export interface StoredConfirmation {
  at: number;
  lang: string;
  transcript: string;
  readbackText: string;
  /** SHA-256 hex of readbackText. */
  readbackHash: string;
  /** Recorded confirmation audio, base64, with its MIME type. */
  audio?: { mime: string; base64: string };
}

/** Blob → base64 (for storing small recordings inside the encrypted record). */
export async function blobToBase64(b: Blob): Promise<string> {
  const bytes = new Uint8Array(await b.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Stored confirmation audio → playable object URL (caller revokes). */
export function confirmationAudioUrl(c: StoredConfirmation | undefined): string | null {
  if (!c?.audio) return null;
  const bin = atob(c.audio.base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: c.audio.mime }));
}

/** SHA-256 hex of a string. */
export async function sha256Hex(text: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, "0")).join("");
}

class KioskDB extends Dexie {
  households!: Table<HouseholdRow, string>;
  members!: Table<MemberRow, string>;
  applications!: Table<ApplicationRow, string>;
  events!: Table<EventRow, number>;
  keys!: Table<KeyRow, string>;
  vocab!: Table<VocabRow, string>;

  constructor() {
    super("kiosk-copilot");
    this.version(1).stores({
      households: "id, updatedAt",
      members: "id, householdId, updatedAt",
      applications: "id, memberId, recipeId, status, createdAt",
      events: "++id, type, at",
      keys: "id",
      vocab: "word",
    });
  }
}

let _db: KioskDB | null = null;
export function db(): KioskDB {
  if (!_db) _db = new KioskDB();
  return _db;
}

let keyPromise: Promise<CryptoKey> | null = null;
function deviceKey(): Promise<CryptoKey> {
  if (!keyPromise) {
    keyPromise = (async () => {
      const existing = await db().keys.get("device");
      if (existing) return existing.key;
      const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
      await db().keys.put({ id: "device", key });
      return key;
    })();
  }
  return keyPromise;
}

async function seal(obj: unknown): Promise<Encrypted> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await deviceKey(), new TextEncoder().encode(JSON.stringify(obj)));
  return { iv, data };
}

async function open<T>(e: Encrypted): Promise<T> {
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: e.iv as Uint8Array<ArrayBuffer> }, await deviceKey(), e.data);
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}

const uid = () => crypto.randomUUID();
const tokens = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" ").toLowerCase();

// ---------- households & members ----------

export async function saveHousehold(h: Omit<Household, "id" | "createdAt"> & { id?: string; createdAt?: number }): Promise<Household> {
  const full: Household = { ...h, id: h.id ?? uid(), createdAt: h.createdAt ?? Date.now() };
  await db().households.put({ id: full.id, updatedAt: Date.now(), search: tokens(full.label, full.village, full.district, full.mobile), blob: await seal(full) });
  return full;
}

export async function saveMember(m: Omit<Member, "id" | "createdAt"> & { id?: string; createdAt?: number }): Promise<Member> {
  const full: Member = { ...m, id: m.id ?? uid(), createdAt: m.createdAt ?? Date.now() };
  await db().members.put({
    id: full.id,
    householdId: full.householdId,
    updatedAt: Date.now(),
    search: tokens(full.name, full.nameHi, full.fields.village?.value, full.fields.district?.value, full.fields.mobile?.value, full.fields.fatherName?.value),
    blob: await seal(full),
  });
  return full;
}

export async function getMember(id: string): Promise<Member | undefined> {
  const r = await db().members.get(id);
  return r ? open<Member>(r.blob) : undefined;
}

export async function listHouseholds(): Promise<(Household & { members: Member[] })[]> {
  const [hs, ms] = await Promise.all([db().households.orderBy("updatedAt").reverse().toArray(), db().members.toArray()]);
  const members = await Promise.all(ms.map((m) => open<Member>(m.blob)));
  const out = await Promise.all(hs.map(async (h) => ({ ...(await open<Household>(h.blob)), members: members.filter((m) => m.householdId === h.id) })));
  return out;
}

/** Fuzzy search on clear-text tokens: "Ramesh Kumar Sehore wale" works. */
export async function searchMembers(query: string): Promise<Member[]> {
  const words = query.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w.length > 1 && !["wale", "wala", "wali", "ke", "ki", "ka", "se"].includes(w));
  if (!words.length) return [];
  const [ms, hs] = await Promise.all([db().members.toArray(), db().households.toArray()]);
  const hSearch = new Map(hs.map((h) => [h.id, h.search]));
  const scored = ms
    .map((m) => {
      const hay = `${m.search} ${hSearch.get(m.householdId) ?? ""}`;
      const score = words.reduce((s, w) => s + (hay.includes(w) ? 1 : hay.split(" ").some((t) => t.startsWith(w.slice(0, 4))) ? 0.5 : 0), 0);
      return { m, score };
    })
    .filter((x) => x.score >= Math.min(1, words.length * 0.5))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  return Promise.all(scored.map((x) => open<Member>(x.m.blob)));
}

// ---------- applications ----------

export async function saveApplication(a: Omit<Application, "id"> & { id?: string }): Promise<Application> {
  const full: Application = { ...a, id: a.id ?? uid() };
  await db().applications.put({ id: full.id, memberId: full.memberId, recipeId: full.recipeId, status: full.status, createdAt: full.createdAt, updatedAt: Date.now(), blob: await seal(full) });
  return full;
}

export async function listApplications(): Promise<Application[]> {
  const rows = await db().applications.orderBy("createdAt").reverse().toArray();
  return Promise.all(rows.map((r) => open<Application>(r.blob)));
}

export async function updateStatus(id: string, status: AppStatus) {
  const row = await db().applications.get(id);
  if (!row) return;
  const app = await open<Application>(row.blob);
  app.status = status;
  app.statusHistory = [...app.statusHistory, { status, at: Date.now() }];
  await saveApplication(app);
  await logEvent("status", { status });
}

// ---------- events, vocabulary ----------

export async function logEvent(type: string, meta: EventRow["meta"] = {}) {
  try {
    await db().events.add({ type, at: Date.now(), meta });
  } catch {}
}

export async function listEvents(since = 0): Promise<EventRow[]> {
  return db().events.where("at").above(since).toArray();
}

export async function listVocab(): Promise<VocabRow[]> {
  return db().vocab.orderBy("word").toArray();
}
export async function addVocab(word: string) {
  const w = word.trim();
  if (!w) return;
  await db().vocab.put({ word: w, addedAt: Date.now(), uses: 0 });
}
export async function removeVocab(word: string) {
  await db().vocab.delete(word);
}

export async function wipeAll() {
  await Promise.all([db().households.clear(), db().members.clear(), db().applications.clear(), db().events.clear(), db().vocab.clear()]);
}

export async function exportAll() {
  const [households, apps, vocab] = await Promise.all([listHouseholds(), listApplications(), listVocab()]);
  return { exportedAt: new Date().toISOString(), households, applications: apps, vocabulary: vocab.map((v) => v.word) };
}
