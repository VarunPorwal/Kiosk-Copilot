"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, ChartColumn, FileSearch, History, Mic, Moon, QrCode, Settings, Sun, Users, Image as ImageIcon } from "lucide-react";
import { LogoMark } from "../Logo";
import { cn } from "@/lib/cn";
import { useSession } from "@/lib/session";
import * as Tooltip from "@radix-ui/react-tooltip";

const NAV = [
  { href: "/app", icon: Mic, label: "Counter", hi: "काउंटर" },
  { href: "/app/families", icon: Users, label: "Families", hi: "परिवार" },
  { href: "/app/doctor", icon: FileSearch, label: "Documents", hi: "दस्तावेज़" },
  { href: "/app/tracker", icon: History, label: "Tracker", hi: "आवेदन" },
  { href: "/app/queue", icon: QrCode, label: "Queue", hi: "कतार" },
  { href: "/app/console", icon: ChartColumn, label: "Business", hi: "कमाई" },
  { href: "/app/tools/photo", icon: ImageIcon, label: "Photo tool", hi: "फोटो" },
  { href: "/app/vocabulary", icon: BookOpen, label: "Vocabulary", hi: "शब्द" },
];

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const t = document.documentElement.dataset.theme;
    setDark(t === "dark");
  }, []);
  return (
    <button
      aria-label="Toggle theme"
      className="grid size-10 place-items-center rounded-[12px] text-ink-muted transition-colors hover:bg-surface hover:text-ink"
      onClick={() => {
        const next = dark ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem("kc-theme", next);
        } catch {}
        setDark(!dark);
      }}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

function Toasts() {
  const toasts = useSession((s) => s.toasts);
  const dismiss = useSession((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed left-1/2 top-[74px] z-[60] flex -translate-x-1/2 flex-col items-center gap-2" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.button
            key={t.id}
            layout
            onClick={() => dismiss(t.id)}
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className={cn(
              "pointer-events-auto max-w-sm rounded-full border px-4 py-2 text-left text-[13px] font-medium shadow-float backdrop-blur",
              t.tone === "ok" && "border-ok/30 bg-ok-soft text-ink",
              t.tone === "warn" && "border-warn/30 bg-warn-soft text-ink",
              t.tone === "bad" && "border-bad/30 bg-bad-soft text-ink",
              t.tone === "info" && "border-line bg-surface text-ink",
            )}
          >
            {t.text}
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <Tooltip.Provider delayDuration={250}>
      <div className="flex h-dvh flex-col-reverse overflow-hidden bg-paper md:flex-row">
        <nav className="flex shrink-0 items-center justify-around border-t border-line bg-surface/95 px-1 pb-[max(4px,env(safe-area-inset-bottom))] pt-1 backdrop-blur md:hidden" aria-label="Main mobile">
          {NAV.slice(0, 5).map(({ href, icon: Icon, label }) => {
            const active = href === "/app" ? path === "/app" : path.startsWith(href);
            return (
              <Link key={href} href={href} aria-label={label} className={cn("grid size-11 place-items-center rounded-2xl text-ink-muted transition-colors", active && "bg-ink text-paper")}>
                <Icon size={19} />
              </Link>
            );
          })}
          <Link href="/app/settings" aria-label="Settings" className={cn("grid size-11 place-items-center rounded-2xl text-ink-muted", path.startsWith("/app/settings") && "bg-ink text-paper")}>
            <Settings size={19} />
          </Link>
        </nav>
        <nav className="hidden w-[72px] shrink-0 flex-col items-center gap-1.5 border-r border-line bg-paper py-4 md:flex" aria-label="Main">
          <Link href="/" className="mb-5 rounded-[12px] transition-transform hover:scale-[1.04]" aria-label="Kiosk Copilot home">
            <LogoMark size={36} />
          </Link>
          {NAV.map(({ href, icon: Icon, label, hi }) => {
            const active = href === "/app" ? path === "/app" : path.startsWith(href);
            return (
              <Tooltip.Root key={href}>
                <Tooltip.Trigger asChild>
                  <Link href={href} aria-label={label} className={cn("relative grid size-11 place-items-center rounded-[14px] text-ink-muted transition-colors hover:bg-surface hover:text-ink", active && "text-ink hover:text-ink")}>
                    {active && (
                      <motion.span layoutId="nav-active" className="absolute inset-0 rounded-[14px] border border-line bg-surface shadow-[0_1px_2px_rgba(26,23,20,0.06),0_4px_12px_rgba(26,23,20,0.05)]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
                    )}
                    {active && <motion.span layoutId="nav-bar" className="absolute -left-[14px] top-2.5 h-6 w-[3px] rounded-full bg-voice" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                    <Icon size={19} strokeWidth={active ? 2.1 : 1.75} className="relative" />
                  </Link>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content side="right" sideOffset={10} className="z-50 rounded-[10px] bg-ink px-2.5 py-1.5 text-[12px] font-medium text-paper shadow-float">
                    {label} · <span className="hindi">{hi}</span>
                  </Tooltip.Content>
                </Tooltip.Portal>
              </Tooltip.Root>
            );
          })}
          <div className="mt-auto flex flex-col items-center gap-1">
            <ThemeToggle />
            <Link href="/app/settings" aria-label="Settings" className={cn("grid size-10 place-items-center rounded-[12px] text-ink-muted transition-colors hover:bg-surface hover:text-ink", path.startsWith("/app/settings") && "border border-line bg-surface text-ink")}>
              <Settings size={18} />
            </Link>
          </div>
        </nav>
        <main className="min-w-0 flex-1 overflow-hidden">{children}</main>
        <Toasts />
      </div>
    </Tooltip.Provider>
  );
}
