import { cn } from "@/lib/cn";

export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" fill="var(--brand)" />
      <rect x="26" y="14" width="12" height="22" rx="6" fill="var(--paper)" />
      <path d="M19 31a13 13 0 0 0 26 0" fill="none" stroke="var(--paper)" strokeWidth="4" strokeLinecap="round" />
      <path d="M32 44v6" stroke="var(--voice)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight">Kiosk Copilot</span>
    </span>
  );
}
