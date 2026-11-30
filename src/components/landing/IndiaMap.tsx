"use client";
/** A dotted, glowing map of India with native-script greetings for each supported language. Outline is approximate and illustrative. */
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

// Rough India outline as [lon, lat].
const OUTLINE: [number, number][] = [
  [74.5, 37], [77.8, 35.5], [79.5, 32.5], [78.8, 31], [81, 30.2], [84, 28.5], [88, 27.9], [88.8, 27.3], [89.8, 26.7], [92, 26.9], [94, 27.5], [96, 29], [97.3, 28], [96.5, 27],
  [95, 26], [94.5, 24.5], [93.3, 23], [92.5, 22], [92, 23.6], [91.6, 24.3], [90, 25.2], [89.2, 25.6], [88.7, 24.3], [88.9, 22], [87.5, 21.5], [86.6, 20.1], [85, 19.3], [84, 18.2],
  [82.3, 16.6], [81.2, 15.7], [80.3, 15], [80.2, 13.2], [79.8, 11.5], [79.8, 10.3], [78.2, 8.9], [77.5, 8.1], [76.5, 9], [75.8, 11.5], [74.8, 13], [74.1, 15], [73.4, 17],
  [72.9, 19], [72.8, 20.8], [72.6, 21.5], [72.2, 22.2], [70.4, 20.9], [69, 22.3], [68.4, 23.6], [70, 24.3], [71, 24.4], [70.6, 25.7], [70, 26.6], [71, 27.9], [72.5, 28.9],
  [73.4, 29.9], [74.5, 31], [74.6, 32.5], [73.8, 33.5], [73.9, 34.6],
];
const K = 14;
const px = (lon: number) => (lon - 68) * K;
const py = (lat: number) => (37.5 - lat) * K;
const W = 29.6 * K;
const H = 31 * K;

function inside(x: number, y: number, poly: [number, number][]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

export const LANGS = [
  { hello: "नमस्ते", city: "Delhi", lang: "Hindi", lon: 77.2, lat: 28.6, cls: "hindi" },
  { hello: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ", city: "Amritsar", lang: "Punjabi", lon: 74.9, lat: 31.6, cls: "indic" },
  { hello: "નમસ્તે", city: "Ahmedabad", lang: "Gujarati", lon: 72.6, lat: 23, cls: "indic" },
  { hello: "নমস্কার", city: "Kolkata", lang: "Bengali", lon: 88.4, lat: 22.6, cls: "indic" },
  { hello: "नमस्कार", city: "Pune", lang: "Marathi", lon: 73.9, lat: 18.5, cls: "hindi" },
  { hello: "ନମସ୍କାର", city: "Bhubaneswar", lang: "Odia", lon: 85.8, lat: 20.3, cls: "indic" },
  { hello: "నమస్కారం", city: "Hyderabad", lang: "Telugu", lon: 78.5, lat: 17.4, cls: "indic" },
  { hello: "வணக்கம்", city: "Chennai", lang: "Tamil", lon: 80.3, lat: 13.1, cls: "indic" },
  { hello: "ನಮಸ್ಕಾರ", city: "Bengaluru", lang: "Kannada", lon: 77.6, lat: 13, cls: "indic" },
  { hello: "നമസ്കാരം", city: "Kochi", lang: "Malayalam", lon: 76.3, lat: 10, cls: "indic" },
  { hello: "Hello", city: "Anywhere", lang: "English · Hinglish", lon: 81.5, lat: 24, cls: "" },
];

export function IndiaMap() {
  const poly = useMemo(() => OUTLINE.map(([lo, la]) => [px(lo), py(la)] as [number, number]), []);
  const dots = useMemo(() => {
    const out: [number, number][] = [];
    for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8) if (inside(x, y, poly)) out.push([x, y]);
    return out;
  }, [poly]);
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % LANGS.length), 1800);
    return () => clearInterval(t);
  }, []);
  const shown = [LANGS[i], LANGS[(i + 5) % LANGS.length]];

  return (
    <div className="relative mx-auto w-full max-w-[460px]">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Map of India with the 11 supported languages">
        <defs>
          <radialGradient id="kc-city">
            <stop offset="0%" stopColor="#ffd27a" stopOpacity="1" />
            <stop offset="40%" stopColor="#ffb547" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffb547" stopOpacity="0" />
          </radialGradient>
        </defs>
        {dots.map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r={1.5} fill="#fffdeb" opacity={0.34} />
        ))}
        {LANGS.slice(0, 10).map((l, k) => (
          <g key={l.city}>
            <circle cx={px(l.lon)} cy={py(l.lat)} r={14} fill="url(#kc-city)">
              <animate attributeName="r" values="10;16;10" dur={`${2.4 + (k % 3) * 0.6}s`} repeatCount="indefinite" />
            </circle>
            <circle cx={px(l.lon)} cy={py(l.lat)} r={2.4} fill="#fff3d1" />
          </g>
        ))}
      </svg>
      <AnimatePresence>
        {shown.map((l) => (
          <motion.div
            key={l.city}
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-[calc(100%+12px)]"
            style={{ left: `${(px(l.lon) / W) * 100}%`, top: `${(py(l.lat) / H) * 100}%` }}
          >
            <div className="relative whitespace-nowrap rounded-[10px] bg-paper px-3 py-1.5 text-center text-ink shadow-[0_10px_30px_rgba(0,0,0,0.4)]">
              <p className={`text-[17px] font-semibold leading-tight ${l.cls}`}>{l.hello}</p>
              <p className="tc mt-0.5 text-[9px] text-ink-muted">
                {l.city} · {l.lang}
              </p>
              <span className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-paper" />
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
