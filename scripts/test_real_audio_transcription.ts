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

// Public domain / open test audio files with speech/sound
const AUDIO_SAMPLES = [
  {
    format: "mp3",
    mimeType: "audio/mp3",
    url: "https://ia800208.us.archive.org/2/items/test-audio-file/sample.mp3",
  },
  {
    format: "wav",
    mimeType: "audio/wav",
    url: "https://ia800208.us.archive.org/2/items/test-audio-file/sample.wav",
  },
  {
    format: "ogg",
    mimeType: "audio/ogg",
    url: "https://upload.wikimedia.org/wikipedia/commons/c/c8/Example.ogg",
  },
];

async function fetchAudio(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) {
      console.warn(`Failed to fetch audio from ${url}: status ${res.status}`);
      return null;
    }
    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (err) {
    console.error(`Error fetching ${url}:`, err);
    return null;
  }
}

async function testTranscription(
  modelName: string,
  audioBuffer: Buffer,
  mimeType: string,
  format: string
): Promise<{ success: boolean; status: number; transcript: string; rawResponse: any }> {
  const base64Data = audioBuffer.toString("base64");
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
              mimeType: mimeType,
              data: base64Data,
            },
          },
        ],
      },
    ],
  };

  console.log(`\n======================================================`);
  console.log(`Testing Format: [${format.toUpperCase()}] | Model: [${modelName}]`);
  console.log(`======================================================`);
  console.log("=== RAW REQUEST PAYLOAD DETAILS ===");
  console.log("URL:", `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=[REDACTED]`);
  console.log("Headers:", { "Content-Type": "application/json" });
  console.log("Base64 Length:", base64Data.length);
  console.log("mimeType field:", mimeType);
  console.log("JSON Body Structure:", JSON.stringify({
    contents: [
      {
        parts: [
          { text: prompt },
          { inlineData: { mimeType: mimeType, data: `<base64 string length ${base64Data.length}>` } }
        ]
      }
    ]
  }, null, 2));

  const startTime = Date.now();
  try {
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
    let data: any = {};
    try {
      data = JSON.parse(bodyText);
    } catch {
      data = { rawText: bodyText };
    }

    if (!res.ok) {
      console.warn("API Error Response Body:\n", JSON.stringify(data, null, 2));
      return { success: false, status: res.status, transcript: "", rawResponse: data };
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    console.log("Gemini Output Text:\n", text);

    let cleanText = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
    let parsedTranscript = "";
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        parsedTranscript = parsed.transcript || "";
      } catch {}
    }
    if (!parsedTranscript) parsedTranscript = cleanText;

    console.log("Extracted Transcript:", parsedTranscript);
    return {
      success: !!parsedTranscript && !parsedTranscript.includes("unavailable"),
      status: res.status,
      transcript: parsedTranscript,
      rawResponse: data,
    };
  } catch (err) {
    console.error("Fetch Exception:", err);
    return { success: false, status: 0, transcript: "", rawResponse: String(err) };
  }
}

async function run() {
  console.log("Starting Audio Transcription Model & Payload Diagnostics...\n");

  const modelsToTry = [
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.6-flash",
    "gemini-flash-lite-latest",
  ];

  for (const model of modelsToTry) {
    console.log(`\n-----------------------------------------------------`);
    console.log(`>>> EVALUATING MODEL: ${model}`);
    console.log(`-----------------------------------------------------`);
    
    let consecutiveSuccesses = 0;
    const results: any[] = [];

    for (const sample of AUDIO_SAMPLES) {
      console.log(`Fetching ${sample.format.toUpperCase()} audio sample from ${sample.url}...`);
      const buffer = await fetchAudio(sample.url);
      if (!buffer) {
        console.warn(`Skipping ${sample.format} - download failed.`);
        continue;
      }
      console.log(`Downloaded ${buffer.length} bytes for ${sample.format}.`);

      const res = await testTranscription(model, buffer, sample.mimeType, sample.format);
      results.push({ sample: sample.format, ...res });
      if (res.success && res.transcript && res.transcript.length > 5) {
        consecutiveSuccesses++;
      } else {
        consecutiveSuccesses = 0;
      }
    }

    console.log(`\nModel [${model}] Summary: ${consecutiveSuccesses}/${AUDIO_SAMPLES.length} consecutive successful transcriptions.`);
    if (consecutiveSuccesses >= 3) {
      console.log(`SUCCESS! Model ${model} achieved 3 consecutive non-empty transcriptions!`);
      break;
    }
  }
}

run();
