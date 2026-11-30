import Link from "next/link";
import { ArrowRight, Check, Lock, ShieldCheck, UserCheck, Fingerprint, Code } from "lucide-react";
import { Logo } from "@/components/Logo";
import { HeroDemo } from "@/components/landing/HeroDemo";
import { GuardMoment, MessyToClean, ReadbackMoment, SpeedBars } from "@/components/landing/Moments";
import { Reveal } from "@/components/landing/Reveal";

const REPO = "https://github.com/VarunPorwal/kiosk-copilot";

function Headline({ hi, em, en }: { hi: string; em: string; en: string }) {
  return (
    <div>
      <h2 className="font-display text-[44px] sm:text-[56px]">
        <span className="hindi" style={{ fontFamily: "var(--font-serif)" }}>
          {hi} <em className="text-brand">{em}</em>
        </span>
      </h2>
      <p className="mt-2 text-[16px] text-ink-muted">{en}</p>
    </div>
  );
}

function Section({ children, id, className = "" }: { children: React.ReactNode; id?: string; className?: string }) {
  return (
    <section id={id} className={`mx-auto max-w-6xl px-5 py-16 sm:py-28 ${className}`}>
      {children}
    </section>
  );
}

const FAQ = [
  ["Does it submit forms by itself?", "No. Kiosk Copilot fills the fields; the operator always handles captcha, OTP, uploads, payment and the Submit button. No bots run on government sites."],
  ["Where is citizen data stored?", "Encrypted in the operator's own browser with a device-bound key. Our servers only turn speech into text when a premium engine is on, and keep no copies."],
  ["What about Aadhaar?", "We read the Secure QR for name, date of birth, gender and address, and keep only the last 4 digits. Signature verification is on the roadmap."],
  ["Which portals and languages?", "This build ships three practice forms in Hindi and Hinglish. Recipes for real state portals and more Indian languages come next, using Bhashini models where possible."],
  ["Does it work without internet or API keys?", "Yes. The built-in engines run in the browser. Keys for Sarvam and Claude raise accuracy; they are never required."],
];

