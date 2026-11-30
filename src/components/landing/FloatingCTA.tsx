"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";

/** Black pill bar that floats at the bottom once the hero has scrolled away. */
export function FloatingCTA() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 640);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className={cn("fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 transition-all duration-500", show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0")}>
      <div className="flex items-center gap-3 rounded-full border-2 border-paper/90 bg-ink py-1.5 pl-5 pr-1.5 text-paper shadow-[0_20px_50px_-10px_rgba(0,0,0,0.5)]">
        <span className="flex items-end gap-[3px]" aria-hidden>
          {[6, 10, 14, 8, 12, 5, 9].map((h, k) => (
            <span key={k} className="w-[3px] rounded-full bg-paper/80" style={{ height: h }} />
          ))}
        </span>
        <span className="hidden leading-tight sm:block">
          <span className="tc block text-[9.5px] text-paper/50">Counter</span>
          <span className="text-[13.5px] font-semibold">Free · runs in your browser</span>
        </span>
        <Link href="/app" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-lav px-4 text-[14px] font-medium text-ink transition-transform hover:-translate-y-px">
          Open the counter <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}
