"use client";
/**
 * Multilingual bridge for the app layer.
 *
 * Calls Agent B's language-aware core exports when present
 * (askFor, buildReadback(…, lang), parseConfirmation(…, lang),
 * extractFields(…, {lang})) and falls back to local behaviour otherwise, so the
 * app keeps working whichever lands first.
 */
import * as readback from "@/core/readback";
import { extractFields as coreExtract, type ExtractOptions } from "@/core/extractor/hinglish";
import { DEFAULT_LANG, LANGUAGES, detectScriptLanguage, getLanguage, type LangCode } from "@/core/i18n/languages";
import type { Extraction, FieldMap, Recipe } from "@/core/types";

export { LANGUAGES, DEFAULT_LANG, getLanguage, detectScriptLanguage, type LangCode };

type ReadbackLine = { field: string; text: string };
type RB = {
  askFor?: (fieldKey: string, lang: LangCode) => string | undefined | null;
  buildReadback: (recipe: Recipe, fields: FieldMap, nameHi?: string, lang?: LangCode) => ReadbackLine[];
  parseConfirmation: (text: string, lang?: LangCode) => "yes" | "no" | null;
};
const rb = readback as unknown as RB;

// ---------- extraction ----------

export function extractIn(text: string, opts: ExtractOptions & { lang: LangCode }): Extraction {
  // `lang` is understood by Agent B's extractor; older extractors ignore it.
  const withLang: ExtractOptions = opts;
  return coreExtract(text, withLang);
}

// ---------- questions ----------

export function askIn(recipe: Recipe, fieldKey: string, lang: LangCode): string | null {
  const viaCore = rb.askFor?.(fieldKey, lang);
  if (viaCore) return viaCore;
  // TODO(agent-b): remove once `askFor(fieldKey, lang)` is exported from src/core/readback.ts
  const def = recipe.fields.find((f) => f.key === fieldKey);
  if (!def?.ask) return null;
  return lang === "en-IN" ? def.ask.en : def.ask.hi;
}

// ---------- read-back ----------

export function readbackIn(recipe: Recipe, fields: FieldMap, nameHi: string | undefined, lang: LangCode): ReadbackLine[] {
  // Agent B's buildReadback takes a 4th `lang` argument; the current one ignores it (Hindi).
  const lines = rb.buildReadback(recipe, fields, lang === "hi-IN" || lang === "mr-IN" ? nameHi : undefined, lang);
  if (lang === "en-IN" && lines[0]?.text.includes("आवेदन")) {
    // TODO(agent-b): English read-back from core once buildReadback(…, "en-IN") is localized.
    return [
      { field: "_intro", text: `${recipe.title.en} application. Please listen carefully.` },
      ...recipe.fields.filter((d) => fields[d.key]?.value).map((d) => ({ field: d.key, text: `${d.label.en}: ${fields[d.key].value}.` })),
      { field: "_outro", text: "Is everything correct? Please say yes or no." },
    ];
  }
  return lines;
}

// ---------- confirmation ----------

const YES_NO: Record<string, { yes: string[]; no: string[] }> = {
  "hi-IN": { yes: ["हाँ", "हां", "सही", "ठीक", "बिल्कुल", "haan", "sahi", "theek"], no: ["नहीं", "नही", "गलत", "nahi", "galat"] },
  "mr-IN": { yes: ["होय", "हो", "बरोबर", "हं"], no: ["नाही", "चूक"] },
  "bn-IN": { yes: ["হ্যাঁ", "হাঁ", "ঠিক", "সঠিক"], no: ["না", "ভুল"] },
  "ta-IN": { yes: ["ஆம்", "ஆமா", "சரி"], no: ["இல்லை", "தவறு"] },
  "te-IN": { yes: ["అవును", "సరే", "సరైనది"], no: ["కాదు", "లేదు", "తప్పు"] },
  "gu-IN": { yes: ["હા", "બરાબર", "સાચું"], no: ["ના", "ખોટું"] },
  "kn-IN": { yes: ["ಹೌದು", "ಸರಿ"], no: ["ಇಲ್ಲ", "ತಪ್ಪು"] },
  "ml-IN": { yes: ["അതെ", "ശരി"], no: ["ഇല്ല", "തെറ്റ്"] },
  "pa-IN": { yes: ["ਹਾਂ", "ਠੀਕ", "ਸਹੀ"], no: ["ਨਹੀਂ", "ਗਲਤ"] },
  "od-IN": { yes: ["ହଁ", "ଠିକ"], no: ["ନା", "ଭୁଲ"] },
  "en-IN": { yes: ["yes", "correct", "right", "ok"], no: ["no", "wrong", "incorrect"] },
};