export default function Landing() {
  return (
    <div className="bg-paper">
      {/* Nav */}
      <nav className="sticky top-0 z-40 border-b border-line/60 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Logo />
          <div className="ml-auto hidden items-center gap-6 text-[14px] text-ink-muted md:flex">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#trust" className="hover:text-ink">Trust</a>
            <a href="#pricing" className="hover:text-ink">Pricing</a>
            <a href={REPO} className="hover:text-ink">GitHub</a>
          </div>
          <Link href="/app" className="ml-auto inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[14px] font-medium text-paper hover:opacity-90 md:ml-0">
            Open the counter <ArrowRight size={15} />
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-14 sm:pt-20 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12.5px] text-ink-muted">
            <span className="size-1.5 rounded-full bg-voice" /> Voice copilot for India&apos;s form-filling counters · 11 languages
          </p>
          <h1 className="font-display text-[60px] sm:text-[84px]">
            <span className="hindi" style={{ fontFamily: "var(--font-serif)" }}>
              बोलो, फॉर्म <em className="text-brand">भर जाएगा।</em>
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-ink-muted">
            Most Indians who apply for a pension, scholarship or certificate never touch the portal. An operator types it for them. Kiosk Copilot lets the applicant <b className="font-medium text-ink">speak in their language</b>, the operator review <b className="font-medium text-ink">verified</b> fields, and the real form fill correctly the first time.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/app" className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-6 text-[15px] font-medium text-white shadow-sm hover:brightness-110 dark:text-[#121110]">
              Open the counter <ArrowRight size={16} />
            </Link>
            <a href="#how" className="inline-flex h-12 items-center rounded-full border border-line-strong bg-surface px-6 text-[15px] font-medium hover:bg-surface-2">
              See how it works
            </a>
          </div>
          <p className="mt-4 text-[12.5px] text-ink-faint">No sign-up. Works in Chrome. Demo data is synthetic.</p>
        </div>
        <HeroDemo />
      </section>

      {/* Problem */}
      <Section className="border-t border-line">
        <Reveal>
          <Headline hi="एक गलती," em="दूसरा चक्कर।" en="One typo, one more trip. Errors are found only after the government rejects the form." />
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            ["5 lakh+", "CSC service outlets listed nationally", "plus state kiosks and cyber cafés near every college and bus stand"],
            ["53,000+", "kiosks in one state's network alone", "MP Online, as listed by the network"],
            ["0", "chances for the applicant to check", "the form is in English; the person who knows the answers can't read it"],
          ].map(([n, a, b]) => (
            <Reveal key={n} className="rounded-[20px] border border-line bg-surface p-6">
              <p className="font-display text-[56px] text-brand">{n}</p>
              <p className="mt-1 text-[15px] font-medium">{a}</p>
              <p className="mt-1 text-[13.5px] text-ink-muted">{b}</p>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Messy to clean */}
      <Section id="how" className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <Headline hi="बोलते जाइए।" em="हम साफ़ लिखेंगे।" en="Dialect in, verified fields out. Fillers drop, self-corrections are caught, numbers are understood." />
          <ul className="mt-8 space-y-3 text-[15px]">
            {["Hindi, Tamil, Bengali, Marathi, Telugu and 6 more — mixed with English, auto-detected", "“1958, nahi nahi, 1956” keeps only the correction", "Fields fill while the applicant is still speaking"].map((t) => (
              <li key={t} className="flex gap-2.5">
                <Check size={18} className="mt-0.5 shrink-0 text-ok" /> {t}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal>
          <MessyToClean />
        </Reveal>
      </Section>

      {/* Speed */}
      <Section className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal className="lg:order-2">
          <Headline hi="चार गुना कम" em="समय।" en="Fewer minutes per form means more forms per hour on deadline days — and more income for the operator." />
        </Reveal>
        <Reveal className="rounded-[24px] border border-line bg-surface p-7 shadow-float lg:order-1">
          <SpeedBars />
        </Reveal>
      </Section>

      {/* Guard */}
      <Section className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <Headline hi="गलती" em="Submit से पहले पकड़ो।" en="Rejection Guard checks eligibility, formats and cross-document names before the form leaves the counter — with a one-click fix." />
        </Reveal>
        <Reveal>
          <GuardMoment />
        </Reveal>
      </Section>

      {/* Read-back */}
      <Section className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal className="lg:order-2">
          <Headline hi="जो बोला," em="वही सुना।" en="The application is read back in Hindi. The person who can't read English becomes the final checker — and confirms by voice." />
        </Reveal>
        <Reveal className="lg:order-1">
          <ReadbackMoment />
        </Reveal>
      </Section>

      {/* Family */}
      <Section className="border-t border-line">
        <Reveal>
          <Headline hi="दूसरी बार," em="20 सेकंड।" en="Families come back for income certificates, scholarships and pensions. With consent, their verified profile is remembered — on the operator's PC." />
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-4">
          {[
            ["Aadhaar QR", "Scan once; spellings come from the source of truth"],
            ["Voice lookup", "“Ramesh Kumar, Sehore wale” finds the family"],
            ["Queue pre-fill", "People in line speak on their own phone"],
            ["Tracker", "Application numbers and WhatsApp updates"],
          ].map(([a, b]) => (
            <Reveal key={a} className="rounded-[20px] border border-line bg-surface p-5">
              <p className="text-[15px] font-semibold">{a}</p>
              <p className="mt-1 text-[13.5px] text-ink-muted">{b}</p>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Trust */}
      <Section id="trust">
        <Reveal>
          <Headline hi="नागरिक का डेटा," em="काउंटर पर ही।" en="Built for India's Digital Personal Data Protection Act, 2023 from the first line." />
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            [UserCheck, "A human submits", "No automatic submission, no captcha solving, no scraping."],
            [Lock, "Local, encrypted vault", "AES-256 with a device-bound key. Nothing stored on our servers."],
            [Fingerprint, "Aadhaar last 4 only", "The QR gives verified spellings; the number itself is never kept."],
            [ShieldCheck, "Consent and expiry", "Profiles saved only with consent and deleted after a year."],
          ].map(([Icon, a, b]) => {
            const I = Icon as typeof Lock;
            return (
              <Reveal key={a as string} className="rounded-[20px] border border-line bg-surface p-5">
                <I size={20} className="text-brand" />
                <p className="mt-3 text-[15px] font-semibold">{a as string}</p>
                <p className="mt-1 text-[13.5px] text-ink-muted">{b as string}</p>
              </Reveal>
            );
          })}
        </div>
      </Section>

      {/* Built on */}
      <Section className="border-t border-line">
        <Reveal>
          <Headline hi="भारत की भाषा," em="भरोसेमंद इंजन।" en="Every engine sits behind one interface with a free, in-browser fallback — the counter never stops if a provider does." />
        </Reveal>
        <div className="mt-10 grid gap-3 md:grid-cols-3">
          {[
            ["Sarvam AI", "Hindi and Hinglish speech-to-text, natural Hindi voice"],
            ["Claude", "Refines speech into verified fields; reads passbooks and marksheets"],
            ["Built-in engines", "Browser speech + an instant rule-based Hinglish extractor — no keys, no cost"],
          ].map(([a, b]) => (
            <Reveal key={a} className="rounded-[20px] border border-line bg-surface p-5">
              <p className="text-[15px] font-semibold">{a}</p>
              <p className="mt-1 text-[13.5px] text-ink-muted">{b}</p>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Pricing */}
      <Section id="pricing">
        <Reveal>
          <Headline hi="एक फॉर्म की कमाई में," em="पूरे महीने का प्लान।" en="Pilot pricing, to be validated with operators." />
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-4">
          {[
            ["Free", "₹0", "For new operators", ["Limited forms / month", "Voice intake", "Fill engine"]],
            ["Operator", "₹299/mo", "Single kiosk or café", ["Unlimited forms", "Rejection Guard", "Family profiles", "Queue pre-fill"]],
            ["Team", "₹999/mo", "Multi-centre owners", ["Everything in Operator", "Multiple operators", "Centre dashboard"]],
            ["State", "Talk to us", "Networks & agencies", ["Recipe governance", "Rejection analytics", "On-premise option"]],
          ].map(([name, price, who, feats], k) => (
            <Reveal key={name as string} className={`rounded-[20px] border p-6 ${k === 1 ? "border-brand bg-brand-soft/40" : "border-line bg-surface"}`}>
              <p className="text-[15px] font-semibold">{name as string}</p>
              <p className="mt-2 font-display text-[40px]">{price as string}</p>
              <p className="text-[13px] text-ink-muted">{who as string}</p>
              <ul className="mt-4 space-y-1.5 text-[13.5px]">
                {(feats as string[]).map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check size={15} className="mt-0.5 shrink-0 text-ok" /> {f}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* FAQ */}
      <Section className="border-t border-line">
        <Reveal>
          <Headline hi="अच्छे" em="सवाल।" en="Good questions." />
        </Reveal>
        <div className="mt-10 divide-y divide-line rounded-[20px] border border-line bg-surface">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group px-6 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-[15.5px] font-medium">
                {q}
                <span className="text-ink-faint transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{a}</p>
            </details>
          ))}
        </div>
      </Section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <Reveal className="rounded-[32px] bg-ink px-8 py-16 text-center text-paper">
          <h2 className="font-display text-[48px] sm:text-[64px]">
            <span className="hindi" style={{ fontFamily: "var(--font-serif)" }}>
              आप बोलते हैं। <em className="text-voice">फॉर्म भर जाता है।</em>
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[16px] opacity-70">Try the full counter: scan the demo Aadhaar, speak in Hindi, fix what Rejection Guard finds, and fill the portal.</p>
          <Link href="/app" className="mt-8 inline-flex h-14 items-center gap-2 rounded-full bg-paper px-8 text-[16px] font-medium text-ink hover:opacity-90">
            Open the counter <ArrowRight size={17} />
          </Link>
        </Reveal>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-5 py-8 text-[13px] text-ink-muted">
          <Logo />
          <span>Built for the Wispr Flow × Scaler hackathon · Public infrastructure &amp; civic services</span>
          <a href={REPO} className="ml-auto inline-flex items-center gap-1.5 hover:text-ink">
            <Code size={15} /> Source
          </a>
        </div>
      </footer>
    </div>
  );
}
