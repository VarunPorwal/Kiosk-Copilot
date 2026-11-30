import { AppShell } from "@/components/app/AppShell";
import { LockGate } from "@/components/app/LockGate";

export const metadata = { title: "Counter · Kiosk Copilot" };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <LockGate>
      <AppShell>{children}</AppShell>
    </LockGate>
  );
}
