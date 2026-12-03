import fs from "fs";
import path from "path";

// Read .env file directly
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || "";
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
      process.env[key] = value.trim();
    }
  }
}

const apiKey = process.env.GEMINI_API_KEY;
const modelName = process.env.GEMINI_MODEL_NAME || "gemini-3.1-flash-lite";

function normalizeAudioMime(mimeType: string, fileName: string): string {
  const clean = (mimeType || "").toLowerCase().trim();
  const ext = (fileName || "").toLowerCase();

  if (clean.includes("mp3") || clean.includes("mpeg") || ext.endsWith(".mp3")) return "audio/mp3";
  if (clean.includes("m4a") || clean.includes("x-m4a") || ext.endsWith(".m4a")) return "audio/m4a";
  if (clean.includes("wav") || clean.includes("x-wav") || ext.endsWith(".wav")) return "audio/wav";
  if (clean.includes("aac") || ext.endsWith(".aac")) return "audio/aac";
  if (clean.includes("ogg") || clean.includes("opus") || ext.endsWith(".ogg")) return "audio/ogg";
  if (clean.includes("flac") || ext.endsWith(".flac")) return "audio/flac";
  if (clean.includes("mp4") || ext.endsWith(".mp4")) return "audio/mp4";
  if (clean.includes("webm") || ext.endsWith(".webm")) return "audio/webm";
  if (clean.includes("3gp") || clean.includes("3gpp") || ext.endsWith(".3gp") || ext.endsWith(".3gpp")) return "audio/3gpp";
  return "audio/mp3";
}

async function testRealFormatUpload(filePath: string, simulatedMime: string, simulatedName: string) {
  console.log(`\n======================================================`);
  console.log(`Testing Upload: [${simulatedName}] (MIME: ${simulatedMime})`);
  console.log(`======================================================`);

  const audioBuffer = fs.readFileSync(filePath);
  const base64Data = audioBuffer.toString("base64");
  const validMime = normalizeAudioMime(simulatedMime, simulatedName);

  const prompt = `You are Meyyurai Speech Transcriber. Transcribe this audio recording into plain text accurately.
Identify the primary spoken ISO 639-1 language code.
Return ONLY a valid JSON object formatted as:
{
  "transcript": "<accurate transcript text>",
  "language": "<2-letter ISO language code>"
}`;

  const payload = {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: validMime,
              data: base64Data,
            },
          },
        ],
      },
    ],
  };

  console.log("Normalized MIME sent to Gemini API:", validMime);
  console.log("Model:", modelName);
  console.log("Base64 Payload Length:", base64Data.length);

  const startTime = Date.now();
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  const duration = Date.now() - startTime;
  console.log(`Response Status: ${res.status} ${res.statusText} (${duration}ms)`);
  const bodyText = await res.text();

  if (!res.ok) {
    console.error("API Error Body:", bodyText);
    return { success: false, transcript: "" };
  }

  let text = "";
  try {
    const data = JSON.parse(bodyText);
    text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  } catch {}

  console.log("Model Extracted Text:", text);
  return { success: res.status === 200 && text.length > 0, transcript: text };
}

async function run() {
  const wavPath = path.join(process.cwd(), "scripts", "sample_speech_1.wav");

  // Mobile App real format (iOS / Android): voice_note.m4a (audio/m4a or audio/x-m4a)
  const mobileM4aTest = await testRealFormatUpload(wavPath, "audio/m4a", "voice_recording_mobile.m4a");

  // Mobile App Android format: voice_note.3gp (audio/3gpp)
  const mobile3gpTest = await testRealFormatUpload(wavPath, "audio/3gpp", "voice_recording_android.3gp");

  // Web App real format (Browser MediaRecorder): voice_note.webm (audio/webm)
  const webWebmTest = await testRealFormatUpload(wavPath, "audio/webm", "voice_recording_web.webm");

  console.log("\n======================================================");
  console.log("REAL FORMAT TRANSCRIBE TEST RESULTS SUMMARY:");
  console.log(`- Mobile iOS (M4A) Success: ${mobileM4aTest.success}`);
  console.log(`- Mobile Android (3GP) Success: ${mobile3gpTest.success}`);
  console.log(`- Web Browser (WebM) Success: ${webWebmTest.success}`);
  console.log("======================================================");
}

run();
