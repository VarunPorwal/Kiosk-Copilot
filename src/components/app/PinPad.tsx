"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Delete } from "lucide-react";
import { cn } from "@/lib/cn";

/** Four-digit PIN pad; also accepts the keyboard. Calls onComplete exactly once per entry. */
export function PinPad({ onComplete, error, length = 4 }: { onComplete: (pin: string) => void | Promise<void>; error?: boolean; length?: number }) {
  const [pin, setPin] = useState("");
  const pinRef = useRef("");
  const cbRef = useRef(onComplete);
  cbRef.current = onComplete;

  const press = useCallback(
    (k: string) => {
      if (k === "del") {
        pinRef.current = pinRef.current.slice(0, -1);
      } else if (pinRef.current.length < length) {
        pinRef.current += k;
      }
      const next = pinRef.current;
      if (next.length === length) {
        pinRef.current = "";
        setPin(next);
        void Promise.resolve(cbRef.current(next)).finally(() => setPin(""));
      } else {
        setPin(next);
      }
    },
    [length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("del");
      else return;
      e.stopPropagation();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  return (
    <div className="flex flex-col items-center">
      <motion.div className="mb-6 flex gap-3" animate={error ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: 0.35 }}>
        {Array.from({ length }).map((_, i) => (
          <span key={i} className={cn("size-3.5 rounded-full border-2 transition-colors", i < pin.length ? "border-ink bg-ink" : error ? "border-bad" : "border-line-strong")} />
        ))}
      </motion.div>
      <div className="grid grid-cols-3 gap-2.5">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k) =>
          k === "" ? (
            <span key="blank" />
          ) : (
            <button
              key={k}
              type="button"
              aria-label={k === "del" ? "Delete" : k}
              onClick={() => press(k)}
              className="grid size-16 place-items-center rounded-full border border-line bg-surface text-[22px] font-medium transition-colors hover:bg-surface-2 active:scale-95"
            >
              {k === "del" ? <Delete size={20} /> : k}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
