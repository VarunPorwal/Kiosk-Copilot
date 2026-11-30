import Link from "next/link";
import { ArrowRight, Code, Fingerprint, Lock, ShieldCheck, UserCheck } from "lucide-react";
import { Logo } from "@/components/Logo";
import { HeroDemo } from "@/components/landing/HeroDemo";
import { GuardMoment, MessyToClean, ReadbackMoment } from "@/components/landing/Moments";
import { Reveal } from "@/components/landing/Reveal";
import { Ribbon } from "@/components/landing/Ribbon";
import { IndiaMap } from "@/components/landing/IndiaMap";
import { ServiceCards } from "@/components/landing/ServiceCards";
import { FloatingCTA } from "@/components/landing/FloatingCTA";

const REPO = "https://github.com/VarunPorwal/kiosk-copilot";

/** Tiny tracked eyebrow with a recording-style timecode. */
function Eyebrow({ tc, children, dark }: { tc?: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`tc flex items-center gap-3 ${dark ? "text-paper/60" : "text-ink-muted"}`}>
      {tc && (
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 ${dark ? "border-paper/25" : "border-ink/20"}`}>
          <span className="size-1.5 rounded-full bg-[#e5484d]" />
          {tc}
        </span>
      )}
      {children}
    </p>
  );
}

/** Serif headline: a plain line, then an italic line. Optional Devanagari echo underneath. */
function Title({ a, em, hi, className = "", size = "md" }: { a: React.ReactNode; em: React.ReactNode; hi?: string; className?: string; size?: "md" | "lg" }) {
  return (
    <div className={className}>
      <h2 className={`font-display text-balance ${size === "lg" ? "text-[48px] sm:text-[84px]" : "text-[42px] sm:text-[64px]"}`}>
        {a}
        <br />
        <em>{em}</em>
      </h2>
      {hi && <p className="hindi mt-3 text-[18px] opacity-60" style={{ fontFamily: "var(--font-serif)" }}>{hi}</p>}
    </div>
  );
}

const TICKER = ["naam?", "मोबाइल नंबर बोलिए", "aamdani kitni hai?", "உங்கள் பெயர் என்ன?", "Rejection Guard ✓", "ব্যাংকের নাম?", "हाँ, सही है", "janm tithi?", "Hindi read-back", "ఖాతా నంబర్?", "One-click portal fill", "पता बताइए"];

const FAQ = [
  ["Does it submit forms by itself?", "No. Kiosk Copilot fills the fields; the operator always handles captcha, OTP, uploads, payment and the Submit button. No bots run on government sites."],
  ["Does the operator have to ask in a fixed order?", "No. The operator asks naturally — “naam?”, “mobile?”, “aamdani?” — in any order, and each answer lands in the field that was just asked about."],
  ["Which languages?", "Hindi, Marathi, Bengali, Tamil, Telugu, Gujarati, Kannada, Malayalam, Punjabi, Odia and English, including code-mixed speech like Hinglish. The language is detected automatically."],
  ["Where is citizen data stored?", "Encrypted in the operator's own browser with a device-bound key, only with the applicant's consent. Our server only relays speech to the speech engine and keeps no copies."],
  ["What about Aadhaar?", "Optional. Scanning the Secure QR gives verified spellings; only the last 4 digits are kept. Without Aadhaar, the applicant simply says the details."],
  ["Does it work without API keys?", "Yes. Built-in engines run in the browser. Sarvam and Gemini keys raise accuracy; if a provider fails, the app falls back automatically."],
];

const PLANS: [string, string, string, string[]][] = [
  ["Free", "₹0", "New operators", ["Limited forms / month", "Voice intake", "Fill engine"]],
  ["Operator", "₹299", "One kiosk or café", ["Unlimited forms", "Rejection Guard", "Family profiles", "Queue pre-fill"]],
  ["Team", "₹999", "Multi-centre owners", ["Everything in Operator", "Multiple operators", "Centre dashboard"]],
  ["State", "Let's talk", "Networks & agencies", ["Recipe governance", "Rejection analytics", "On-premise option"]],
];

export default function Landing() {
  return (
    <div className="overflow-x-clip bg-paper">
      {/* Announcement */}
      <div className="bg-green px-4 py-3 text-center text-[13.5px] font-medium text-paper">
        <span className="hindi">नया</span> · Rejection Guard now checks passbook names against Aadhaar.{" "}
        <Link href="/app" className="ml-1 inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline">
          Try the counter <ArrowRight size={13} />
        </Link>
      </div>

      {/* Nav in a bordered container */}
      <nav className="sticky top-3 z-40 mx-auto mt-4 max-w-[920px] px-4">
        <div className="flex h-[62px] items-center gap-3 rounded-[14px] border-[1.5px] border-line-strong bg-paper/90 pl-4 pr-2 backdrop-blur-xl">
          <Link href="/" aria-label="Kiosk Copilot home">
            <Logo />
          </Link>
          <div className="ml-3 hidden rounded-full bg-surface-2 p-1 text-[13.5px] lg:flex">
            <Link href="/app" className="rounded-full bg-paper px-3.5 py-1 font-medium shadow-[0_1px_2px_rgba(0,0,0,0.08)]">Counter</Link>
            <Link href="/app/doctor" className="rounded-full px-3.5 py-1 text-ink-muted hover:text-ink">Doctor</Link>
          </div>
          <div className="ml-auto hidden items-center gap-6 text-[14px] text-ink-muted md:flex">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#languages" className="hover:text-ink">Languages</a>
            <a href="#pricing" className="hover:text-ink">Pricing</a>
          </div>
          <Link href="/app" className="btn-lav ml-auto h-11 px-4 text-[14px] md:ml-2">
            Open the counter
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <header className="relative pt-14 text-center sm:pt-16">
        <Eyebrow>
          <span className="mx-auto">Kiosk Copilot · voice for India&apos;s form counters</span>
        </Eyebrow>
        <h1 className="font-display mx-auto mt-5 px-4 text-[60px] sm:text-[104px]">
          Bolo, form
          <br />
          <em>bhar jaayega.</em>
        </h1>
        <p className="hindi mt-4 text-[20px] text-ink-muted sm:text-[24px]" style={{ fontFamily: "var(--font-serif)" }}>
          बोलो, फॉर्म भर जाएगा।
        </p>
        <p className="mx-auto mt-6 max-w-[520px] px-5 text-pretty text-[18px] leading-snug">
          The operator asks. The applicant answers in their own language. Fields fill live, and mistakes are caught <span className="serif-em text-[21px]">before</span> Submit.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 px-4">
          <Link href="/app" className="btn-lav h-12 px-6 text-[15px]">
            Open the counter <ArrowRight size={16} />
          </Link>
          <a href="#try" className="inline-flex h-12 items-center rounded-[10px] px-4 text-[15px] font-medium underline decoration-ink/30 underline-offset-[6px] hover:decoration-ink">
            Try it with your voice
          </a>
        </div>
        <p className="mt-4 px-4 text-[13px] text-ink-muted">Runs in the browser · 11 Indian languages · a human always submits</p>
        <Ribbon />
      </header>

      {/* Ticker */}
      <div className="-mt-2 border-y-[1.5px] border-ink bg-lav py-3.5">
        <div className="kc-marquee flex gap-10 whitespace-nowrap">
          {[...TICKER, ...TICKER].map((t, k) => (
            <span key={k} className="hindi indic flex items-center gap-10 text-[17px] font-medium">
              {t}
              <span className="text-ink/40">✳</span>
            </span>
          ))}
        </div>
      </div>

      {/* Live demo */}
      <section id="try" className="dotgrid">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 sm:py-32 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <Eyebrow tc="00:07">Live demo · your mic</Eyebrow>
            <Title
              className="mt-6"
              a={
                <>
                  Just <span className="filler">um</span> talk.
                </>
              }
              em="Watch it fill."
              hi="बोलिए — फॉर्म अपने आप भरेगा।"
            />
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-muted">
              Press the pill and speak Hindi, Tamil or Bengali — name, mobile, income, bank. The same extractor the counter uses fills each field while you&apos;re still talking.
            </p>
          </Reveal>
          <Reveal>
            <HeroDemo />
          </Reveal>
        </div>
      </section>

      {/* India map — dark band */}
      <section id="languages" className="relative mx-2 overflow-hidden rounded-[40px] bg-[#0f1311] text-paper sm:mx-4 sm:rounded-[64px]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_55%_at_75%_40%,rgba(3,120,100,0.45),transparent_70%),radial-gradient(40%_40%_at_10%_100%,rgba(235,217,255,0.12),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 sm:py-28 lg:grid-cols-[1fr_0.9fr]">
          <div>
            <Eyebrow tc="00:21" dark>
              Languages
            </Eyebrow>
            <h2 className="mt-6 text-[44px] font-semibold leading-[0.98] tracking-[-0.045em] sm:text-[68px]">
              India fills forms
              <br />
              <em className="font-display text-[1.08em] font-normal tracking-[-0.02em] text-lav">in 11 languages.</em>
            </h2>
            <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-paper/70">
              Hindi, Tamil, Bengali and eight more — mixed with English, detected automatically. The applicant speaks the way they speak; the form gets clean English.
            </p>
            <div className="mt-10 grid grid-cols-3 divide-x divide-paper/15 border-t border-paper/15 pt-6">
              {[
                ["Languages", "11 + Hinglish"],
                ["Field order", "Any order"],
                ["API keys", "Not required"],
              ].map(([k, v]) => (
                <div key={k} className="px-4 first:pl-0">
                  <p className="tc text-[10px] text-paper/50">{k}</p>
                  <p className="mt-1 text-[16px] font-semibold sm:text-[18px]">{v}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <IndiaMap />
            <p className="tc mt-4 text-center text-[9.5px] text-paper/35">
              Illustrative map · 11 supported languages
            </p>
          </div>
        </div>
      </section>

      {/* Services 01–05 */}
      <section id="how" className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
        <Reveal className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <Eyebrow tc="00:37">What it fills</Eyebrow>
            <Title className="mt-6" a="Five counters," em="one copilot." />
          </div>
          <p className="max-w-sm text-[16px] leading-relaxed text-ink-muted">The forms people queue for most — and the two checks that keep them from coming back rejected.</p>
        </Reveal>
        <ServiceCards />
      </section>

      {/* Feature rows */}
      <section className="mx-auto max-w-6xl space-y-28 px-5 pb-28 sm:space-y-40 sm:pb-40">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <Eyebrow tc="00:52">Speak</Eyebrow>
            <Title
              className="mt-6"
              a={
                <>
                  Say it <span className="filler hindi">मतलब</span> messy.
                </>
              }
              em="Get it clean."
              hi="बोलते जाइए। हम साफ़ लिखेंगे।"
            />
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-muted">Fillers drop. “25,000, nahi nahi, 28,000” keeps only the correction. Numbers spoken in words land as digits.</p>
          </Reveal>
          <Reveal>
            <MessyToClean />
          </Reveal>
        </div>

        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal className="lg:order-2">
            <Eyebrow tc="01:14">Rejection Guard</Eyebrow>
            <Title className="mt-6" a="Catch the mistake" em="before Submit." hi="गलती Submit से पहले पकड़ो।" />
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-muted">Eligibility, formats and names across documents are checked before the form leaves the counter — with a one-click fix.</p>
          </Reveal>
          <Reveal className="lg:order-1">
            <GuardMoment />
          </Reveal>
        </div>

        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <Eyebrow tc="01:40">Read-back</Eyebrow>
            <Title className="mt-6" a="What you said" em="is what we heard." hi="जो बोला, वही सुना।" />
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-muted">The application is read back in the applicant&apos;s language. The person who can&apos;t read the English form becomes the final checker — and confirms by voice.</p>
          </Reveal>
          <Reveal>
            <ReadbackMoment />
          </Reveal>
        </div>
      </section>

      {/* 4x — deep green panel */}
      <section className="mx-2 rounded-[40px] bg-green px-5 pb-6 pt-24 text-paper sm:mx-4 sm:rounded-[64px] sm:pt-32">
        <Reveal className="mx-auto max-w-4xl text-center">
          <p className="tc text-paper/55">Target · to be measured in operator pilots</p>
          <h2 className="font-display mt-6 text-[56px] sm:text-[104px]">
            4x faster <em>than typing</em>
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-paper/75">Fewer minutes per form means more people served before closing on deadline days — and more income for the operator.</p>
        </Reveal>
        <div className="mx-auto mt-16 grid max-w-6xl gap-3 md:grid-cols-[0.42fr_1fr]">
          <div className="flex min-h-[300px] flex-col items-center rounded-[32px] border-2 border-paper/15 px-6 pt-10 text-center">
            <p className="text-[16px] text-paper/70">Typing it in</p>
            <p className="font-display mt-1 text-[56px]">~8 min</p>
            <p className="mt-auto pb-8 text-[14px] text-paper/40">per form · illustrative</p>
          </div>
          <div className="relative flex min-h-[300px] flex-col items-center overflow-hidden rounded-[32px] bg-[linear-gradient(160deg,#0c6b5e,#05332d_60%,#021f1b)] px-6 pt-10 text-center">
            <div className="ht pointer-events-none absolute inset-0 opacity-50" style={{ ["--ht-dot" as string]: "rgba(235,217,255,0.5)" }} />
            <p className="relative text-[16px] text-paper/80">Speaking with Kiosk Copilot</p>
            <p className="font-display relative mt-1 text-[56px]">~2 min</p>
            <svg viewBox="0 0 900 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-x-0 bottom-0 h-[170px] w-full" aria-hidden>
              <path id="kc-arc" d="M -20 150 C 200 40, 700 40, 920 150" fill="none" />
              <text fontSize="21" fill="#fffdeb" fontWeight="500">
                <textPath href="#kc-arc" startOffset="0">
                  <animate attributeName="startOffset" from="-900" to="0" dur="24s" repeatCount="indefinite" />
                  <tspan className="hindi">नाम कमला बाई वर्मा · मोबाइल 98260 41275 · आय ₹28,000 · बैंक ग्रामीण बैंक · पता सीहोर · नाम कमला बाई वर्मा · मोबाइल 98260 41275 · आय ₹28,000 · बैंक ग्रामीण बैंक · पता सीहोर ·</tspan>
                </textPath>
              </text>
              <g transform="translate(405 140)">
                <rect width="90" height="48" rx="24" fill="#171713" stroke="#fffdeb" strokeWidth="2.5" />
                {[12, 20, 14, 24, 16, 10, 18, 8].map((h, k) => (
                  <rect key={k} x={22 + k * 6} y={24 - h / 2} width="3" height={h} rx="1.5" fill="#fffdeb" />
                ))}
              </g>
            </svg>
          </div>
        </div>

        {/* Trust inside the green panel */}
        <div className="mx-auto max-w-6xl py-24 sm:py-32">
          <Reveal>
            <Eyebrow tc="02:05" dark>
              Privacy
            </Eyebrow>
            <h2 className="font-display mt-6 text-[42px] sm:text-[64px]">
              Citizen data stays
              <br />
              <em>at the counter.</em>
            </h2>
            <p className="mt-5 max-w-xl text-[16.5px] text-paper/70">Designed around the principles of India&apos;s Digital Personal Data Protection Act, 2023. Legal review before pilots.</p>
          </Reveal>
          <div className="mt-14 grid gap-px overflow-hidden rounded-[24px] border border-paper/15 bg-paper/15 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [UserCheck, "A human submits", "No automatic submission, no captcha solving, no scraping."],
              [Lock, "Encrypted locally", "AES-256 with a device-bound key. Nothing stored on our servers."],
              [Fingerprint, "Aadhaar last 4 only", "The QR gives verified spellings; the number itself is never kept."],
              [ShieldCheck, "Consent + expiry", "Profiles saved only with consent and deleted after a year."],
            ].map(([Icon, a, b]) => {
              const I = Icon as typeof Lock;
              return (
                <div key={a as string} className="bg-green p-6">
                  <span className="grid size-11 place-items-center rounded-full bg-lav text-ink">
                    <I size={19} />
                  </span>
                  <p className="mt-5 text-[16px] font-semibold">{a as string}</p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-paper/65">{b as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing — tickets */}
      <section id="pricing" className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
        <Reveal className="mb-14 text-center">
          <p className="tc text-ink-muted">Pricing · pilot, to be validated with operators</p>
          <h2 className="font-display mt-6 text-[42px] sm:text-[64px]">
            One form&apos;s fee
            <br />
            <em>pays for the month.</em>
          </h2>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map(([name, price, who, feats], k) => {
            const hot = k === 1;
            return (
              <Reveal key={name} className={`relative flex flex-col rounded-[20px] border-[1.5px] border-ink ${hot ? "bg-lav" : "bg-surface"}`}>
                <div className="p-6 pb-5">
                  <div className="flex items-center justify-between">
                    <p className="tc">{name}</p>
                    <p className="tc text-ink-faint">№ 0{k + 1}</p>
                  </div>
                  <p className="font-display mt-5 text-[52px] leading-none">
                    {price}
                    {price.startsWith("₹") && price !== "₹0" && <span className="text-[20px] text-ink-muted">/mo</span>}
                  </p>
                  <p className="mt-2 text-[13.5px] text-ink-muted">{who}</p>
                </div>
                {/* Perforation with notches */}
                <div className="relative h-4">
                  <span className="absolute -left-[9px] top-0 size-4 rounded-full border-[1.5px] border-ink bg-paper [clip-path:inset(0_0_0_50%)]" />
                  <span className="absolute -right-[9px] top-0 size-4 rounded-full border-[1.5px] border-ink bg-paper [clip-path:inset(0_50%_0_0)]" />
                  <span className="absolute inset-x-4 top-1/2 border-t-[1.5px] border-dashed border-ink/35" />
                </div>
                <ul className="space-y-2 p-6 pt-4 text-[14px]">
                  {feats.map((f) => (
                    <li key={f} className="flex gap-2">
                      <span className="text-ink-faint">—</span> {f}
                    </li>
                  ))}
                </ul>
                {hot && <span className="tc absolute -top-3 left-6 rounded-full border-[1.5px] border-ink bg-ink px-2.5 py-1 text-[10px] text-paper">Most counters</span>}
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-5 pb-24 sm:pb-32">
        <Reveal className="mb-10">
          <Eyebrow tc="02:48">FAQ</Eyebrow>
          <h2 className="font-display mt-6 text-[42px] sm:text-[64px]">
            Good questions, <em>straight answers.</em>
          </h2>
        </Reveal>
        <div className="border-t-[1.5px] border-ink">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group border-b border-line-strong py-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[20px] font-medium tracking-tight sm:text-[23px]">
                {q}
                <span className="grid size-9 shrink-0 place-items-center rounded-full border-[1.5px] border-ink text-[20px] leading-none transition-transform duration-300 group-open:rotate-45 group-open:bg-lav">+</span>
              </summary>
              <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-ink-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="px-2 pb-4 sm:px-4">
        <div className="relative overflow-hidden rounded-[40px] bg-[#0f1311] px-6 py-24 text-center text-paper sm:rounded-[64px] sm:py-36">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_65%_at_50%_100%,rgba(3,120,100,0.55),transparent_70%)]" />
          <p className="tc relative text-paper/55">Ready when the queue is</p>
          <h2 className="font-display relative mt-6 text-[52px] sm:text-[110px]">
            You ask.
            <br />
            <em className="text-lav">They answer.</em>
          </h2>
          <p className="hindi relative mt-5 text-[22px] text-paper/70" style={{ fontFamily: "var(--font-serif)" }}>
            आप पूछिए। फॉर्म भर जाएगा।
          </p>
          <Link href="/app" className="btn-lav relative mt-10 h-14 px-8 text-[16px]">
            Open the counter <ArrowRight size={17} />
          </Link>
          <p className="relative mt-4 text-[13px] text-paper/45">Free · no sign-up · works without API keys</p>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-5 pb-28 pt-12">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[13.5px] text-ink-muted">
          <Logo className="text-ink" />
          <Link href="/app" className="hover:text-ink">Counter</Link>
          <Link href="/app/doctor" className="hover:text-ink">Document Doctor</Link>
          <Link href="/app/queue" className="hover:text-ink">Queue</Link>
          <a href={REPO} className="inline-flex items-center gap-1.5 hover:text-ink">
            <Code size={14} /> Source
          </a>
          <span className="sm:ml-auto">Built for the Wispr Flow × Scaler hackathon</span>
        </div>
        <p className="hindi mt-10 select-none text-[22vw] font-semibold leading-[0.8] tracking-[-0.04em] text-ink/[0.06] sm:text-[180px]" aria-hidden>
          बोलो।
        </p>
      </footer>

      <FloatingCTA />
    </div>
  );
}
