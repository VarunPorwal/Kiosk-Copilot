import { ApplicantPage } from "./ApplicantPage";

export const metadata = { title: "कतार · Kiosk Copilot" };

export default async function Page({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  return <ApplicantPage shopId={shopId} />;
}
