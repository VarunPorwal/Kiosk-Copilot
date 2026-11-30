"use client";
import * as React from "react";
import * as RDialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Source } from "@/core/types";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "voice";
  size?: "sm" | "md" | "lg";
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button({ className, variant = "secondary", size = "md", ...props }, ref) {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 rounded-full font-medium transition-[background,color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
        size === "sm" && "h-8 px-3 text-[13px]",
        size === "md" && "h-10 px-4 text-[14px]",
        size === "lg" && "h-12 px-6 text-[15px]",
        variant === "primary" && "bg-brand text-white shadow-sm hover:brightness-110 dark:text-[#121110]",
        variant === "secondary" && "border border-line-strong bg-surface text-ink hover:bg-surface-2",
        variant === "ghost" && "text-ink-muted hover:bg-surface-2 hover:text-ink",
        variant === "danger" && "bg-bad text-white hover:brightness-110",
        variant === "voice" && "bg-voice text-white hover:brightness-105",
        className,
      )}
      {...props}
    />
  );
});

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return <kbd className={cn("rounded-md border border-line-strong bg-surface-2 px-1.5 py-0.5 font-sans text-[11px] font-medium text-ink-muted", className)}>{children}</kbd>;
}

export const SOURCE_META: Record<Source, { label: string; hi: string; cls: string }> = {
  aadhaar: { label: "Aadhaar", hi: "आधार", cls: "bg-brand-soft text-brand" },
  document: { label: "Document", hi: "दस्तावेज़", cls: "bg-[color-mix(in_srgb,var(--ok)_14%,transparent)] text-ok" },
  voice: { label: "Voice", hi: "आवाज़", cls: "bg-voice-soft text-voice" },
  profile: { label: "Profile", hi: "प्रोफ़ाइल", cls: "bg-[color-mix(in_srgb,#8b5cf6_15%,transparent)] text-[#7c4ddb] dark:text-[#b69cff]" },
  operator: { label: "Operator", hi: "ऑपरेटर", cls: "bg-surface-2 text-ink-muted" },
};

export function SourceChip({ source, className }: { source: Source; className?: string }) {
  const m = SOURCE_META[source];
  return <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium", m.cls, className)}>{m.label}</span>;
}

export function ConfidenceRing({ value, size = 14 }: { value: number; size?: number }) {
  const r = size / 2 - 2;
  const c = 2 * Math.PI * r;
  const color = value >= 0.85 ? "var(--ok)" : value >= 0.6 ? "var(--warn)" : "var(--bad)";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`Confidence ${Math.round(value * 100)}%`} role="img">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line-strong)" strokeWidth="2" />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - value) }}
        transition={{ type: "spring", stiffness: 200, damping: 30 }}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

export function Dialog({ open, onOpenChange, title, description, children, className }: { open: boolean; onOpenChange: (v: boolean) => void; title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <RDialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <RDialog.Portal forceMount>
            <RDialog.Overlay asChild>
              <motion.div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </RDialog.Overlay>
            <RDialog.Content asChild>
              <motion.div
                className={cn("fixed left-1/2 top-1/2 z-50 w-[min(92vw,520px)] rounded-[20px] border border-line bg-surface p-6 shadow-float", className)}
                initial={{ opacity: 0, scale: 0.96, x: "-50%", y: "-46%" }}
                animate={{ opacity: 1, scale: 1, x: "-50%", y: "-50%" }}
                exit={{ opacity: 0, scale: 0.97, x: "-50%", y: "-48%" }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              >
                <div className="mb-4 flex items-start justify-between gap-4">
                  <div>
                    <RDialog.Title className="text-[17px] font-semibold">{title}</RDialog.Title>
                    {description && <RDialog.Description className="mt-1 text-[13px] text-ink-muted">{description}</RDialog.Description>}
                  </div>
                  <RDialog.Close className="rounded-full p-1.5 text-ink-muted hover:bg-surface-2" aria-label="Close">
                    <X size={18} />
                  </RDialog.Close>
                </div>
                {children}
              </motion.div>
            </RDialog.Content>
          </RDialog.Portal>
        )}
      </AnimatePresence>
    </RDialog.Root>
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-[12px] border border-line bg-surface", className)} {...props} />;
}

export function Bilingual({ hi, en, className }: { hi: string; en: string; className?: string }) {
  return (
    <span className={cn("flex flex-col", className)}>
      <span className="hindi">{hi}</span>
      <span className="text-[12px] text-ink-muted">{en}</span>
    </span>
  );
}