export function confirmIn(text: string, lang: LangCode): "yes" | "no" | null {
  const core = rb.parseConfirmation(text, lang);
  if (core) return core;
  const t = text.toLowerCase();
  const sets = [YES_NO[lang], YES_NO["en-IN"], YES_NO["hi-IN"]].filter(Boolean);
  for (const s of sets) if (s.no.some((w) => t.includes(w))) return "no";
  for (const s of sets) if (s.yes.some((w) => t.includes(w))) return "yes";
  return null;
}

// ---------- short applicant-facing phrases ----------

const PHRASES: Record<string, { wrongWhich: string; sayYesNo: string; confirmed: string }> = {
  "hi-IN": { wrongWhich: "कौन सी जानकारी गलत है? बोलकर सुधारिए।", sayYesNo: "हाँ / नहीं बोलिए", confirmed: "पुष्टि हो गई ✓" },
  "mr-IN": { wrongWhich: "कोणती माहिती चुकीची आहे? बोलून दुरुस्त करा.", sayYesNo: "होय / नाही बोला", confirmed: "खात्री झाली ✓" },
  "bn-IN": { wrongWhich: "কোন তথ্যটি ভুল? বলে ঠিক করুন।", sayYesNo: "হ্যাঁ / না বলুন", confirmed: "নিশ্চিত হয়েছে ✓" },
  "ta-IN": { wrongWhich: "எந்த தகவல் தவறு? சொல்லி திருத்துங்கள்.", sayYesNo: "ஆம் / இல்லை சொல்லுங்கள்", confirmed: "உறுதி செய்யப்பட்டது ✓" },
  "te-IN": { wrongWhich: "ఏ సమాచారం తప్పు? చెప్పి సరిచేయండి.", sayYesNo: "అవును / కాదు చెప్పండి", confirmed: "నిర్ధారించబడింది ✓" },
  "gu-IN": { wrongWhich: "કઈ માહિતી ખોટી છે? બોલીને સુધારો.", sayYesNo: "હા / ના બોલો", confirmed: "પુષ્ટિ થઈ ✓" },
  "kn-IN": { wrongWhich: "ಯಾವ ಮಾಹಿತಿ ತಪ್ಪು? ಹೇಳಿ ಸರಿಪಡಿಸಿ.", sayYesNo: "ಹೌದು / ಇಲ್ಲ ಹೇಳಿ", confirmed: "ದೃಢಪಡಿಸಲಾಗಿದೆ ✓" },
  "ml-IN": { wrongWhich: "ഏത് വിവരമാണ് തെറ്റ്? പറഞ്ഞ് തിരുത്തൂ.", sayYesNo: "അതെ / ഇല്ല പറയൂ", confirmed: "സ്ഥിരീകരിച്ചു ✓" },
  "pa-IN": { wrongWhich: "ਕਿਹੜੀ ਜਾਣਕਾਰੀ ਗਲਤ ਹੈ? ਬੋਲ ਕੇ ਠੀਕ ਕਰੋ।", sayYesNo: "ਹਾਂ / ਨਹੀਂ ਬੋਲੋ", confirmed: "ਪੁਸ਼ਟੀ ਹੋ ਗਈ ✓" },
  "od-IN": { wrongWhich: "କେଉଁ ତଥ୍ୟ ଭୁଲ? କହି ସଂଶୋଧନ କରନ୍ତୁ।", sayYesNo: "ହଁ / ନା କୁହନ୍ତୁ", confirmed: "ନିଶ୍ଚିତ ହେଲା ✓" },
  "en-IN": { wrongWhich: "Which detail is wrong? Please say the correction.", sayYesNo: "Say yes / no", confirmed: "Confirmed ✓" },
};

export function phrase(lang: LangCode, key: keyof (typeof PHRASES)["hi-IN"]): string {
  return (PHRASES[lang] ?? PHRASES["hi-IN"])[key];
}

// ---------- sample utterances (synthetic people) ----------

