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

async function listModels() {
  console.log("=== LISTING AVAILABLE MODELS ===");
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    console.log("List Models Status:", res.status);
    const data = await res.json() as any;
    if (data.models) {
      const generateContentModels = data.models
        .filter((m: any) => m.supportedGenerationMethods?.includes("generateContent"))
        .map((m: any) => m.name);
      console.log("Available generateContent Models:\n", generateContentModels.join("\n"));
    } else {
      console.log("Response:", JSON.stringify(data, null, 2));
    }
  } catch (err) {
    console.error("List models error:", err);
  }
}

// Create a simple valid 1-second WAV buffer
function createSampleWavBuffer(): Buffer {
  const sampleRate = 44100;
  const numSamples = sampleRate * 2;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sample = Math.sin(2 * Math.PI * 440 * t) * 15000;
    buffer.writeInt16LE(Math.floor(sample), 44 + i * 2);
  }

  return buffer;
}

async function testModel(modelName: string, casing: "camelCase" | "snake_case") {
  const wavBuffer = createSampleWavBuffer();
  const base64Data = wavBuffer.toString("base64");
  const prompt = `Transcribe this audio recording into plain text accurately. Return JSON: {"transcript": "...", "language": "en"}`;

  const payload = casing === "camelCase"
    ? {
        contents: [{
          parts: [
            { text: prompt },
            { inlineData: { mimeType: "audio/wav", data: base64Data } }
          ]
        }]
      }
    : {
        contents: [{
          parts: [
            { text: prompt },
            { inline_data: { mime_type: "audio/wav", data: base64Data } }
          ]
        }]
      };

  console.log(`\nTesting ${modelName} (${casing})...`);
  const startTime = Date.now();
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const duration = Date.now() - startTime;
    console.log(`Status: ${res.status} ${res.statusText} (${duration}ms)`);
    const body = await res.text();
    console.log("Body Snippet:", body.slice(0, 500));
  } catch (err) {
    console.error("Error:", err);
  }
}

async function run() {
  await listModels();
  await testModel("gemini-3.6-flash", "camelCase");
  await testModel("gemini-3.6-flash", "snake_case");
  await testModel("gemini-2.0-flash", "camelCase");
  await testModel("gemini-2.5-flash", "camelCase");
}

run();
