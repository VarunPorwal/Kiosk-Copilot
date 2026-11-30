import { z } from "zod";
import { addDraft, listDrafts, removeDraft } from "@/server/queue";
import { extractFields, allowedFor } from "@/core/extractor/hinglish";
import { getRecipe } from "@/core/recipes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  recipeId: z.string(),
  transcript: z.string().min(1).max(4000),
  fields: z.record(z.string(), z.object({ value: z.string().max(200), confidence: z.number() })).optional(),
  language: z.string().max(10).optional(),
});

const SHOP = /^[a-z0-9-]{3,40}$/;

export async function GET(_req: Request, { params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  if (!SHOP.test(shopId)) return Response.json({ message: "Bad shop id" }, { status: 400 });
  return Response.json({ drafts: listDrafts(shopId) });
}

export async function POST(req: Request, { params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  if (!SHOP.test(shopId)) return Response.json({ message: "Bad shop id" }, { status: 400 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ message: "Invalid draft" }, { status: 400 });
  const recipe = getRecipe(parsed.data.recipeId);
  if (!recipe) return Response.json({ message: "Unknown service" }, { status: 400 });
  const fields = parsed.data.fields ?? extractFields(parsed.data.transcript, { allowed: allowedFor(recipe), lang: parsed.data.language }).fields;
  const draft = addDraft({ shopId, recipeId: recipe.id, transcript: parsed.data.transcript, fields, language: parsed.data.language });
  return Response.json({ token: draft.token, id: draft.id });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  const id = new URL(req.url).searchParams.get("id");
  if (id) removeDraft(shopId, id);
  return Response.json({ ok: true });
}
