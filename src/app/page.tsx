import Link from "next/link";
import { ArrowRight, Check, Code, Fingerprint, Languages, Lock, ShieldCheck, UserCheck, WifiOff } from "lucide-react";
import { Logo } from "@/components/Logo";
import { HeroDemo } from "@/components/landing/HeroDemo";
import { GuardMoment, MessyToClean, ReadbackMoment, SpeedBars } from "@/components/landing/Moments";
import { PhotoPanel } from "@/components/landing/PhotoPanel";
import { Reveal } from "@/components/landing/Reveal";

const REPO = "https://github.com/VarunPorwal/kiosk-copilot";

/** Short sentence + one italic emphasised phrase on its own line, with an English line under it. */
function Headline({ eyebrow, hi, em, en, center }: { eyebrow?: string; hi: string; em: string; en: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : "max-w-2xl"}>
      {eyebrow && <p className="mb-5 text-[12.5px] font-medium uppercase tracking-[0.14em] text-ink-faint">{eyebrow}</p>}
      <h2 className="font-display text-balance text-[44px] leading-[1.02] sm:text-[64px]">
        <span className="hindi" style={{ fontFamily: "var(--font-serif)" }}>
          {hi}
          <br />
          <em className="text-brand">{em}</em>
        </span>
      </h2>
      <p className={`mt-5 text-pretty text-[17px] leading-relaxed text-ink-muted ${center ? "mx-auto max-w-xl" : "max-w-lg"}`}>{en}</p>
    </div>
  );
}

function Section({ children, id, className = "" }: { children: React.ReactNode; id?: string; className?: string }) {
  return (
    <section id={id} className={`mx-auto max-w-6xl px-5 py-24 sm:py-36 ${className}`}>
      {children}
    </section>
  );
}

const FAQ = [
  ["Does it submit forms by itself?", "No. Kiosk Copilot fills the fields; the operator always handles captcha, OTP, uploads, payment and the Submit button. No bots run on government sites."],
  ["Does the operator have to ask questions in a fixed order?", "No. The operator asks naturally — “naam?”, “mobile?”, “aamdani?” — in any order, and each answer lands in the field that was just asked about."],
  ["Which languages?", "Hindi, Marathi, Bengali, Tamil, Telugu, Gujarati, Kannada, Malayalam, Punjabi, Odia and English, including code-mixed speech like Hinglish. The language is detected automatically."],
  ["Where is citizen data stored?", "Encrypted in the operator's own browser with a device-bound key, only with the applicant's consent. Our server only relays speech to the speech engine and keeps no copies."],
  ["What about Aadhaar?", "Optional. Scanning the Secure QR gives verified spellings; only the last 4 digits are kept. Without Aadhaar, the applicant simply says the details."],
  ["Does it work without API keys?", "Yes. Built-in engines run in the browser. Sarvam and Gemini keys raise accuracy; if a provider fails, the app falls back automatically."],
];

const TRUST_CHIPS = [
  { icon: Languages, text: "11 Indian languages" },
  { icon: UserCheck, text: "A human always submits" },
  { icon: WifiOff, text: "Works without API keys" },
];

