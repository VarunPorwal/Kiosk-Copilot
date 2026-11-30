"use client";
import { useEffect, useRef } from "react";

/**
 * 24-bar waveform on one canvas, driven by real mic levels at 60 fps.
 * Only transform-free canvas drawing: no React re-renders per frame.
 */
export function Waveform({ read, active, bars = 24, height = 28, color = "var(--voice)" }: { read: () => Uint8Array | null; active: boolean; bars?: number; height?: number; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const smooth = useRef<number[]>(Array(bars).fill(0));

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = bars * 6;
    canvas.width = w * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    const resolved = getComputedStyle(canvas).color || "#ff6b3d";
    let raf = 0;
    let t = 0;
    const draw = () => {
      t += 1;
      const data = active ? read() : null;
      ctx.clearRect(0, 0, w, height);
      ctx.fillStyle = resolved;
      for (let i = 0; i < bars; i++) {
        let target: number;
        if (data && data.length) {
          // Speech energy sits in the lower bins; mirror around the centre for a symmetric look.
          const centre = Math.abs(i - (bars - 1) / 2) / ((bars - 1) / 2);
          const bin = Math.min(data.length - 1, Math.floor(2 + centre * data.length * 0.45));
          target = Math.max(0.08, (data[bin] / 255) ** 1.4 * (1.15 - centre * 0.55));
        } else {
          target = 0.08 + 0.05 * Math.sin(t / 14 + i / 2.2); // idle breathing
        }
        smooth.current[i] += (target - smooth.current[i]) * 0.35;
        const h = Math.max(3, smooth.current[i] * height);
        const x = i * 6 + 1;
        const y = (height - h) / 2;
        ctx.beginPath();
        ctx.roundRect(x, y, 3, h, 1.5);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [read, active, bars, height]);

  return <canvas ref={ref} style={{ width: bars * 6, height, color }} aria-hidden />;
}
