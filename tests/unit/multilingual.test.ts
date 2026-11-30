import { describe, expect, test } from "vitest";
import { romanizeName, normalizeDigits } from "../../src/core/text/transliterate";
import { parseNumberTokens } from "../../src/core/text/numbers";
import { extractFields } from "../../src/core/extractor/hinglish";
import { buildReadback, parseConfirmation } from "../../src/core/readback";
import { askFor, fieldLabel, recipeTitle, whichWrong } from "../../src/core/i18n/strings";
import { pension } from "../../src/core/recipes";
import type { FieldMap } from "../../src/core/types";

const fm = (o: Record<string, string>): FieldMap =>
  Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value, source: "voice" as const, confidence: 0.9, updatedAt: 0 }]));
const values = (text: string) => Object.fromEntries(Object.entries(extractFields(text).fields).map(([k, v]) => [k, v.value]));

describe("romanisation across scripts", () => {
  test.each([
    ["முருகன்", "Murugan"],
    ["செல்வம்", "Selvam"],
    ["கார்த்திக்", "Karthik"],
    ["சந்தோஷ்", "Santhosh"],
    ["রিনা দাস", "Rina Das"],
    ["গোপাল", "Gopal"],
    ["નરેશ પટેલ", "Naresh Patel"],
    ["వెంకటేష్", "Venkatesh"],
    ["లలిత", "Lalitha"],
    ["ಗೀತಾ", "Geetha"],
    ["അനിൽ കുമാർ", "Anil Kumar"],
    ["ਸਿੱਧੂ", "Sidhu"],
    ["ପ୍ରଶାନ୍ତ", "Prashant"],
    ["सुनील पाटील", "Sunil Patil"],
  ])("%s → %s", (native, latin) => {
    expect(romanizeName(native)).toBe(latin);
  });

  test("Hindi names unchanged", () => {
    expect(romanizeName("कमला बाई वर्मा")).toBe("Kamla Bai Verma");
  });

  test("native digits of every script", () => {
    expect(normalizeDigits("৯৮৩০ ௯௮ ౯౮ ૯૮ ೯೮ ൯൮ ੯੮ ୯୮ ९८")).toBe("9830 98 98 98 98 98 98 98 98");
  });

  test("spoken numbers in other languages", () => {
    expect(parseNumberTokens(["পঞ্চাশ", "হাজার"])).toBe(50000);
    expect(parseNumberTokens(["அறுபதாயிரம்"])).toBe(60000);
    expect(parseNumberTokens(["యాభై", "వేలు"])).toBe(50000);
    expect(parseNumberTokens(["એંસી", "હજાર"])).toBe(80000);
    expect(parseNumberTokens(["एक", "लाख"])).toBe(100000);
    expect(parseNumberTokens(["twenty", "five", "thousand"])).toBe(25000);
  });
});

