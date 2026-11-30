"use client";
/**
 * Sends first-time operators to onboarding and locks the app after idle time
 * when a PIN is set. Citizen data stays behind the lock.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Lock } from "lucide-react";
import { checkPin, getPrefs, hasPin } from "@/lib/prefs";
import { PinPad } from "./PinPad";
import { LogoMark } from "../Logo";

export function LockGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState(false);
  const last = useRef(Date.now());

  useEffect(() => {
    const p = getPrefs();
    if (!p.onboarded) {
      router.replace("/welcome");
      return;
    }
    if (hasPin()) setLocked(true);
    setReady(true);
  }, [router]);

  useEffect(() => {
    const bump = () => (last.current = Date.now());
    const events = ["pointerdown", "keydown", "mousemove", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const t = setInterval(() => {
      const p = getPrefs();
      if (hasPin() && Date.now() - last.current > p.lockMinutes * 60_000) setLocked(true);
    }, 15_000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, bump));
      clearInterval(t);
    };
  }, []);

  const tryPin = useCallback(async (pin: string) => {
    if (await checkPin(pin)) {
      setLocked(false);
      setError(false);
      last.current = Date.now();
    } else {
      setError(true);
      setTimeout(() => setError(false), 600);
    }
  }, []);

  if (!ready) return <div className="h-dvh bg-paper" />;

  return (
    <>
      {children}
      <AnimatePresence>
        {locked && (
          <motion.div role="dialog" aria-modal="true" aria-label="Counter locked" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] grid place-items-center bg-paper/90 backdrop-blur-xl">
            <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="flex flex-col items-center">
              <LogoMark size={44} />
              <p className="mt-4 flex items-center gap-2 text-[17px] font-semibold">
                <Lock size={16} /> {getPrefs().counterName || "Counter"} is locked
              </p>
              <p className="hindi mb-8 mt-1 text-[14px] text-ink-muted">आगे बढ़ने के लिए PIN डालें</p>
              <PinPad onComplete={tryPin} error={error} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
