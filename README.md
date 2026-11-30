# Kiosk Copilot — *Bolo, form bhar jaayega.*

**The multilingual voice copilot for the operators who fill India's government forms for others — and get them approved the first time.**

The operator asks, the applicant answers in their own language, fields fill live, Rejection Guard catches mistakes before Submit, the applicant confirms a read-back in their language, and one click fills the portal. A human always submits.

- **Live demo:** https://kiosk-copilot.vercel.app
- **Video:** https://youtu.be/eBlpDoo2avY
- **Product doc:** idea, features, submission plan and finale build (shared separately)

![Landing](docs/screenshots/landing.jpg)

## Run it (one command, no keys)

```bash
docker compose up --build
```

Open **http://localhost:3000**, then **/app** for the counter. It runs fully **without a `.env` file** on free in-browser engines. Use Chrome or Edge for voice.

Optional keys (copy `.env.example` to `.env`):

| Variable | Unlocks |
| --- | --- |
| `SARVAM_API_KEY` | Accurate speech-to-text in Indian languages and natural read-back voice |
| `GEMINI_API_KEY` | Speech → verified fields, document photo reading |
| `ANTHROPIC_API_KEY` | Optional alternative for understanding and documents |

Keys stay on the server. A per-IP limit and a daily cap (`DAILY_REQUEST_CAP`) protect a public link; the app falls back to the free engines automatically.

Without Docker: `npm ci` → `npm run dev`. Tests: `npm test` (89 unit tests), `npm run e2e`, `npm run eval` (field accuracy, writes `docs/eval.md`).

## Try the golden path

1. Open **/app**, pick **पेंशन**. Optionally press **A** → *Demo card (synthetic)* to scan a demo Aadhaar.
2. Press **Space** once and hold a natural conversation: the operator asks "नाम बताइए", "जन्म तिथि?", "आमदनी कितनी है?" in any order, the applicant answers. The asked field glows and fills live; the mic closes when the form is complete. No mic? Click *Play a sample … counter conversation*.
3. **Rejection Guard** flags the passbook name vs Aadhaar → one-click fix.
4. Press **R** → Hindi read-back → say "हाँ" (saved as proof).
5. Press **F** → the practice portal fills; type the captcha and Submit. The application lands in the **Tracker**.

![Counter](docs/screenshots/counter.jpg)

## Features

- **Conversation voice intake** — operator asks, applicant answers, any order; self-corrections, spoken numbers, Hinglish.
- **11 languages, auto-detected** — Hindi, Marathi, Bengali, Tamil, Telugu, Gujarati, Kannada, Malayalam, Punjabi, Odia, English.
- **Aadhaar Secure QR** — verified name, DOB, gender, address; only the last 4 digits kept.
- **Rejection Guard** — eligibility, formats, documents, Indian name matching (Kamla Bai ↔ Kamlabai, Mohd ↔ Mohammad), year-of-birth policy.
- **Document Doctor** (`/app/doctor`) — mismatches across a family's documents and what to fix first, where.
- **Read-back with proof** — in the applicant's language; their spoken "हाँ" saved with time and fingerprint.
- **Family vault, tracker, WhatsApp updates, eligibility advisor, queue pre-fill, business console, photo formatter.**
- **Chrome extension (MVP)** in [`extension/`](extension) — stays synced with the counter and fills other portal tabs by matching labels. Load it via `chrome://extensions` → Developer mode → Load unpacked.

## Architecture

Next.js 15 + TypeScript, Tailwind, Framer Motion. `src/core` holds the framework-free engine (extractor, recipes, Rejection Guard, name matching, Aadhaar QR, read-back, fill). `src/app/api` proxies Sarvam and Gemini with fallbacks. **No database server**: citizen data is encrypted in the operator's browser (AES-256 device key).

## Finale build

The demo counter shows the full flow. At the finale, the **Chrome extension becomes the product**: an always-on copilot on every government portal (like Wispr Flow's bar) that scans the page, listens, checks and fills that tab — with a growing recipe library and an outcome loop that teaches Rejection Guard. See [`BUILD_STATUS.md`](BUILD_STATUS.md).

## Honest notes

The practice portal is a generic demo form, not a government site. Eligibility thresholds are demo values. All demo names and records are synthetic. Chrome's free speech engine uses Google's service; Sarvam is the India-first path.
