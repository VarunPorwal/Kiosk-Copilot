/**
 * Applicant-facing wording in every supported language: field labels, form
 * titles, read-back lines, follow-up questions and yes/no words. Kept short
 * and polite, the way a kiosk operator would say it.
 */
import type { Recipe } from "../types";
import { RECIPES } from "../recipes";
import { DEFAULT_LANG, type LangCode } from "./languages";

const FIELD_KEYS = [
  "name", "fatherName", "dob", "gender", "category", "mobile", "aadhaarLast4", "village", "district", "pin",
  "bankName", "accountNumber", "ifsc", "accountHolderName", "annualIncome", "institute", "course", "marks", "purpose",
] as const;

export interface LangStrings {
  labels: Record<string, string>;
  /** Form titles by recipe id. */
  titles: Record<string, string>;
  intro: (title: string) => string;
  outro: string;
  ask: (label: string) => string;
  whichWrong: string;
  yes: string[];
  no: string[];
  months: string[];
  gender: Record<string, string>;
  general: string;
  rupees: string;
  percent: string;
  yearOnly: (y: number) => string;
  /** Sentence terminator. */
  stop: string;
}

const zip = (vals: string[]) => Object.fromEntries(FIELD_KEYS.map((k, i) => [k, vals[i]]));
const titles = (pension: string, scholarship: string, income: string) => ({
  "old-age-pension": pension,
  "post-matric-scholarship": scholarship,
  "income-certificate": income,
});

const fromRecipes = (lang: "hi" | "en") => {
  const out: Record<string, string> = {};
  for (const r of RECIPES) for (const f of r.fields) out[f.key] ??= f.label[lang];
  return out;
};

const HI_ASKS: Record<string, string> = {};
for (const r of RECIPES) for (const f of r.fields) if (f.ask) HI_ASKS[f.key] ??= f.ask.hi;

