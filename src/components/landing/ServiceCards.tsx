"use client";
/** Numbered 01–05 cards with halftone duotone textures; one card is open at a time. */
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/cn";

const CARDS = [
  { n: "01", en: "Voice intake", hi: "बोलिए", eg: "The operator asks “नाम?”, the applicant answers in any of 11 languages — the field fills while they speak.", unlocks: "No typing names in English", bg: "#f8d7e5", dot: "#c13f7a", href: "/app" },
  { n: "02", en: "Aadhaar QR scan", hi: "आधार", eg: "Scan the QR on the back of the card: name, date of birth and address arrive verified.", unlocks: "Spellings from the source of truth", bg: "#d3e2fb", dot: "#2456d3", href: "/app" },
  { n: "03", en: "Rejection Guard", hi: "गलती पकड़ो", eg: "Passbook name differs from Aadhaar — one click applies the Aadhaar spelling.", unlocks: "Forms approved the first time", bg: "#cdebdb", dot: "#0f7350", href: "/app" },
  { n: "04", en: "Document Doctor", hi: "दस्तावेज़", eg: "Checks a family's Aadhaar, passbook and certificates against each other and says what to fix first.", unlocks: "Mismatches found before applying", bg: "#f9ecbb", dot: "#a87600", href: "/app/doctor" },
  { n: "05", en: "Read-back & proof", hi: "हाँ, सही है", eg: "The form is read aloud in the applicant's language; their “हाँ” is saved as proof.", unlocks: "The citizen checks what they can't read", bg: "#e7d6ff", dot: "#6b3fd6", href: "/app" },
  { n: "06", en: "Queue QR pre-fill", hi: "कतार", eg: "People waiting scan the shop QR and speak their details on their own phone — the draft is on the operator's screen before they reach the counter.", unlocks: "Deadline-day queues move faster", bg: "#ffd9c7", dot: "#c4521f", href: "/app/queue" },
];

export function ServiceCards() {
  const [open, setOpen] = useState(0);
  return (
    <div className="flex flex-col gap-3 md:h-[540px] md:flex-row">
      {CARDS.map((c, k) => {
        const on = k === open;
        return (
          <div
            key={c.n}
            role="button"
            tabIndex={0}
            aria-expanded={on}
            onMouseEnter={() => setOpen(k)}
            onFocus={() => setOpen(k)}
            onClick={() => setOpen(k)}
            className={cn(
              "ht relative cursor-pointer overflow-hidden rounded-[22px] border-[1.5px] border-ink transition-[flex-grow,height] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]",
              on ? "h-[440px] md:h-auto md:grow-[4.2]" : "h-[76px] md:h-auto md:grow",
              "md:basis-0",
            )}
            style={{ background: c.bg, ["--ht-dot" as string]: c.dot }}
          >
            <span className="tc absolute left-4 top-4 z-10 rounded-full border-[1.5px] border-ink bg-paper px-2.5 py-1 text-[10.5px] text-ink">{c.n}</span>
            {/* Big Devanagari word as the visual */}
            <p
              className={cn("hindi pointer-events-none absolute select-none font-semibold leading-none tracking-tight transition-all duration-500", on ? "left-5 top-16 text-[64px] opacity-100 sm:text-[84px]" : "left-20 top-5 text-[30px] opacity-80 md:left-4 md:top-auto md:bottom-[200px] md:text-[34px] md:opacity-0")}
              style={{ color: c.dot, fontFamily: "var(--font-hindi)" }}
            >
              {c.hi}
            </p>
            {/* Collapsed: vertical label pill */}
            <span
              className={cn(
                "absolute bottom-4 left-1/2 hidden -translate-x-1/2 rotate-180 whitespace-nowrap rounded-full border-[1.5px] border-ink bg-paper px-2 py-3 text-[13px] font-semibold text-ink transition-opacity duration-300 [writing-mode:vertical-rl] md:block",
                on ? "opacity-0" : "opacity-100",
              )}
            >
              {c.en}
            </span>
            {/* Open: info card */}
            <div className={cn("absolute inset-x-3 bottom-3 rounded-[16px] border-[1.5px] border-ink bg-surface p-5 transition-all duration-500 sm:inset-x-4 sm:bottom-4", on ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0")}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-[21px] font-semibold tracking-tight">{c.en}</p>
                <Link href={c.href} aria-label={`Open ${c.en}`} className="grid size-8 shrink-0 place-items-center rounded-full border-[1.5px] border-ink transition-colors hover:bg-lav">
                  <ArrowUpRight size={15} />
                </Link>
              </div>
              <p className="mt-1.5 text-[14px] leading-snug text-ink-muted">
                <span className="serif-em text-[16px] text-ink">e.g.</span> {c.eg}
              </p>
              <div className="mt-3 rounded-[10px] bg-lav px-3 py-2">
                <p className="tc text-[10px] text-[#4b2aa8]">Unlocks</p>
                <p className="text-[13.5px] text-ink">{c.unlocks}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
