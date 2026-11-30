import { describe, expect, test } from "vitest";
import { extractFields, allowedFor } from "../../src/core/extractor/hinglish";
import { pension } from "../../src/core/recipes";

/** Operator asks, applicant answers — the real kiosk conversation, as one running transcript. */
describe("operator–applicant conversation", () => {
  const allowed = allowedFor(pension);

  test("Hindi Q&A fills each field from the answer after its question", () => {
    const t =
      "आपका नाम बताइए कमला बाई वर्मा ठीक है पति का नाम क्या है शंकरलाल वर्मा अच्छा जन्म तिथि बताइए 14 मार्च 1962 मोबाइल नंबर 98270 41563 खाता नंबर बोलिए 3012 4578 901 साल की आमदनी कितनी है पच्चीस हज़ार कहाँ रहते हो आष्टा";
    const r = extractFields(t, { allowed });
    expect(r.fields.name.value).toBe("Kamla Bai Verma");
    expect(r.fields.fatherName.value).toBe("Shankarlal Verma");
    expect(r.fields.dob.value).toBe("1962-03-14");
    expect(r.fields.mobile.value).toBe("9827041563");
    expect(r.fields.accountNumber.value).toBe("30124578901");
    expect(r.fields.annualIncome.value).toBe("25000");
    expect(r.fields.village.value).toBe("Ashta");
    expect(r.awaiting).toBeUndefined();
  });

  test("Hinglish Q&A in Latin script", () => {
    const r = extractFields("naam batao Ramesh Kumar theek hai date of birth 05 08 1979 mobile 9827041563", { allowed });
    expect(r.fields.name.value).toBe("Ramesh Kumar");
    expect(r.fields.dob.value).toBe("1979-08-05");
    expect(r.fields.mobile.value).toBe("9827041563");
  });

  test("operator's question words never leak into the answer", () => {
    const r = extractFields("पासबुक में नाम क्या लिखा है कमला बाई वर्मा, साल की आमदनी कितनी है पच्चीस हज़ार, नहीं नहीं, अट्ठाईस हज़ार", { allowed });
    expect(r.fields.accountHolderName.value).toBe("Kamla Bai Verma");
    expect(r.fields.annualIncome.value).toBe("28000");
  });

  test("reports the field being waited on right after the question", () => {
    expect(extractFields("आपका नाम बताइए", { allowed }).awaiting).toBe("name");
    expect(extractFields("कमला बाई वर्मा, जन्म तिथि", { allowed }).awaiting).toBe("dob");
    expect(extractFields("pita ka naam kya hai", { allowed }).awaiting).toBe("fatherName");
  });

  test("the answer fills while it is still being spoken (partials)", () => {
    expect(extractFields("आपका नाम बताइए कमला", { allowed }).fields.name.value).toBe("Kamla");
    expect(extractFields("आपका नाम बताइए कमला बाई वर्मा", { allowed }).fields.name.value).toBe("Kamla Bai Verma");
  });
});

describe("stopping and restarting the mic", () => {
  const allowed = allowedFor(pension);
  test("an answer recorded after a restart goes to the question asked before the stop", () => {
    // Recording 1 ends right after the operator's question.
    const first = extractFields("आपका नाम कमला बाई वर्मा, जन्म तिथि बताइए", { allowed });
    expect(first.awaiting).toBe("dob");
    // Recording 2 is only the applicant's answer.
    const second = extractFields("14 मार्च 1962, मोबाइल नंबर 98270 41563", { allowed, leadField: first.awaiting });
    expect(second.fields.dob.value).toBe("1962-03-14");
    expect(second.fields.mobile.value).toBe("9827041563");
  });
  test("without a pending question, a bare answer is not guessed", () => {
    expect(extractFields("कमला बाई वर्मा", { allowed }).fields.name).toBeUndefined();
  });
});