export default function Landing() {
  return (
    <div className="bg-paper">
      {/* Nav */}
      <nav className="sticky top-0 z-40 border-b border-line/50 bg-paper/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Logo />
          <div className="ml-auto hidden items-center gap-7 text-[14px] text-ink-muted md:flex">
            <a href="#how" className="transition-colors hover:text-ink">How it works</a>
            <a href="#trust" className="transition-colors hover:text-ink">Trust</a>
            <a href="#pricing" className="transition-colors hover:text-ink">Pricing</a>
            <a href={REPO} className="transition-colors hover:text-ink">GitHub</a>
          </div>
          <Link href="/app" className="ml-auto inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[14px] font-medium text-paper transition-opacity hover:opacity-90 md:ml-0">
            Open the counter <ArrowRight size={15} />
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="kc-glow relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-16 sm:pb-32 sm:pt-24 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="mb-7 inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1 text-[12.5px] text-ink-muted shadow-[0_1px_2px_rgba(26,23,20,0.04)] backdrop-blur">
              <span className="size-1.5 rounded-full bg-voice" /> For the people who fill India&apos;s forms for others
            </p>
            <h1 className="font-display text-[64px] leading-[0.98] sm:text-[92px]">
              <span className="hindi" style={{ fontFamily: "var(--font-serif)" }}>
                बोलो, फॉर्म
                <br />
                <em className="text-brand">भर जाएगा।</em>
              </span>
            </h1>
            <p className="mt-7 max-w-xl text-pretty text-[19px] leading-relaxed text-ink-muted">
              We don&apos;t just fill forms — <span className="text-ink">we get them approved.</span> The applicant speaks in their language, the operator reviews verified fields, and Rejection Guard catches mistakes before Submit.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/app" className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[15px] font-medium text-paper shadow-[0_8px_24px_rgba(26,23,20,0.18)] transition-transform hover:-translate-y-0.5">
                Open the counter <ArrowRight size={16} />
              </Link>
              <a href="#how" className="inline-flex h-12 items-center rounded-full border border-line-strong bg-surface/80 px-6 text-[15px] font-medium backdrop-blur transition-colors hover:bg-surface">
                See how it works
              </a>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5">
              {TRUST_CHIPS.map(({ icon: I, text }) => (
                <span key={text} className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                  <I size={15} className="text-ink-faint" /> {text}
                </span>
              ))}
            </div>
          </div>
          <HeroDemo />
        </div>
      </section>

      {/* The counter, real photo */}
      <Section className="pt-8 sm:pt-12">
        <Reveal>
          <Headline eyebrow="Where it happens" hi="हर आवेदन एक" em="काउंटर से शुरू होता है।" en="Most Indians who apply for a pension, scholarship or certificate never touch the portal. An operator at a counter like this types it for them — in English, from dictation in a dialect." />
        </Reveal>
        <Reveal className="mt-14">
          <PhotoPanel />
        </Reveal>
      </Section>

      {/* Problem in numbers */}
      <Section className="border-t border-line">
        <Reveal>
          <Headline eyebrow="The problem" hi="एक गलती," em="दूसरा चक्कर।" en="Errors are found only after the government rejects the form — and the applicant pays for another trip." />
        </Reveal>
        <div className="mt-16 grid gap-4 md:grid-cols-3">
          {[
            ["5 lakh+", "Common Service Centre outlets listed nationally", "plus state kiosks and cyber cafés near every college and bus stand"],
            ["53,000+", "kiosks in a single state network", "MP Online, as listed by the network"],
            ["0", "chances for the applicant to check", "the form is in English; the person who knows the answers can't read it"],
          ].map(([n, a, b]) => (
            <Reveal key={n} className="rounded-[24px] border border-line bg-surface p-7 shadow-[0_1px_2px_rgba(26,23,20,0.04)]">
              <p className="font-display text-[64px] leading-none text-ink">{n}</p>
              <p className="mt-4 text-[15px] font-medium">{a}</p>
              <p className="mt-1 text-[13.5px] text-ink-muted">{b}</p>
            </Reveal>
          ))}
        </div>
        <p className="mt-4 text-[12px] text-ink-faint">Outlet counts from public network listings; to be re-verified with CSC SPV and MPOnline.</p>
      </Section>

      {/* Messy to clean */}
      <Section id="how" className="grid items-center gap-16 lg:grid-cols-2">
        <Reveal>
          <Headline eyebrow="01 · Speak" hi="बोलते जाइए।" em="हम साफ़ लिखेंगे।" en="The operator asks, the applicant answers — in any order, in their own language. Fillers drop, self-corrections are caught, numbers are understood." />
          <ul className="mt-9 space-y-3.5 text-[15px]">
            {["Hindi, Tamil, Bengali, Marathi, Telugu and 6 more — mixed with English, auto-detected", "“25,000, nahi nahi, 28,000” keeps only the correction", "Each field fills while the answer is still being spoken"].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ok-soft text-ok">
                  <Check size={12} strokeWidth={3} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal>
          <MessyToClean />
        </Reveal>
      </Section>

      {/* Speed */}
      <Section className="grid items-center gap-16 lg:grid-cols-2">
        <Reveal className="lg:order-2">
          <Headline eyebrow="02 · Faster" hi="चार गुना कम" em="समय।" en="Fewer minutes per form means more forms per hour on deadline days — and more income for the operator." />
        </Reveal>
        <Reveal className="rounded-[28px] border border-line bg-surface p-8 shadow-float lg:order-1">
          <SpeedBars />
        </Reveal>
      </Section>

      {/* Guard */}
      <Section className="grid items-center gap-16 lg:grid-cols-2">
        <Reveal>
          <Headline eyebrow="03 · Approved, not just filled" hi="गलती" em="Submit से पहले पकड़ो।" en="Rejection Guard checks eligibility, formats and names across documents before the form leaves the counter — with a one-click fix." />
        </Reveal>
        <Reveal>
          <GuardMoment />
        </Reveal>
      </Section>

      {/* Read-back */}
      <Section className="grid items-center gap-16 lg:grid-cols-2">
        <Reveal className="lg:order-2">
          <Headline eyebrow="04 · Confirmed by voice" hi="जो बोला," em="वही सुना।" en="The application is read back in the applicant's language. The person who can't read English becomes the final checker — and confirms by voice." />
        </Reveal>
        <Reveal className="lg:order-1">
          <ReadbackMoment />
        </Reveal>
      </Section>

      {/* Family */}
      <Section className="border-t border-line">
        <Reveal>
          <Headline eyebrow="05 · Remembered" hi="दूसरी बार," em="20 सेकंड।" en="Families come back for income certificates, scholarships and pensions. With consent, their verified profile is remembered — on the operator's PC." />
        </Reveal>
        <div className="mt-16 grid gap-4 md:grid-cols-4">
          {[
            ["Aadhaar QR", "Optional: scan once for verified spellings"],
            ["Voice lookup", "“Ramesh Kumar, Sehore wale” finds the family"],
            ["Queue pre-fill", "People in line speak on their own phone"],
            ["Tracker", "Application numbers and WhatsApp updates"],
          ].map(([a, b]) => (
            <Reveal key={a} className="rounded-[24px] border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(26,23,20,0.04)]">
              <p className="text-[15px] font-semibold">{a}</p>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{b}</p>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Personas (illustrative) */}
      <Section>
        <Reveal>
          <Headline eyebrow="Who it's for" hi="काउंटर के दोनों" em="तरफ़ के लोग।" en="Built for the operator who types, and the applicant who can't check the English form." center />
        </Reveal>
        <div className="mt-16 grid gap-4 md:grid-cols-3">
          {[
            ["RS", "Ravi", "CSC operator, Sehore", "“On scholarship deadline days I can't type fast enough. If the form fills while they talk, I take more people before closing.”"],
            ["KB", "Kamla Bai", "Applicant, 64", "“I can't read what he types. When it is read back to me in Hindi, I know my name is right.”"],
            ["SC", "Sunil", "Owns four cyber cafés", "“I want to know which counter gets rejections, and why — before the customer comes back angry.”"],
          ].map(([ini, name, role, quote]) => (
            <Reveal key={name} className="flex flex-col rounded-[24px] border border-line bg-surface p-7 shadow-[0_1px_2px_rgba(26,23,20,0.04)]">
              <p className="text-pretty font-display text-[24px] leading-snug">{quote}</p>
              <div className="mt-auto flex items-center gap-3 pt-8">
                <span className="grid size-10 place-items-center rounded-full bg-surface-2 text-[13px] font-semibold text-ink-muted">{ini}</span>
                <span>
                  <span className="block text-[14px] font-medium">{name}</span>
                  <span className="block text-[12.5px] text-ink-muted">{role}</span>
                </span>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-4 text-center text-[12px] text-ink-faint">Illustrative personas, not customer testimonials. Field interviews with operators are in progress.</p>
      </Section>

      {/* Trust */}
      <Section id="trust" className="border-t border-line">
        <Reveal>
          <Headline eyebrow="Trust" hi="नागरिक का डेटा," em="काउंटर पर ही।" en="Designed around the principles of India's Digital Personal Data Protection Act, 2023. Legal review before pilots." />
        </Reveal>
        <div className="mt-16 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            [UserCheck, "A human submits", "No automatic submission, no captcha solving, no scraping."],
            [Lock, "Local, encrypted vault", "AES-256 with a device-bound key. Nothing stored on our servers."],
            [Fingerprint, "Aadhaar last 4 only", "The QR gives verified spellings; the number itself is never kept."],
            [ShieldCheck, "Consent and expiry", "Profiles saved only with consent and deleted after a year."],
          ].map(([Icon, a, b]) => {
            const I = Icon as typeof Lock;
            return (
              <Reveal key={a as string} className="rounded-[24px] border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(26,23,20,0.04)]">
                <span className="grid size-10 place-items-center rounded-2xl bg-surface-2 text-ink">
                  <I size={18} />
                </span>
                <p className="mt-5 text-[15px] font-semibold">{a as string}</p>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{b as string}</p>
              </Reveal>
            );
          })}
        </div>
      </Section>

      {/* Built on */}
      <Section className="border-t border-line">
        <Reveal>
          <Headline eyebrow="Engines" hi="भारत की भाषा," em="भरोसेमंद इंजन।" en="Every engine sits behind one interface with an automatic fallback — the counter never stops if a provider does." />
        </Reveal>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            ["Sarvam AI", "Indian-language speech-to-text with language detection, and natural voices for the read-back"],
            ["Gemini", "Turns the conversation into verified fields and reads passbooks and certificates; falls back across models"],
            ["Built-in engines", "Browser speech and an instant rule-based extractor for 11 languages — no keys, no cost"],
          ].map(([a, b]) => (
            <Reveal key={a} className="rounded-[24px] border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(26,23,20,0.04)]">
              <p className="text-[15px] font-semibold">{a}</p>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{b}</p>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Pricing */}
      <Section id="pricing" className="border-t border-line">
        <Reveal>
          <Headline eyebrow="Pricing" hi="एक फॉर्म की कमाई में," em="पूरे महीने का प्लान।" en="Pilot pricing, to be validated with operators." />
        </Reveal>
        <div className="mt-14 grid gap-4 md:grid-cols-4">
          {[
            ["Free", "₹0", "For new operators", ["Limited forms / month", "Voice intake", "Fill engine"]],
            ["Operator", "₹299/mo", "Single kiosk or café", ["Unlimited forms", "Rejection Guard", "Family profiles", "Queue pre-fill"]],
            ["Team", "₹999/mo", "Multi-centre owners", ["Everything in Operator", "Multiple operators", "Centre dashboard"]],
            ["State", "Talk to us", "Networks & agencies", ["Recipe governance", "Rejection analytics", "On-premise option"]],
          ].map(([name, price, who, feats], k) => (
            <Reveal key={name as string} className={`relative rounded-[24px] border p-7 ${k === 1 ? "border-ink bg-ink text-paper shadow-float" : "border-line bg-surface"}`}>
              {k === 1 && <span className="absolute right-5 top-5 rounded-full bg-voice px-2.5 py-0.5 text-[11px] font-medium text-white">Recommended</span>}
              <p className="text-[15px] font-semibold">{name as string}</p>
              <p className="mt-3 font-display text-[44px] leading-none">{price as string}</p>
              <p className={`mt-2 text-[13px] ${k === 1 ? "text-paper/70" : "text-ink-muted"}`}>{who as string}</p>
              <ul className="mt-6 space-y-2 text-[13.5px]">
                {(feats as string[]).map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check size={15} className={`mt-0.5 shrink-0 ${k === 1 ? "text-voice" : "text-ok"}`} /> {f}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* FAQ */}
      <Section className="border-t border-line">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <Headline eyebrow="FAQ" hi="अच्छे" em="सवाल।" en="Good questions, straight answers." />
          </Reveal>
          <div className="divide-y divide-line rounded-[24px] border border-line bg-surface">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15.5px] font-medium">
                  {q}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-24">
        <Reveal className="relative overflow-hidden rounded-[36px] bg-ink px-8 py-20 text-center text-paper sm:py-28">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_0%,rgba(255,107,61,0.22),transparent_70%)]" />
          <h2 className="relative font-display text-[48px] leading-[1.02] sm:text-[76px]">
            <span className="hindi" style={{ fontFamily: "var(--font-serif)" }}>
              आप बोलते हैं।
              <br />
              <em className="text-voice">फॉर्म भर जाता है।</em>
            </span>
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-[16.5px] text-paper/70">Try the full counter: ask, answer, watch Rejection Guard catch a mistake, hear the read-back, and fill the form.</p>
          <Link href="/app" className="relative mt-10 inline-flex h-14 items-center gap-2 rounded-full bg-paper px-8 text-[16px] font-medium text-ink transition-transform hover:-translate-y-0.5">
            Open the counter <ArrowRight size={17} />
          </Link>
        </Reveal>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-5 py-10 text-[13px] text-ink-muted">
          <Logo />
          <span>Built for the Wispr Flow × Scaler hackathon · Public infrastructure &amp; civic services</span>
          <a href={REPO} className="ml-auto inline-flex items-center gap-1.5 transition-colors hover:text-ink">
            <Code size={15} /> Source
          </a>
        </div>
      </footer>
    </div>
  );
}