describe("extraction in each language", () => {
  test("Marathi", () => {
    const v = values("माझं नाव सुनील पाटील, वडिलांचं नाव गणेश पाटील, मोबाईल 9876501234, जिल्हा पुणे, वार्षिक उत्पन्न एक लाख");
    expect(v).toMatchObject({ name: "Sunil Patil", fatherName: "Ganesh Patil", mobile: "9876501234", annualIncome: "100000" });
  });
  test("Bengali", () => {
    const v = values("আমার নাম রিনা দাস, বাবার নাম গোপাল দাস, মোবাইল ৯৮৩০০১২৩৪৫, বছরে আয় পঞ্চাশ হাজার");
    expect(v).toMatchObject({ name: "Rina Das", fatherName: "Gopal Das", mobile: "9830012345", annualIncome: "50000", nameHi: "রিনা দাস" });
  });
  test("Tamil", () => {
    const v = values("என் பெயர் முருகன் செல்வம், அப்பா பெயர் செல்வராஜ், மொபைல் 9840012345, வருட வருமானம் அறுபதாயிரம்");
    expect(v).toMatchObject({ name: "Murugan Selvam", fatherName: "Selvaraj", mobile: "9840012345", annualIncome: "60000" });
  });
  test("Telugu", () => {
    const v = values("నా పేరు రాము, నాన్న పేరు కృష్ణ, మొబైల్ 9440012345, సంవత్సర ఆదాయం యాభై వేలు");
    expect(v).toMatchObject({ name: "Ramu", fatherName: "Krishna", mobile: "9440012345", annualIncome: "50000" });
  });
  test("Gujarati", () => {
    const v = values("મારું નામ નરેશ પટેલ છે, મોબાઇલ 9825012345, વાર્ષિક આવક એંસી હજાર");
    expect(v).toMatchObject({ name: "Naresh Patel", mobile: "9825012345", annualIncome: "80000" });
  });
  test("Kannada, Malayalam, Punjabi, Odia", () => {
    expect(values("ನನ್ನ ಹೆಸರು ಮಂಜುನಾಥ, ಮೊಬೈಲ್ 9845012345, ವಾರ್ಷಿಕ ಆದಾಯ ಐವತ್ತು ಸಾವಿರ")).toMatchObject({ mobile: "9845012345", annualIncome: "50000" });
    expect(values("എന്റെ പേര് അനിൽ കുമാർ, മൊബൈൽ 9846012345, വാർഷിക വരുമാനം അമ്പതിനായിരം")).toMatchObject({ name: "Anil Kumar", annualIncome: "50000" });
    expect(values("ਮੇਰਾ ਨਾਮ ਗੁਰਪ੍ਰੀਤ ਸਿੰਘ ਹੈ, ਪਿਤਾ ਦਾ ਨਾਮ ਹਰਜੀਤ ਸਿੰਘ, ਮੋਬਾਈਲ 9815012345, ਸਾਲਾਨਾ ਆਮਦਨ ਸੱਠ ਹਜ਼ਾਰ")).toMatchObject({ fatherName: "Harjit Singh", annualIncome: "60000" });
    expect(values("ମୋ ନାମ ସୁବ୍ରତ ପଣ୍ଡା, ମୋବାଇଲ 9437012345, ବାର୍ଷିକ ଆୟ ପଚାଶ ହଜାର")).toMatchObject({ name: "Subrat Panda", annualIncome: "50000" });
  });
  test("Tamil self-correction, monthly income, date and gender", () => {
    const r = extractFields("என் பெயர் கீதா, பிறந்த தேதி 5 மார்ச் 1960, பெண், வருமானம் மாதம் ஐந்தாயிரம், இல்லை இல்லை, மாதம் ஆறாயிரம்");
    expect(r.fields.annualIncome.value).toBe("72000");
    expect(r.fields.dob.value).toBe("1960-03-05");
    expect(r.fields.gender.value).toBe("F");
    expect(r.tags.some((t) => t.kind === "correction" && t.field === "annualIncome")).toBe(true);
  });
  test("short words do not collide across languages", () => {
    // Bengali আর ("and") must not read as Malayalam ആറ് ("six"); English "a" must not read as Tamil ஆண் ("male").
    expect(values("আমার নাম রিনা আর বাবার নাম গোপাল").gender).toBeUndefined();
    expect(values("my name is A Kumar").gender).toBeUndefined();
  });
});

describe("read-back and questions in each language", () => {
  const fields = fm({ name: "Murugan Selvam", dob: "1960-03-05", gender: "M", annualIncome: "60000", mobile: "9840012345" });

  test("Tamil read-back uses Tamil words and the Tamil-script name", () => {
    const text = buildReadback(pension, fields, "முருகன் செல்வம்", "ta-IN").map((l) => l.text).join(" ");
    expect(text).toContain("முதியோர் ஓய்வூதியம்");
    expect(text).toContain("முருகன் செல்வம்");
    expect(text).toContain("மார்ச்");
    expect(text).toContain("ஆண்");
    expect(text).toContain("60,000 ரூபாய்");
    expect(text).toContain("எல்லாம் சரியா?");
  });

  test("Bengali read-back uses Bengali words; a Tamil-script name falls back to Latin", () => {
    const lines = buildReadback(pension, fields, "முருகன் செல்வம்", "bn-IN");
    const text = lines.map((l) => l.text).join(" ");
    expect(text).toContain("আবেদনকারীর নাম: Murugan Selvam");
    expect(text).toContain("টাকা");
    expect(lines.at(-1)?.field).toBe("_outro");
  });

  test("Hindi read-back is unchanged by default", () => {
    const text = buildReadback(pension, fm({ annualIncome: "25000" })).map((l) => l.text).join(" ");
    expect(text).toContain("पच्चीस हज़ार रुपये");
  });

  test("questions, labels, titles", () => {
    expect(askFor("mobile", "ta-IN")).toBe("மொபைல் எண் சொல்லுங்கள்?");
    expect(askFor("name")).toBe("आपका पूरा नाम बताइए?");
    expect(askFor("annualIncome", "en-IN")).toContain("annual family income");
    expect(fieldLabel("district", "bn-IN")).toBe("জেলা");
    expect(recipeTitle(pension, "te-IN")).toBe("వృద్ధాప్య పింఛను");
    expect(whichWrong("mr-IN")).toContain("चुकीची");
  });

  test.each([
    ["ஆமாம் சரி", "ta-IN", "yes"],
    ["இல்லை", "ta-IN", "no"],
    ["হ্যাঁ ঠিক আছে", "bn-IN", "yes"],
    ["না, ভুল", "bn-IN", "no"],
    ["होय बरोबर", "mr-IN", "yes"],
    ["नाही", "mr-IN", "no"],
    ["అవును", undefined, "yes"],
    ["ಇಲ್ಲ", undefined, "no"],
  ] as const)("confirmation %s (%s) → %s", (text, lang, expected) => {
    expect(parseConfirmation(text, lang)).toBe(expected);
  });
});
