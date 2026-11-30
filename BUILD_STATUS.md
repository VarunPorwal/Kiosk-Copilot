# Build status

Live tracker of what is built and what remains. Updated with every push.

**Legend:** ✅ built and verified · 🟡 built, needs keys or real-world check · ⬜ not started

## Core engine (`src/core`)

| Item | Status | Notes |
| --- | --- | --- |
| Hinglish extractor (names, dates, money, digits, IFSC, bank, category, gender, course, marks) | ✅ | Devanagari + Latin; spoken Hindi numbers; self-corrections; < 5 ms per call |
| Devanagari → Latin name transliteration with schwa deletion | ✅ | Sarvam transliteration used when keyed (planned) |
| 3 recipes: Old Age Pension, Post-Matric Scholarship, Income Certificate | ✅ | Thresholds are demo values, marked `demoRule` |
| Rejection Guard: formats, eligibility, cross-document name match, documents, one-click fixes | ✅ | |
| Aadhaar Secure QR decoder + synthetic demo QR | ✅ | UIDAI signature verification ⬜ |
| Source priority merge (Aadhaar > document > profile > voice) with conflicts | ✅ | |
| Hindi read-back builder + yes/no confirmation | ✅ | |
| Eligibility advisor | ✅ | |
| DOM fill engine (React-safe native setters, selects, radios, dates) | ✅ | |
| Unit tests | ✅ | 21 passing (`npm test`) |

## Server (`src/app/api`, `src/server`)

| Item | Status | Notes |
| --- | --- | --- |
| `/api/health` provider status | ✅ | |
| `/api/stt` Sarvam speech-to-text | 🟡 | Waiting for `SARVAM_API_KEY` to verify model name / response shape |
| `/api/tts` Sarvam Hindi voice | 🟡 | Same |
| `/api/extract` Claude refine pass (structured outputs, low effort, server-side fallbacks) | 🟡 | Waiting for `ANTHROPIC_API_KEY` |
| `/api/vision` Claude document reading | 🟡 | Route and counter capture built; waiting for key |
| Per-IP rate limit + daily cap with automatic fallback | ✅ | |
| Queue API + SSE stream | ✅ | |

## App

| Item | Status | Notes |
| --- | --- | --- |
| Design system (tokens, light/dark, Inter + Instrument Serif + Noto Devanagari, self-hosted) | ✅ | |
| Counter: split view, Copilot pill with live waveform, live caption + tags | ✅ | |
| Living field cards (type-in, source chip, confidence ring, inline edit, conflicts) | ✅ | |
| Guard verdict pill + issue list with fixes + override with reason | ✅ | |
| Read-back (karaoke highlight) + voice confirm | ✅ | Browser voice; Sarvam voice 🟡 |
| Fill sweep into Practice Portal + fill report | ✅ | |
| Portal submit → auto-saved application number | ✅ | |
| Submit sheet: WhatsApp confirmation, consent-gated family save, scheme suggestions | ✅ | |
| Aadhaar scanner (camera, upload, demo card) | ✅ | |
| Family finder (voice + text) | ✅ | |
| Sample utterance for demos without a mic | ✅ | Plays a real operator–applicant conversation; works without Aadhaar |
| Counter conversation: operator asks, applicant answers, field fills | ✅ | One press keeps the mic on; the asked field glows "सुन रहा हूँ"; question words never leak into values (63 unit tests) |
| Families page, Tracker, Vocabulary, Business Console (3 charts), Settings | ✅ | |
| Queue board + applicant mobile page + rush mode | ✅ | |
| Photo & signature formatter | ✅ | |
| Landing page with live hero demo and product moments | ✅ | |
| Responsive phone layout (counter view switch, bottom nav) and dark mode | ✅ | Checked at 390px wide and in dark mode |
| Document photo capture in the counter (uses `/api/vision`) | 🟡 | Built; reading needs `ANTHROPIC_API_KEY` |
| Onboarding and PIN lock | Removed | Taken out to keep the demo fast; `/app` opens straight into the counter |
| Chrome extension (side panel, label-based smart fill on any portal) | ✅ | Tested on a table-layout state-portal fixture: 9/9 matching fields, captcha and confirm-account left alone (`npm run e2e:extension`) |
| Streaming Sarvam STT over WebSocket | ⬜ | Browser partials already give live fields |

## Ship

| Item | Status | Notes |
| --- | --- | --- |
| `docker-compose.yml`, Dockerfile (standalone), `.env.example` | ✅ | |
| Production build (`npm run build`) | ✅ | |
| Fresh-clone `docker compose up` test | 🟡 | Standalone server (what the image runs) verified with no keys; full `docker compose up` still to run on a machine with Docker |
| Live deployment (Vercel / Render) | ⬜ | |
| README with screenshots | ✅ | |
| Demo video, pitch deck | ⬜ | Later, per plan |

## Next stage (after the hackathon)

| Item | Plan |
| --- | --- |
| Extension = the full copilot on the real portal | Voice capture, live fields, Rejection Guard, read-back and fill all run in Chrome's side panel on the government site's own tab. |
| App = everything around it | Aadhaar QR, family vault, Document Doctor, tracker, queue, console and settings stay in the web app. |
| MVP for the demo | Current build: voice flow in the counter tab with the practice portal; the extension fills other tabs from the synced applicant. |
