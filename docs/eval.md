# Kiosk Copilot accuracy eval

Generated 2026-11-30 by `npm run eval`.

**Engine:** rule-based extractor and name normaliser only — no API keys. With keys, Gemini/Claude refine fields after this pass, so live accuracy is higher. Inputs are transcripts, so speech-recognition errors are not measured here.

## Field extraction (exact match after normalising case and spaces)

| Language | Utterances | Fields expected | Correct | Accuracy |
| --- | --- | --- | --- | --- |
| Hindi | 16 | 27 | 24 | 89% |
| English | 5 | 12 | 12 | 100% |
| Marathi | 3 | 6 | 6 | 100% |
| Bengali | 3 | 6 | 6 | 100% |
| Tamil | 3 | 6 | 6 | 100% |
| Telugu | 3 | 5 | 3 | 60% |
| Gujarati | 3 | 5 | 4 | 80% |
| **All** | **36** | **67** | **61** | **91%** |

## Name matcher (same / variant / different)

| Pairs | Correct | Accuracy |
| --- | --- | --- |
| 20 | 20 | 100% |

## Misses

- fraction lakh · annualIncome: expected "150000", got "100000"
- monthly income said before the trigger · annualIncome: expected "60000", got "5000"
- mobile digit by digit in words · mobile: expected "9827041563", got "—"
- intro · name: expected "Lakshmi Reddy", got "Lakshmi Reddi"
- intro · fatherName: expected "Venkat Reddy", got "Venkat Reddi"
- income · annualIncome: expected "25000", got "1000"