const STRINGS: Record<LangCode, LangStrings> = {
  "hi-IN": {
    labels: fromRecipes("hi"),
    titles: Object.fromEntries(RECIPES.map((r) => [r.id, r.title.hi])),
    intro: (t) => `${t} का आवेदन। कृपया ध्यान से सुनिए।`,
    outro: "क्या सब सही है? हाँ या नहीं बोलिए।",
    ask: (l) => `${l} बताइए?`,
    whichWrong: "कौन सी जानकारी गलत है? बोलकर सुधारिए।",
    yes: ["haan", "ha", "han", "sahi", "sahi hai", "theek", "thik", "bilkul", "yes", "correct", "हाँ", "हां", "सही", "ठीक", "बिल्कुल", "जी हाँ"],
    no: ["nahi", "nahin", "galat", "no", "wrong", "नहीं", "नही", "गलत"],
    months: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
    gender: { F: "महिला", M: "पुरुष", T: "ट्रांसजेंडर" },
    general: "सामान्य",
    rupees: "रुपये",
    percent: "प्रतिशत",
    yearOnly: (y) => `सन ${y}`,
    stop: "।",
  },
  "mr-IN": {
    labels: zip(["अर्जदाराचे नाव", "वडिलांचे / पतीचे नाव", "जन्मतारीख", "लिंग", "प्रवर्ग", "मोबाईल नंबर", "आधारचे शेवटचे 4 अंक", "गाव / वॉर्ड", "जिल्हा", "पिन कोड", "बँकेचे नाव", "खाते क्रमांक", "आयएफएससी कोड", "पासबुकवरील नाव", "कुटुंबाचे वार्षिक उत्पन्न", "शैक्षणिक संस्था", "अभ्यासक्रम", "मागील परीक्षेचे टक्के", "उद्देश"]),
    titles: titles("वृद्धापकाळ पेन्शन", "मॅट्रिकोत्तर शिष्यवृत्ती", "उत्पन्नाचा दाखला"),
    intro: (t) => `${t} अर्ज. कृपया लक्षपूर्वक ऐका.`,
    outro: "सगळं बरोबर आहे का? हो किंवा नाही म्हणा.",
    ask: (l) => `${l} सांगा?`,
    whichWrong: "कोणती माहिती चुकीची आहे? बोलून दुरुस्त करा.",
    yes: ["हो", "होय", "बरोबर", "ठीक"],
    no: ["नाही", "चूक", "चुकीचं"],
    months: ["जानेवारी", "फेब्रुवारी", "मार्च", "एप्रिल", "मे", "जून", "जुलै", "ऑगस्ट", "सप्टेंबर", "ऑक्टोबर", "नोव्हेंबर", "डिसेंबर"],
    gender: { F: "महिला", M: "पुरुष", T: "तृतीयपंथी" },
    general: "सर्वसाधारण",
    rupees: "रुपये",
    percent: "टक्के",
    yearOnly: (y) => `सन ${y}`,
    stop: ".",
  },
  "bn-IN": {
    labels: zip(["আবেদনকারীর নাম", "বাবা / স্বামীর নাম", "জন্ম তারিখ", "লিঙ্গ", "শ্রেণি", "মোবাইল নম্বর", "আধারের শেষ ৪টি সংখ্যা", "গ্রাম / ওয়ার্ড", "জেলা", "পিন কোড", "ব্যাঙ্কের নাম", "অ্যাকাউন্ট নম্বর", "আইএফএসসি কোড", "পাসবইয়ে নাম", "পরিবারের বার্ষিক আয়", "শিক্ষা প্রতিষ্ঠান", "কোর্স", "শেষ পরীক্ষার শতাংশ", "উদ্দেশ্য"]),
    titles: titles("বার্ধক্য ভাতা", "পোস্ট-ম্যাট্রিক বৃত্তি", "আয়ের শংসাপত্র"),
    intro: (t) => `${t} আবেদন। দয়া করে মন দিয়ে শুনুন।`,
    outro: "সব ঠিক আছে তো? হ্যাঁ অথবা না বলুন।",
    ask: (l) => `${l} বলুন?`,
    whichWrong: "কোন তথ্যটা ভুল? বলে ঠিক করে দিন।",
    yes: ["হ্যাঁ", "হ্যা", "ঠিক আছে", "ঠিক", "সঠিক"],
    no: ["না", "ভুল", "ঠিক নেই", "নেই"],
    months: ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"],
    gender: { F: "মহিলা", M: "পুরুষ", T: "তৃতীয় লিঙ্গ" },
    general: "সাধারণ",
    rupees: "টাকা",
    percent: "শতাংশ",
    yearOnly: (y) => `${y} সাল`,
    stop: "।",
  },
  "ta-IN": {
    labels: zip(["விண்ணப்பதாரர் பெயர்", "தந்தை / கணவர் பெயர்", "பிறந்த தேதி", "பாலினம்", "பிரிவு", "மொபைல் எண்", "ஆதார் கடைசி 4 இலக்கங்கள்", "கிராமம் / வார்டு", "மாவட்டம்", "பின் கோடு", "வங்கியின் பெயர்", "கணக்கு எண்", "ஐஎஃப்எஸ்சி குறியீடு", "பாஸ்புக்கில் உள்ள பெயர்", "குடும்ப ஆண்டு வருமானம்", "கல்வி நிறுவனம்", "படிப்பு", "கடைசி தேர்வு சதவீதம்", "நோக்கம்"]),
    titles: titles("முதியோர் ஓய்வூதியம்", "மெட்ரிக் பிந்தைய கல்வி உதவித்தொகை", "வருமானச் சான்றிதழ்"),
    intro: (t) => `${t} விண்ணப்பம். தயவுசெய்து கவனமாகக் கேளுங்கள்.`,
    outro: "எல்லாம் சரியா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.",
    ask: (l) => `${l} சொல்லுங்கள்?`,
    whichWrong: "எந்த தகவல் தவறு? சொல்லித் திருத்துங்கள்.",
    yes: ["ஆமாம்", "ஆம்", "சரி", "சரிதான்"],
    no: ["இல்லை", "தப்பு", "தவறு"],
    months: ["ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்", "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்"],
    gender: { F: "பெண்", M: "ஆண்", T: "மூன்றாம் பாலினம்" },
    general: "பொது",
    rupees: "ரூபாய்",
    percent: "சதவீதம்",
    yearOnly: (y) => `${y} ஆம் ஆண்டு`,
    stop: ".",
  },
  "te-IN": {
    labels: zip(["దరఖాస్తుదారు పేరు", "తండ్రి / భర్త పేరు", "పుట్టిన తేదీ", "లింగం", "వర్గం", "మొబైల్ నంబర్", "ఆధార్ చివరి 4 అంకెలు", "గ్రామం / వార్డు", "జిల్లా", "పిన్ కోడ్", "బ్యాంకు పేరు", "ఖాతా నంబర్", "ఐఎఫ్ఎస్సీ కోడ్", "పాస్‌బుక్‌లో పేరు", "కుటుంబ వార్షిక ఆదాయం", "విద్యాసంస్థ", "కోర్సు", "చివరి పరీక్ష శాతం", "ఉద్దేశ్యం"]),
    titles: titles("వృద్ధాప్య పింఛను", "పోస్ట్-మెట్రిక్ స్కాలర్‌షిప్", "ఆదాయ ధృవీకరణ పత్రం"),
    intro: (t) => `${t} దరఖాస్తు. దయచేసి శ్రద్ధగా వినండి.`,
    outro: "అంతా సరిగ్గా ఉందా? అవును లేదా కాదు అని చెప్పండి.",
    ask: (l) => `${l} చెప్పండి?`,
    whichWrong: "ఏ వివరం తప్పు? చెప్పి సరిచేయండి.",
    yes: ["అవును", "సరే", "సరి", "కరెక్ట్"],
    no: ["కాదు", "లేదు", "తప్పు"],
    months: ["జనవరి", "ఫిబ్రవరి", "మార్చి", "ఏప్రిల్", "మే", "జూన్", "జూలై", "ఆగస్టు", "సెప్టెంబర్", "అక్టోబర్", "నవంబర్", "డిసెంబర్"],
    gender: { F: "స్త్రీ", M: "పురుషుడు", T: "ట్రాన్స్‌జెండర్" },
    general: "జనరల్",
    rupees: "రూపాయలు",
    percent: "శాతం",
    yearOnly: (y) => `${y} సంవత్సరం`,
    stop: ".",
  },
  "gu-IN": {
    labels: zip(["અરજદારનું નામ", "પિતા / પતિનું નામ", "જન્મ તારીખ", "લિંગ", "વર્ગ", "મોબાઇલ નંબર", "આધારના છેલ્લા 4 અંક", "ગામ / વોર્ડ", "જિલ્લો", "પિન કોડ", "બેંકનું નામ", "ખાતા નંબર", "IFSC કોડ", "પાસબુકમાં નામ", "કુટુંબની વાર્ષિક આવક", "શૈક્ષણિક સંસ્થા", "અભ્યાસક્રમ", "છેલ્લી પરીક્ષાના ટકા", "હેતુ"]),
    titles: titles("વૃદ્ધાવસ્થા પેન્શન", "પોસ્ટ-મેટ્રિક શિષ્યવૃત્તિ", "આવકનો દાખલો"),
    intro: (t) => `${t} અરજી. કૃપા કરીને ધ્યાનથી સાંભળો.`,
    outro: "બધું બરાબર છે? હા કે ના બોલો.",
    ask: (l) => `${l} જણાવો?`,
    whichWrong: "કઈ માહિતી ખોટી છે? બોલીને સુધારો.",
    yes: ["હા", "બરાબર", "સાચું", "હાજી"],
    no: ["ના", "નહીં", "ખોટું"],
    months: ["જાન્યુઆરી", "ફેબ્રુઆરી", "માર્ચ", "એપ્રિલ", "મે", "જૂન", "જુલાઈ", "ઓગસ્ટ", "સપ્ટેમ્બર", "ઓક્ટોબર", "નવેમ્બર", "ડિસેમ્બર"],
    gender: { F: "સ્ત્રી", M: "પુરુષ", T: "ટ્રાન્સજેન્ડર" },
    general: "સામાન્ય",
    rupees: "રૂપિયા",
    percent: "ટકા",
    yearOnly: (y) => `સન ${y}`,
    stop: ".",
  },
  "kn-IN": {
    labels: zip(["ಅರ್ಜಿದಾರರ ಹೆಸರು", "ತಂದೆ / ಗಂಡನ ಹೆಸರು", "ಹುಟ್ಟಿದ ದಿನಾಂಕ", "ಲಿಂಗ", "ವರ್ಗ", "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ", "ಆಧಾರ್ ಕೊನೆಯ 4 ಅಂಕೆಗಳು", "ಗ್ರಾಮ / ವಾರ್ಡ್", "ಜಿಲ್ಲೆ", "ಪಿನ್ ಕೋಡ್", "ಬ್ಯಾಂಕ್ ಹೆಸರು", "ಖಾತೆ ಸಂಖ್ಯೆ", "ಐಎಫ್‌ಎಸ್‌ಸಿ ಕೋಡ್", "ಪಾಸ್‌ಬುಕ್‌ನಲ್ಲಿರುವ ಹೆಸರು", "ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ", "ಶಿಕ್ಷಣ ಸಂಸ್ಥೆ", "ಕೋರ್ಸ್", "ಕೊನೆಯ ಪರೀಕ್ಷೆಯ ಶೇಕಡಾ", "ಉದ್ದೇಶ"]),
    titles: titles("ವೃದ್ಧಾಪ್ಯ ವೇತನ", "ಮೆಟ್ರಿಕ್ ನಂತರದ ವಿದ್ಯಾರ್ಥಿವೇತನ", "ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ"),
    intro: (t) => `${t} ಅರ್ಜಿ. ದಯವಿಟ್ಟು ಗಮನವಿಟ್ಟು ಕೇಳಿ.`,
    outro: "ಎಲ್ಲವೂ ಸರಿಯಾಗಿದೆಯೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎಂದು ಹೇಳಿ.",
    ask: (l) => `${l} ಹೇಳಿ?`,
    whichWrong: "ಯಾವ ಮಾಹಿತಿ ತಪ್ಪಾಗಿದೆ? ಹೇಳಿ ಸರಿಪಡಿಸಿ.",
    yes: ["ಹೌದು", "ಸರಿ", "ಸರಿಯಾಗಿದೆ"],
    no: ["ಇಲ್ಲ", "ತಪ್ಪು", "ಅಲ್ಲ"],
    months: ["ಜನವರಿ", "ಫೆಬ್ರವರಿ", "ಮಾರ್ಚ್", "ಏಪ್ರಿಲ್", "ಮೇ", "ಜೂನ್", "ಜುಲೈ", "ಆಗಸ್ಟ್", "ಸೆಪ್ಟೆಂಬರ್", "ಅಕ್ಟೋಬರ್", "ನವೆಂಬರ್", "ಡಿಸೆಂಬರ್"],
    gender: { F: "ಮಹಿಳೆ", M: "ಪುರುಷ", T: "ತೃತೀಯ ಲಿಂಗಿ" },
    general: "ಸಾಮಾನ್ಯ",
    rupees: "ರೂಪಾಯಿ",
    percent: "ಶೇಕಡಾ",
    yearOnly: (y) => `${y} ನೇ ಇಸವಿ`,
    stop: ".",
  },
  "ml-IN": {
    labels: zip(["അപേക്ഷകന്റെ പേര്", "അച്ഛന്റെ / ഭർത്താവിന്റെ പേര്", "ജനന തീയതി", "ലിംഗം", "വിഭാഗം", "മൊബൈൽ നമ്പർ", "ആധാറിന്റെ അവസാന 4 അക്കങ്ങൾ", "ഗ്രാമം / വാർഡ്", "ജില്ല", "പിൻ കോഡ്", "ബാങ്കിന്റെ പേര്", "അക്കൗണ്ട് നമ്പർ", "ഐഎഫ്എസ്‌സി കോഡ്", "പാസ്‌ബുക്കിലെ പേര്", "കുടുംബ വാർഷിക വരുമാനം", "വിദ്യാഭ്യാസ സ്ഥാപനം", "കോഴ്സ്", "അവസാന പരീക്ഷയിലെ ശതമാനം", "ഉദ്ദേശ്യം"]),
    titles: titles("വാർദ്ധക്യ പെൻഷൻ", "പോസ്റ്റ്-മെട്രിക് സ്കോളർഷിപ്പ്", "വരുമാന സർട്ടിഫിക്കറ്റ്"),
    intro: (t) => `${t} അപേക്ഷ. ദയവായി ശ്രദ്ധിച്ച് കേൾക്കൂ.`,
    outro: "എല്ലാം ശരിയാണോ? അതെ അല്ലെങ്കിൽ അല്ല എന്ന് പറയൂ.",
    ask: (l) => `${l} പറയൂ?`,
    whichWrong: "ഏത് വിവരമാണ് തെറ്റ്? പറഞ്ഞ് തിരുത്തൂ.",
    yes: ["അതെ", "ശരി", "ശരിയാണ്"],
    no: ["അല്ല", "ഇല്ല", "തെറ്റ്"],
    months: ["ജനുവരി", "ഫെബ്രുവരി", "മാർച്ച്", "ഏപ്രിൽ", "മേയ്", "ജൂൺ", "ജൂലൈ", "ഓഗസ്റ്റ്", "സെപ്റ്റംബർ", "ഒക്ടോബർ", "നവംബർ", "ഡിസംബർ"],
    gender: { F: "സ്ത്രീ", M: "പുരുഷൻ", T: "ട്രാൻസ്ജെൻഡർ" },
    general: "പൊതു",
    rupees: "രൂപ",
    percent: "ശതമാനം",
    yearOnly: (y) => `${y} വർഷം`,
    stop: ".",
  },
  "pa-IN": {
    labels: zip(["ਬਿਨੈਕਾਰ ਦਾ ਨਾਮ", "ਪਿਤਾ / ਪਤੀ ਦਾ ਨਾਮ", "ਜਨਮ ਮਿਤੀ", "ਲਿੰਗ", "ਵਰਗ", "ਮੋਬਾਈਲ ਨੰਬਰ", "ਆਧਾਰ ਦੇ ਆਖਰੀ 4 ਅੰਕ", "ਪਿੰਡ / ਵਾਰਡ", "ਜ਼ਿਲ੍ਹਾ", "ਪਿੰਨ ਕੋਡ", "ਬੈਂਕ ਦਾ ਨਾਮ", "ਖਾਤਾ ਨੰਬਰ", "IFSC ਕੋਡ", "ਪਾਸਬੁੱਕ ਵਿੱਚ ਨਾਮ", "ਪਰਿਵਾਰ ਦੀ ਸਾਲਾਨਾ ਆਮਦਨ", "ਵਿੱਦਿਅਕ ਸੰਸਥਾ", "ਕੋਰਸ", "ਪਿਛਲੀ ਪ੍ਰੀਖਿਆ ਦੇ ਪ੍ਰਤੀਸ਼ਤ", "ਮਕਸਦ"]),
    titles: titles("ਬੁਢਾਪਾ ਪੈਨਸ਼ਨ", "ਪੋਸਟ-ਮੈਟ੍ਰਿਕ ਵਜ਼ੀਫ਼ਾ", "ਆਮਦਨ ਸਰਟੀਫਿਕੇਟ"),
    intro: (t) => `${t} ਦੀ ਅਰਜ਼ੀ। ਕਿਰਪਾ ਕਰਕੇ ਧਿਆਨ ਨਾਲ ਸੁਣੋ।`,
    outro: "ਕੀ ਸਭ ਠੀਕ ਹੈ? ਹਾਂ ਜਾਂ ਨਹੀਂ ਬੋਲੋ।",
    ask: (l) => `${l} ਦੱਸੋ?`,
    whichWrong: "ਕਿਹੜੀ ਜਾਣਕਾਰੀ ਗਲਤ ਹੈ? ਬੋਲ ਕੇ ਠੀਕ ਕਰੋ।",
    yes: ["ਹਾਂ", "ਹਾਂਜੀ", "ਠੀਕ", "ਸਹੀ"],
    no: ["ਨਹੀਂ", "ਗਲਤ"],
    months: ["ਜਨਵਰੀ", "ਫ਼ਰਵਰੀ", "ਮਾਰਚ", "ਅਪ੍ਰੈਲ", "ਮਈ", "ਜੂਨ", "ਜੁਲਾਈ", "ਅਗਸਤ", "ਸਤੰਬਰ", "ਅਕਤੂਬਰ", "ਨਵੰਬਰ", "ਦਸੰਬਰ"],
    gender: { F: "ਔਰਤ", M: "ਮਰਦ", T: "ਟਰਾਂਸਜੈਂਡਰ" },
    general: "ਜਨਰਲ",
    rupees: "ਰੁਪਏ",
    percent: "ਪ੍ਰਤੀਸ਼ਤ",
    yearOnly: (y) => `ਸਾਲ ${y}`,
    stop: "।",
  },
  "od-IN": {
    labels: zip(["ଆବେଦନକାରୀଙ୍କ ନାମ", "ପିତା / ସ୍ୱାମୀଙ୍କ ନାମ", "ଜନ୍ମ ତାରିଖ", "ଲିଙ୍ଗ", "ବର୍ଗ", "ମୋବାଇଲ ନମ୍ବର", "ଆଧାରର ଶେଷ 4 ଅଙ୍କ", "ଗ୍ରାମ / ୱାର୍ଡ", "ଜିଲ୍ଲା", "ପିନ କୋଡ", "ବ୍ୟାଙ୍କର ନାମ", "ଖାତା ନମ୍ବର", "IFSC କୋଡ", "ପାସବୁକରେ ନାମ", "ପରିବାରର ବାର୍ଷିକ ଆୟ", "ଶିକ୍ଷାନୁଷ୍ଠାନ", "ପାଠ୍ୟକ୍ରମ", "ଶେଷ ପରୀକ୍ଷାର ପ୍ରତିଶତ", "ଉଦ୍ଦେଶ୍ୟ"]),
    titles: titles("ବାର୍ଦ୍ଧକ୍ୟ ଭତ୍ତା", "ପୋଷ୍ଟ-ମାଟ୍ରିକ ବୃତ୍ତି", "ଆୟ ପ୍ରମାଣପତ୍ର"),
    intro: (t) => `${t} ଆବେଦନ। ଦୟାକରି ଧ୍ୟାନ ଦେଇ ଶୁଣନ୍ତୁ।`,
    outro: "ସବୁ ଠିକ୍ ଅଛି କି? ହଁ କିମ୍ବା ନା କୁହନ୍ତୁ।",
    ask: (l) => `${l} କୁହନ୍ତୁ?`,
    whichWrong: "କେଉଁ ତଥ୍ୟ ଭୁଲ ଅଛି? କହି ସୁଧାରନ୍ତୁ।",
    yes: ["ହଁ", "ହଁ ଠିକ", "ଠିକ", "ଠିକ୍"],
    no: ["ନା", "ନାହିଁ", "ଭୁଲ"],
    months: ["ଜାନୁଆରୀ", "ଫେବୃଆରୀ", "ମାର୍ଚ୍ଚ", "ଅପ୍ରେଲ", "ମେ", "ଜୁନ", "ଜୁଲାଇ", "ଅଗଷ୍ଟ", "ସେପ୍ଟେମ୍ବର", "ଅକ୍ଟୋବର", "ନଭେମ୍ବର", "ଡିସେମ୍ବର"],
    gender: { F: "ମହିଳା", M: "ପୁରୁଷ", T: "ତୃତୀୟ ଲିଙ୍ଗ" },
    general: "ସାଧାରଣ",
    rupees: "ଟଙ୍କା",
    percent: "ପ୍ରତିଶତ",
    yearOnly: (y) => `${y} ମସିହା`,
    stop: "।",
  },
  "en-IN": {
    labels: fromRecipes("en"),
    titles: Object.fromEntries(RECIPES.map((r) => [r.id, r.title.en])),
    intro: (t) => `${t} application. Please listen carefully.`,
    outro: "Is everything correct? Please say yes or no.",
    ask: (l) => `Please tell me the ${l.toLowerCase()}.`,
    whichWrong: "Which detail is wrong? Say it again to correct it.",
    yes: ["yes", "yeah", "correct", "right", "ok", "okay"],
    no: ["no", "wrong", "incorrect", "not correct"],
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    gender: { F: "Female", M: "Male", T: "Transgender" },
    general: "General",
    rupees: "rupees",
    percent: "percent",
    yearOnly: (y) => `the year ${y}`,
    stop: ".",
  },
};

