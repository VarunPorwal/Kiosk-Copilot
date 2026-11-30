import { cn } from "@/lib/cn";

/** Voice bars resolving into a filled form line, with a vermilion cursor. */
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="18" fill="var(--ink)" />
      <rect x="12" y="25" width="5" height="14" rx="2.5" fill="var(--paper)" />
      <rect x="21" y="18" width="5" height="28" rx="2.5" fill="var(--paper)" />
      <rect x="30" y="27" width="5" height="10" rx="2.5" fill="var(--paper)" />
      <rect x="39" y="38" width="10" height="5" rx="2.5" fill="var(--paper)" opacity="0.55" />
      <rect x="50" y="20" width="4" height="23" rx="2" fill="var(--voice)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className="text-[15.5px] font-semibold tracking-[-0.02em]">
        Kiosk <span className="serif-em text-[18px] font-normal">Copilot</span>
      </span>
    </span>
  );
}
