import { notFound } from "next/navigation";
import { RECIPES } from "@/core/recipes";
import { PortalForm } from "./PortalForm";

export const metadata = { title: "Jan Seva Practice Portal" };

export function generateStaticParams() {
  return RECIPES.map((r) => ({ form: r.portalPath.split("/").pop()! }));
}

export default async function PortalPage({ params, searchParams }: { params: Promise<{ form: string }>; searchParams: Promise<{ embed?: string }> }) {
  const { form } = await params;
  const { embed } = await searchParams;
  const recipe = RECIPES.find((r) => r.portalPath === `/portal/${form}`);
  if (!recipe) notFound();
  return <PortalForm recipe={recipe} embedded={embed === "1"} />;
}
