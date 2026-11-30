"use client";
/** A real Common Service Centre photo with the product floating over it. */
import Image from "next/image";
import { motion } from "framer-motion";
import { Mic, ShieldCheck } from "lucide-react";

const float = (delay: number) => ({
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-15% 0px" },
  transition: { duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] as const },
});

export function PhotoPanel() {
  return (
    <figure className="relative">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-line shadow-float sm:aspect-[16/11]">
        <Image
          src="/images/csc-counter.webp"
          alt="The open door of a small Common Service Centre at dusk: a desk with a computer monitor, a stool and shelves of files inside."
          fill
          sizes="(min-width: 1024px) 1100px, 100vw"
          className="object-cover object-[50%_45%]"
          priority={false}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(18,17,16,0.05)_0%,rgba(18,17,16,0.0)_45%,rgba(18,17,16,0.55)_100%)]" />

        {/* Floating product UI */}
        <motion.div {...float(0.1)} className="absolute left-4 top-4 w-[min(78%,300px)] rounded-[16px] border border-white/40 bg-white/90 p-3 shadow-float backdrop-blur-md sm:left-8 sm:top-8">
          <div className="flex items-center gap-2">
            <span className="hindi text-[11.5px] text-[#6b645b]">आवेदक का नाम</span>
            <span className="ml-auto rounded-full bg-[#e9eafb] px-2 py-0.5 text-[10.5px] font-medium text-[#2b2f8f]">Aadhaar</span>
          </div>
          <p className="mt-0.5 text-[16px] font-medium text-[#1a1714]">Kamlabai Verma</p>
        </motion.div>

        <motion.div {...float(0.25)} className="absolute right-4 top-[26%] w-[min(70%,270px)] rounded-[16px] border border-white/40 bg-white/90 p-3 shadow-float backdrop-blur-md sm:right-8">
          <div className="flex items-center gap-2">
            <span className="hindi text-[11.5px] text-[#6b645b]">सालाना आय</span>
            <span className="relative ml-auto grid size-5 place-items-center rounded-full bg-[#ff6b3d] text-white">
              <Mic size={11} strokeWidth={2.6} />
            </span>
          </div>
          <p className="mt-0.5 text-[16px] font-medium text-[#1a1714]">₹ 28,000</p>
          <p className="hindi mt-1 inline-flex rounded-full bg-[#ffe6dc] px-2 py-0.5 text-[10.5px] font-medium text-[#c2410c]">सुधार पकड़ा · 25,000 → 28,000</p>
        </motion.div>

        <motion.div {...float(0.4)} className="absolute bottom-16 left-4 flex items-center gap-2 rounded-full border border-white/40 bg-white/90 py-1.5 pl-1.5 pr-4 shadow-float backdrop-blur-md sm:bottom-20 sm:left-8">
          <span className="grid size-8 place-items-center rounded-full bg-[#e3f5ea] text-[#1f9d55]">
            <ShieldCheck size={16} />
          </span>
          <span className="hindi text-[13.5px] font-medium text-[#1a1714]">सब सही · Ready to fill</span>
        </motion.div>
      </div>
      <figcaption className="mt-3 text-[12px] text-ink-faint">
        A Common Service Centre in Barjupur, Odisha. Photo:{" "}
        <a className="underline decoration-dotted underline-offset-2 hover:text-ink" href="https://commons.wikimedia.org/wiki/File:Common_Service_Center,_Barjupur.jpg" target="_blank" rel="noreferrer">
          Ajay12910
        </a>
        , <a className="underline decoration-dotted underline-offset-2 hover:text-ink" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>, cropped. Product overlay added; no endorsement implied.
      </figcaption>
    </figure>
  );
}
