/**
 * In-memory queue of applicant pre-fill drafts per shop. Drafts expire after
 * two hours and are capped per shop. Operators subscribe via SSE.
 */
import "server-only";

export interface QueueDraft {
  id: string;
  token: number;
  shopId: string;
  recipeId: string;
  transcript: string;
  language?: string;
  fields: Record<string, { value: string; confidence: number }>;
  createdAt: number;
}

type Listener = (d: QueueDraft) => void;

const TTL = 2 * 60 * 60 * 1000;
const MAX_PER_SHOP = 50;

interface Store {
  drafts: Map<string, QueueDraft[]>;
  listeners: Map<string, Set<Listener>>;
  tokens: Map<string, number>;
}
const g = globalThis as unknown as { __kcQueue?: Store };
const store: Store = (g.__kcQueue ??= { drafts: new Map(), listeners: new Map(), tokens: new Map() });

function prune(shopId: string) {
  const now = Date.now();
  const list = (store.drafts.get(shopId) ?? []).filter((d) => now - d.createdAt < TTL).slice(-MAX_PER_SHOP);
  store.drafts.set(shopId, list);
  return list;
}

export function listDrafts(shopId: string): QueueDraft[] {
  return prune(shopId);
}

export function addDraft(d: Omit<QueueDraft, "id" | "token" | "createdAt">): QueueDraft {
  const token = (store.tokens.get(d.shopId) ?? 0) + 1;
  store.tokens.set(d.shopId, token);
  const draft: QueueDraft = { ...d, id: crypto.randomUUID(), token, createdAt: Date.now() };
  const list = prune(d.shopId);
  list.push(draft);
  store.drafts.set(d.shopId, list);
  store.listeners.get(d.shopId)?.forEach((l) => l(draft));
  return draft;
}

export function removeDraft(shopId: string, id: string) {
  store.drafts.set(shopId, prune(shopId).filter((d) => d.id !== id));
}

export function subscribe(shopId: string, l: Listener): () => void {
  const set = store.listeners.get(shopId) ?? new Set();
  set.add(l);
  store.listeners.set(shopId, set);
  return () => set.delete(l);
}
