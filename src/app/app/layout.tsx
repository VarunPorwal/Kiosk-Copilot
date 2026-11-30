import { AppShell } from "@/components/app/AppShell";

export const metadata = { title: "Counter · Kiosk Copilot" };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
