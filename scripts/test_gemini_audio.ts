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
console.log("GEMINI_API_KEY present:", !!apiKey);

// Create a simple valid 1-second 44.1kHz 16-bit mono WAV buffer (sine wave tone or PCM silence/audio)
function createSampleWavBuffer(): Buffer {
  const sampleRate = 44100;
  const numSamples = sampleRate * 2; // 2 seconds
  const dataSize = numSamples * 2; // 16-bit = 2 bytes per sample
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF header
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);

  // fmt chunk
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  buffer.writeUInt16LE(1, 20); // AudioFormat (1 for PCM)
  buffer.writeUInt16LE(1, 22); // NumChannels (1 mono)
  buffer.writeUInt32LE(sampleRate, 24); // SampleRate
  buffer.writeUInt32LE(sampleRate * 2, 28); // ByteRate
  buffer.writeUInt16LE(2, 32); // BlockAlign
  buffer.writeUInt16LE(16, 34); // BitsPerSample

  // data chunk
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Fill with 440 Hz sine wave tone
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sample = Math.sin(2 * Math.PI * 440 * t) * 15000;
    buffer.writeInt16LE(Math.floor(sample), 44 + i * 2);
  }

  return buffer;
}

async function testWavPayload(modelName: string, useCamelCase: boolean) {
  const wavBuffer = createSampleWavBuffer();
  const base64Data = wavBuffer.toString("base64");

  const prompt = `You are Meyyurai Speech Transcriber. Transcribe this audio recording into plain text accurately.
Identify the primary spoken ISO 639-1 language code.
Return ONLY a valid JSON object formatted as:
{
  "transcript": "<accurate transcript text>",
  "language": "<2-letter ISO language code>"
}`;

  const payload = useCamelCase
    ? {
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: "audio/wav",
                  data: base64Data,
                },
              },
            ],
          },
        ],
      }
    : {
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: "audio/wav",
                  data: base64Data,
                },
              },
            ],
          },
        ],
      };

  const payloadString = JSON.stringify(payload);

  console.log("=== RAW REQUEST PAYLOAD DETAILS ===");
  console.log("Model:", modelName);
  console.log("Field Casing:", useCamelCase ? "camelCase (inlineData / mimeType)" : "snake_case (inline_data / mime_type)");
  console.log("URL:", `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=[REACTED]`);
  console.log("Headers:", { "Content-Type": "application/json" });
  console.log("Base64 Length:", base64Data.length);
  console.log("JSON Body Structure:", JSON.stringify({
    contents: [
      {
        parts: [
          { text: prompt },
          useCamelCase
            ? { inlineData: { mimeType: "audio/wav", data: `<base64 string of length ${base64Data.length}>` } }
            : { inline_data: { mime_type: "audio/wav", data: `<base64 string of length ${base64Data.length}>` } },
        ],
      },
    ],
  }, null, 2));

  console.log("\nSending request...");
  const startTime = Date.now();
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payloadString,
      }
    );
    const duration = Date.now() - startTime;
    console.log(`Response Status: ${res.status} ${res.statusText} (${duration}ms)`);
    const bodyText = await res.text();
    console.log("Response Body:\n", bodyText.slice(0, 1000));
  } catch (err) {
    console.error("Fetch Error:", err);
  }
}

async function run() {
  console.log("--- TEST 1: snake_case (inline_data / mime_type) with gemini-flash-latest ---");
  await testWavPayload("gemini-flash-latest", false);

  console.log("\n--- TEST 2: camelCase (inlineData / mimeType) with gemini-flash-latest ---");
  await testWavPayload("gemini-flash-latest", true);

  console.log("\n--- TEST 3: camelCase with gemini-1.5-flash ---");
  await testWavPayload("gemini-1.5-flash", true);

  console.log("\n--- TEST 4: camelCase with gemini-2.5-flash ---");
  await testWavPayload("gemini-2.5-flash", true);
}

run();
