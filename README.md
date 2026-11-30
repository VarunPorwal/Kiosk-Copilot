# Kiosk Copilot — *Bolo, form bhar jaayega.*

**The voice copilot for India's form-filling counters.** The applicant speaks in Hindi or Hinglish, the operator reviews *verified* fields, Rejection Guard catches mistakes before Submit, the applicant hears the form read back in Hindi, and one click fills the portal.

> Wispr Flow lets professionals stop typing for themselves. Kiosk Copilot lets operators stop typing for others.

![Landing](docs/screenshots/landing.png)

## Run it (one command, no keys)

```bash
docker compose up --build
```

Open **http://localhost:3000**. The app starts and works fully **without a `.env` file**: voice runs on the browser's speech recognition and the instant built-in Hinglish extractor. Use **Chrome or Edge** for live voice.

Optional premium engines: copy `.env.example` to `.env` and add keys.

| Variable | Unlocks |
| --- | --- |
| `SARVAM_API_KEY` | Accurate Hindi / Hinglish speech-to-text and a natural Hindi read-back voice |
| `ANTHROPIC_API_KEY` | Claude refine pass (speech → verified fields) and document photo reading |

Keys are read only on the server and never reach the browser. A per-IP rate limit and a daily cap protect a public deployment; when the cap is reached the app falls back to the built-in engines automatically.

### Without Docker

```bash
npm ci
npm run dev        # http://localhost:3000
npm test           # 21 core unit tests
npm run e2e        # golden-path browser test (dev server running)
```

## Try the 90-second golden path

1. Open **/app** (the Counter).
2. Press **A** → *Demo card (synthetic)* — name, date of birth and address arrive from the Aadhaar Secure QR with an **Aadhaar** source tag.
3. Press **Space** and speak, e.g. *“मेरा मोबाइल नंबर 98270 41563 है, बैंक एसबीआई आष्टा, खाता नंबर 30124578901, पासबुक में नाम कमला बाई वर्मा, साल की आमदनी पच्चीस हज़ार, नहीं नहीं, अट्ठाईस हज़ार”*. Fields fill **while you speak**; the self-correction is caught. No mic? Click *Play a sample Hindi utterance*.
4. **Rejection Guard** turns red: the passbook name is spelt differently from Aadhaar. Click **आधार वाली स्पेलिंग लगाएँ** — it turns green.
5. Press **R** — the application is read back in Hindi, field by field; answer *“हाँ”*.
6. Press **F** — the practice portal fills itself. Type the captcha and click **Submit**.
7. The application number is saved to the **Tracker**; save the family (with consent) and the next form for them takes seconds (**/** to find a family).

![Counter](docs/screenshots/counter-guard.png)

## Fill real portals: the Chrome extension

The counter fills the practice portal directly. For any other portal, use the side-panel extension in [`extension/`](extension):

1. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `extension` folder.
2. In the counter, capture the applicant as usual, then click the **side-panel icon** next to *सुनाएँ* (it appears once the extension is installed).
3. Open the portal in another tab, click the Kiosk Copilot toolbar icon, and press **Fill this page**.

The extension matches fields by their labels, ids and placeholders in English and Hindi, including table layouts. It never touches captcha, OTP, password, upload or "confirm account" fields. Any field it can't place can be copied with one click.

## What's inside

| Area | Highlights |
| --- | --- |
| **Voice intake** | Live captions, fields fill on partial transcripts, spoken Hindi numbers (“pachchees hazaar”), self-corrections (“nahi nahi”), filler removal, follow-up questions for missing fields |
| **Verified identity** | Aadhaar Secure QR decoding (camera / upload); only the last 4 digits kept; source chip and confidence ring on every field; voice never overwrites Aadhaar |
| **Rejection Guard** | Formats (IFSC, mobile, PIN, account), eligibility (age, income, category), cross-document name match with Jaro-Winkler, required documents; one-click fixes; logged overrides |
| **Read-back** | Hindi read-back with karaoke highlighting; dates, money and digits spoken naturally; voice confirmation |
| **Fill engine** | React-safe native setters, selects, radios, dates; visible fill sweep; captcha, OTP, uploads and Submit always stay human |
| **Family vault** | AES-256-GCM with a non-extractable device key in IndexedDB; consent-gated; voice search; eligibility suggestions |
| **Queue pre-fill** | Shop QR → applicant speaks on their phone → draft appears on the operator's board in real time (SSE) |
| **Business console** | Forms per day, minutes per form, rejections prevented by reason, earnings |
| **Photo tool** | Crop, resize and compress to portal limits, in the browser |

## Architecture

- **Next.js 15 (App Router) + TypeScript**, Tailwind CSS v4, Framer Motion, Radix, Recharts.
- `src/core` — framework-free engine (extractor, recipes, guard, Aadhaar QR, read-back, fill). Shared by the app, API routes and tests.
- `src/server` — provider config, rate limiting, Claude client, queue store.
- `src/app/api` — `health`, `stt`, `tts`, `extract`, `vision`, `queue`.
- **No database server.** Citizen data is local-first and encrypted in the operator's browser; the queue is in memory.

**Speed design:** the instant extractor runs in milliseconds on every partial transcript, so fields appear while the applicant is still talking. The Claude refine pass runs once in the background and only upgrades fields. Read-back audio is prefetched while Rejection Guard is resolved.

## What it depends on

| Dependency | Used for | If it gets costly or stops |
| --- | --- | --- |
| Browser Web Speech API | Free live captions | Typed input always works; Sarvam / Bhashini for production |
| Sarvam AI | Hindi STT and TTS | Bhashini's government-hosted models; self-hosted open Indic ASR |
| Claude (Anthropic) | Refining fields, reading documents | Built-in rule extractor covers the top forms with no model |

## Honest notes

- The **practice portal** is a generic demo form, not a government website. Real portals are filled through recipes and the Chrome extension (roadmap).
- Eligibility thresholds are **demo values** and must be checked against current state notifications.
- All names and records in the demo are **synthetic**. The demo Aadhaar QR has no valid UIDAI signature.
- Chrome's speech recognition sends audio to Google's speech service; use the Sarvam engine where data must stay with Indian providers.

See [`BUILD_STATUS.md`](BUILD_STATUS.md) for what is built and what remains.
