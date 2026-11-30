# Kiosk Copilot accuracy eval

Generated 2026-11-30 by `npm run eval`.

**Engine:** rule-based extractor and name normaliser only — no API keys. With keys, Gemini/Claude refine fields after this pass, so live accuracy is higher. Inputs are transcripts, so speech-recognition errors are not measured here.

## Field extraction (exact match after normalising case and spaces)

| Language | Utterances | Fields expected | Correct | Accuracy |
| --- | --- | --- | --- | --- |
| Hindi | 16 | 27 | 27 | 100% |
| English | 5 | 12 | 12 | 100% |
| Marathi | 3 | 6 | 6 | 100% |
| Bengali | 3 | 6 | 6 | 100% |
| Tamil | 3 | 6 | 6 | 100% |
| Telugu | 3 | 5 | 5 | 100% |
| Gujarati | 3 | 5 | 5 | 100% |
| **All** | **36** | **67** | **67** | **100%** |

## Name matcher (same / variant / different)

| Pairs | Correct | Accuracy |
| --- | --- | --- |
| 20 | 20 | 100% |

## Misses

- none