const PENSION_SAMPLES: Partial<Record<LangCode, string>> = {
  "hi-IN":
    "मेरा मोबाइल नंबर 98270 41563 है, बैंक एसबीआई आष्टा, खाता नंबर 3012 4578 901, IFSC SBIN0030127, पासबुक में नाम कमला बाई वर्मा, साल की आमदनी पच्चीस हज़ार, नहीं नहीं, अट्ठाईस हज़ार",
  "mr-IN": "माझा मोबाईल नंबर 98220 31457 आहे, बँक ऑफ महाराष्ट्र, खाते क्रमांक 6012 3456 789, IFSC MAHB0000123, पासबुकवर नाव कमलाबाई वर्मा, वार्षिक उत्पन्न तीस हजार",
  "bn-IN": "আমার মোবাইল নম্বর 98300 12345, ব্যাংক এসবিআই, অ্যাকাউন্ট নম্বর 3012 4578 901, IFSC SBIN0030127, পাসবুকে নাম কমলাবাই বর্মা, বছরে আয় পঁচিশ হাজার",
  "ta-IN": "என் மொபைல் எண் 98400 12345, வங்கி எஸ்பிஐ, கணக்கு எண் 3012 4578 901, IFSC SBIN0030127, பாஸ்புக்கில் பெயர் கமலாபாய் வர்மா, ஆண்டு வருமானம் இருபத்தைந்தாயிரம்",
  "te-IN": "నా మొబైల్ నంబర్ 98490 12345, బ్యాంక్ ఎస్‌బీఐ, ఖాతా సంఖ్య 3012 4578 901, IFSC SBIN0030127, పాస్‌బుక్‌లో పేరు కమలాబాయి వర్మ, సంవత్సర ఆదాయం ఇరవై ఐదు వేలు",
  "gu-IN": "મારો મોબાઇલ નંબર 98250 12345 છે, બેંક એસબીઆઈ, ખાતા નંબર 3012 4578 901, IFSC SBIN0030127, પાસબુકમાં નામ કમલાબાઈ વર્મા, વાર્ષિક આવક પચીસ હજાર",
  "en-IN": "My mobile number is 98270 41563, bank SBI Ashta, account number 3012 4578 901, IFSC SBIN0030127, name in passbook Kamla Bai Verma, annual income twenty five thousand, no sorry, twenty eight thousand",
};

const SCHOLARSHIP_SAMPLES: Partial<Record<LangCode, string>> = {
  "hi-IN": "मेरा नाम पूजा यादव है, पिता का नाम रामप्रसाद यादव, ओबीसी, मोबाइल 91790 22831, BA second year, पिछली परीक्षा में 78 प्रतिशत, Government college Sehore, साल की आमदनी एक लाख बीस हज़ार",
  "en-IN": "My name is Pooja Yadav, father's name Ramprasad Yadav, OBC, mobile 91790 22831, BA second year, 78 percent in the last exam, Government college Sehore, annual income one lakh twenty thousand",
};

const INCOME_SAMPLES: Partial<Record<LangCode, string>> = {
  "hi-IN": "मेरा मोबाइल 98270 41563 है, साल की आमदनी पच्चीस हज़ार, पेंशन के लिए चाहिए",
  "en-IN": "My mobile is 98270 41563, annual income twenty five thousand, needed for pension",
};

export function sampleFor(recipeId: string, lang: LangCode): { text: string; lang: LangCode } {
  const table = recipeId === "post-matric-scholarship" ? SCHOLARSHIP_SAMPLES : recipeId === "income-certificate" ? INCOME_SAMPLES : PENSION_SAMPLES;
  if (table[lang]) return { text: table[lang]!, lang };
  return { text: table["hi-IN"]!, lang: "hi-IN" };
}

// ---------- applicant phone page strings ----------

export interface ApplicantStrings {
  title: string;
  subtitle: string;
  which: string;
  example: string;
  tapToSpeak: string;
  tapToStop: string;
  send: string;
  sending: string;
  sent: string;
  yourToken: string;
  goToCounter: string;
}

