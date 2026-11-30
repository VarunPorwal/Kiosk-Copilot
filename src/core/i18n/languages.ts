/**
 * Shared language contract for the multilingual build. Every layer (browser
 * speech, server STT/TTS, extractor, read-back, UI) refers to languages by
 * these BCP-47 codes.
 */
export type LangCode = "hi-IN" | "mr-IN" | "bn-IN" | "ta-IN" | "te-IN" | "gu-IN" | "kn-IN" | "ml-IN" | "pa-IN" | "od-IN" | "en-IN";

export interface Language {
  code: LangCode;
  /** Name in its own script, shown in the picker. */
  native: string;
  english: string;
  /** Unicode script block of the language, used for transliteration. */
  script: "Deva" | "Beng" | "Taml" | "Telu" | "Gujr" | "Knda" | "Mlym" | "Guru" | "Orya" | "Latn";
  /** Code passed to the browser's Web Speech API. */
  browserSpeech: string;
}

export const LANGUAGES: Language[] = [
  { code: "hi-IN", native: "हिन्दी", english: "Hindi", script: "Deva", browserSpeech: "hi-IN" },
  { code: "mr-IN", native: "मराठी", english: "Marathi", script: "Deva", browserSpeech: "mr-IN" },
  { code: "bn-IN", native: "বাংলা", english: "Bengali", script: "Beng", browserSpeech: "bn-IN" },
  { code: "ta-IN", native: "தமிழ்", english: "Tamil", script: "Taml", browserSpeech: "ta-IN" },
  { code: "te-IN", native: "తెలుగు", english: "Telugu", script: "Telu", browserSpeech: "te-IN" },
  { code: "gu-IN", native: "ગુજરાતી", english: "Gujarati", script: "Gujr", browserSpeech: "gu-IN" },
  { code: "kn-IN", native: "ಕನ್ನಡ", english: "Kannada", script: "Knda", browserSpeech: "kn-IN" },
  { code: "ml-IN", native: "മലയാളം", english: "Malayalam", script: "Mlym", browserSpeech: "ml-IN" },
  { code: "pa-IN", native: "ਪੰਜਾਬੀ", english: "Punjabi", script: "Guru", browserSpeech: "pa-IN" },
  { code: "od-IN", native: "ଓଡ଼ିଆ", english: "Odia", script: "Orya", browserSpeech: "or-IN" },
  { code: "en-IN", native: "English", english: "English", script: "Latn", browserSpeech: "en-IN" },
];

export const DEFAULT_LANG: LangCode = "hi-IN";

export function getLanguage(code: string | undefined): Language {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

/** Guesses the language of a transcript from its script (Devanagari → Hindi). */
export function detectScriptLanguage(text: string): LangCode | null {
  const ranges: [RegExp, LangCode][] = [
    [/[ঀ-৿]/, "bn-IN"],
    [/[஀-௿]/, "ta-IN"],
    [/[ఀ-౿]/, "te-IN"],
    [/[઀-૿]/, "gu-IN"],
    [/[ಀ-೿]/, "kn-IN"],
    [/[ഀ-ൿ]/, "ml-IN"],
    [/[਀-੿]/, "pa-IN"],
    [/[଀-୿]/, "od-IN"],
    [/[ऀ-ॿ]/, "hi-IN"],
  ];
  for (const [re, code] of ranges) if (re.test(text)) return code;
  return /[a-z]/i.test(text) ? null : null;
}
