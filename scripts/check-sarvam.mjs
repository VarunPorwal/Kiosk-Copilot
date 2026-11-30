// First-call check for Sarvam: Hindi text-to-speech, then speech-to-text on that audio.
// Usage: node --env-file=.env scripts/check-sarvam.mjs   (reads SARVAM_API_KEY; never prints it)
import { writeFileSync } from "node:fs";

const key = process.env.SARVAM_API_KEY;
if (!key) {
  console.error("SARVAM_API_KEY is not set (add it to .env)");
  process.exit(1);
}
const headers = { "api-subscription-key": key };
const tts = process.env.SARVAM_TTS_MODEL || "bulbul:v3";
const stt = process.env.SARVAM_STT_MODEL || "saarika:v2.5";

let t0 = Date.now();
const r1 = await fetch("https://api.sarvam.ai/text-to-speech", {
  method: "POST",
  headers: { ...headers, "content-type": "application/json" },
  body: JSON.stringify({ text: "आवेदक का नाम कमलाबाई वर्मा। सालाना आय अट्ठाईस हज़ार रुपये। क्या सब सही है?", target_language_code: "hi-IN", speaker: process.env.SARVAM_TTS_SPEAKER || "priya", model: tts }),
});
const j1 = await r1.json();
if (!r1.ok) {
  console.log("TTS failed", r1.status, JSON.stringify(j1).slice(0, 400));
  process.exit(1);
}
const wav = Buffer.from(j1.audios[0], "base64");
writeFileSync("sarvam-check.wav", wav);
console.log(`TTS ok · model ${tts} · ${Date.now() - t0} ms · ${Math.round(wav.length / 1024)} KB → sarvam-check.wav`);

t0 = Date.now();
const fd = new FormData();
fd.append("file", new Blob([wav], { type: "audio/wav" }), "speech.wav");
fd.append("model", stt);
fd.append("language_code", "unknown");
const r2 = await fetch("https://api.sarvam.ai/speech-to-text", { method: "POST", headers, body: fd });
const j2 = await r2.json();
if (!r2.ok) {
  console.log("STT failed", r2.status, JSON.stringify(j2).slice(0, 400));
  process.exit(1);
}
console.log(`STT ok · model ${stt} · ${Date.now() - t0} ms · language ${j2.language_code} · "${j2.transcript}"`);
