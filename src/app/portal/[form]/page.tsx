import { notFound } from "next/navigation";
import { RECIPES } from "@/core/recipes";
import { PortalForm } from "./PortalForm";

export const metadata = { title: "Jan Seva Practice Portal" };

export function generateStaticParams() {
  return RECIPES.map((r) => ({ form: r.portalPath.split("/").pop()! }));
}

export const dynamic = "force-static";
export const dynamicParams = false;

export default async function PortalPage({ params }: { params: Promise<{ form: string }> }) {
  const { form } = await params;
  const recipe = RECIPES.find((r) => r.portalPath === `/portal/${form}`);
  if (!recipe) notFound();
  return <PortalForm recipe={recipe} />;
}