const APPLICANT: Partial<Record<LangCode, ApplicantStrings>> = {
  "hi-IN": { title: "कतार में बैठे-बैठे अपनी जानकारी बोलिए", subtitle: "काउंटर पर पहुँचने तक आपका फॉर्म तैयार रहेगा।", which: "कौन सा काम है?", example: "जैसे: “मेरा नाम पूजा यादव है, पिता का नाम रामप्रसाद यादव, मोबाइल 9179022831…”", tapToSpeak: "बोलने के लिए दबाइए", tapToStop: "बोलिए… फिर रोकने के लिए दबाइए", send: "काउंटर पर भेजें", sending: "भेज रहे हैं…", sent: "भेज दिया!", yourToken: "आपका टोकन नंबर", goToCounter: "अपनी बारी आने पर काउंटर पर जाइए।" },
  "en-IN": { title: "Speak your details while you wait", subtitle: "Your form will be ready by the time you reach the counter.", which: "What do you need?", example: "e.g. “My name is Pooja Yadav, father's name Ramprasad Yadav, mobile 9179022831…”", tapToSpeak: "Tap to speak", tapToStop: "Speak… then tap to stop", send: "Send to the counter", sending: "Sending…", sent: "Sent!", yourToken: "Your token number", goToCounter: "Go to the counter when your number is called." },
  "mr-IN": { title: "रांगेत बसूनच तुमची माहिती सांगा", subtitle: "काउंटरवर पोहोचेपर्यंत तुमचा फॉर्म तयार असेल.", which: "कोणते काम आहे?", example: "उदा: “माझं नाव सुनील पाटील, वडिलांचं नाव गणेश पाटील, मोबाईल 9822031457…”", tapToSpeak: "बोलण्यासाठी दाबा", tapToStop: "बोला… मग थांबवण्यासाठी दाबा", send: "काउंटरला पाठवा", sending: "पाठवत आहे…", sent: "पाठवले!", yourToken: "तुमचा टोकन क्रमांक", goToCounter: "तुमचा नंबर आल्यावर काउंटरवर या." },
  "bn-IN": { title: "লাইনে বসেই আপনার তথ্য বলুন", subtitle: "কাউন্টারে পৌঁছানোর আগেই আপনার ফর্ম তৈরি থাকবে।", which: "কোন কাজ?", example: "যেমন: “আমার নাম রিনা দাস, বাবার নাম গোপাল দাস, মোবাইল 9830012345…”", tapToSpeak: "বলতে চাপুন", tapToStop: "বলুন… তারপর থামাতে চাপুন", send: "কাউন্টারে পাঠান", sending: "পাঠানো হচ্ছে…", sent: "পাঠানো হয়েছে!", yourToken: "আপনার টোকেন নম্বর", goToCounter: "আপনার নম্বর ডাকলে কাউন্টারে আসুন।" },
  "ta-IN": { title: "வரிசையில் இருந்தபடியே உங்கள் விவரங்களைச் சொல்லுங்கள்", subtitle: "கவுண்டருக்கு வருவதற்குள் உங்கள் படிவம் தயாராக இருக்கும்.", which: "என்ன வேலை?", example: "உதா: “என் பெயர் முருகன் செல்வம், அப்பா பெயர் செல்வராஜ், மொபைல் 9840012345…”", tapToSpeak: "பேச அழுத்தவும்", tapToStop: "பேசுங்கள்… நிறுத்த அழுத்தவும்", send: "கவுண்டருக்கு அனுப்பு", sending: "அனுப்புகிறது…", sent: "அனுப்பப்பட்டது!", yourToken: "உங்கள் டோக்கன் எண்", goToCounter: "உங்கள் எண் அழைக்கப்படும்போது கவுண்டருக்கு வாருங்கள்." },
  "te-IN": { title: "క్యూలో ఉండగానే మీ వివరాలు చెప్పండి", subtitle: "కౌంటర్‌కు చేరేసరికి మీ ఫారం సిద్ధంగా ఉంటుంది.", which: "ఏ పని కావాలి?", example: "ఉదా: “నా పేరు లక్ష్మి రెడ్డి, నాన్న పేరు వెంకట్ రెడ్డి, మొబైల్ 9849012345…”", tapToSpeak: "మాట్లాడటానికి నొక్కండి", tapToStop: "మాట్లాడండి… ఆపడానికి నొక్కండి", send: "కౌంటర్‌కు పంపండి", sending: "పంపుతోంది…", sent: "పంపబడింది!", yourToken: "మీ టోకెన్ నంబర్", goToCounter: "మీ నంబర్ పిలిచినప్పుడు కౌంటర్‌కు రండి." },
};

export function applicantStrings(lang: LangCode): ApplicantStrings {
  return APPLICANT[lang] ?? APPLICANT["en-IN"]!;
}

export const APPLICANT_LANGS: LangCode[] = ["hi-IN", "mr-IN", "bn-IN", "ta-IN", "te-IN", "en-IN"];

/** "हिन्दी" / "தமிழ்" label for a code. */
export function nativeName(code: string | null | undefined): string {
  return getLanguage(code ?? DEFAULT_LANG).native;
}

/** CSS class for script-appropriate fonts. */
export function scriptClass(code: LangCode): string {
  const s = getLanguage(code).script;
  return s === "Deva" ? "hindi" : s === "Latn" ? "" : "indic";
}

export function isLangCode(x: unknown): x is LangCode {
  return typeof x === "string" && LANGUAGES.some((l) => l.code === x);
}

/** Normalises "ta", "ta-IN", "or-IN", "Tamil" … into one of our LangCodes. */
export function toLangCode(x: string | null | undefined): LangCode | null {
  if (!x) return null;
  const v = x.trim();
  if (isLangCode(v)) return v;
  const lower = v.toLowerCase();
  if (lower.startsWith("or")) return "od-IN";
  const byPrefix = LANGUAGES.find((l) => l.code.slice(0, 2) === lower.slice(0, 2));
  if (byPrefix) return byPrefix.code;
  const byName = LANGUAGES.find((l) => l.english.toLowerCase() === lower);
  return byName?.code ?? null;
}