/** Strings for a language code; unknown codes fall back to Hindi. "or-IN" is accepted for Odia. */
export function getStrings(lang: string = DEFAULT_LANG): LangStrings {
  const code = (lang === "or-IN" ? "od-IN" : lang) as LangCode;
  return STRINGS[code] ?? STRINGS[DEFAULT_LANG];
}

/** Field label in the applicant's language. */
export function fieldLabel(fieldKey: string, lang: string = DEFAULT_LANG): string {
  return getStrings(lang).labels[fieldKey] ?? STRINGS["en-IN"].labels[fieldKey] ?? fieldKey;
}

/** Form title in the applicant's language. */
export function recipeTitle(recipe: Recipe | string, lang: string = DEFAULT_LANG): string {
  const id = typeof recipe === "string" ? recipe : recipe.id;
  return getStrings(lang).titles[id] ?? (typeof recipe === "string" ? id : recipe.title.en);
}

/** The spoken follow-up question for a missing field. */
export function askFor(fieldKey: string, lang: string = DEFAULT_LANG): string {
  const s = getStrings(lang);
  if (s === STRINGS["hi-IN"] && HI_ASKS[fieldKey]) return HI_ASKS[fieldKey];
  return s.ask(fieldLabel(fieldKey, lang));
}

/** "Which detail is wrong?" prompt after a "no" at read-back. */
export function whichWrong(lang: string = DEFAULT_LANG): string {
  return getStrings(lang).whichWrong;
}

export const SUPPORTED_STRING_LANGS = Object.keys(STRINGS) as LangCode[];
