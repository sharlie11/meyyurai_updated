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

const sampleFiles = [
  { name: "sample_speech_1.wav", path: path.join(process.cwd(), "scripts", "sample_speech_1.wav"), mimeType: "audio/wav" },
  { name: "sample_speech_2.wav", path: path.join(process.cwd(), "scripts", "sample_speech_2.wav"), mimeType: "audio/wav" },
  { name: "sample_speech_3.wav", path: path.join(process.cwd(), "scripts", "sample_speech_3.wav"), mimeType: "audio/wav" },
];

async function runStep1And2(modelName: string) {
  console.log("=========================================================================");
  console.log("STEP 1: RERUN SINGLE FORMAT (WAV) WITH FULL RAW REQUEST PAYLOAD LOGGED");
  console.log("=========================================================================");

  const wavFile = sampleFiles[0];
  const audioBuffer = fs.readFileSync(wavFile.path);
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
              mimeType: wavFile.mimeType,
              data: base64Data,
            },
          },
        ],
      },
    ],
  };

  const payloadString = JSON.stringify(payload);

  console.log("--- RAW REQUEST DETAILS ---");
  console.log("Target Model:", modelName);
  console.log("Target Endpoint:", `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=[REDACTED]`);
  console.log("Headers:", { "Content-Type": "application/json" });
  console.log("Base64 Length:", base64Data.length, "characters");
  console.log("mimeType field value:", wavFile.mimeType);
  console.log("JSON Body Structure:\n", JSON.stringify({
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: wavFile.mimeType,
              data: `<base64 string of length ${base64Data.length}>`
            }
          }
        ]
      }
    ]
  }, null, 2));

  console.log("\n--- EXECUTING REQUEST (Attempt 1) ---");
  const startTime = Date.now();
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payloadString,
    }
  );
  const duration = Date.now() - startTime;
  console.log(`HTTP Response Status: ${res.status} ${res.statusText} (${duration}ms)`);
  const bodyText = await res.text();
  console.log("HTTP Response Body:\n", bodyText);

  return { status: res.status, bodyText, payloadString };
}

async function runConsecutiveTranscriptions(modelName: string) {
  console.log("\n=========================================================================");
  console.log(`STEP 3: TESTING 3 CONSECUTIVE TRANSCRIPTIONS WITH MODEL [${modelName}]`);
  console.log("=========================================================================");

  let consecutiveSuccesses = 0;
  const transcripts: string[] = [];

  for (let i = 0; i < sampleFiles.length; i++) {
    const file = sampleFiles[i];
    console.log(`\n--- Transcription #${i + 1}: ${file.name} ---`);
    const audioBuffer = fs.readFileSync(file.path);
    const base64Data = audioBuffer.toString("base64");

    const prompt = `Transcribe this audio recording into plain text accurately. Return ONLY a valid JSON object formatted as: {"transcript": "<accurate transcript text>", "language": "en"}`;

    const payload = {
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: file.mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
    };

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
    console.log(`Status: ${res.status} ${res.statusText} (${duration}ms)`);
    const bodyText = await res.text();
    let transcriptText = "";

    try {
      const data = JSON.parse(bodyText);
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      console.log(`Raw Model Response text: "${rawText}"`);
      const clean = rawText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      const match = clean.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        transcriptText = parsed.transcript || clean;
      } else {
        transcriptText = clean;
      }
    } catch {
      console.warn("JSON parse fallback used.");
    }

    console.log(`Final Extracted Transcript #${i + 1}: "${transcriptText}"`);

    if (res.status === 200 && transcriptText && transcriptText.length > 5 && !transcriptText.includes("unavailable")) {
      consecutiveSuccesses++;
      transcripts.push(transcriptText);
      console.log(`✅ SUCCESS #${consecutiveSuccesses}: Non-empty transcript received!`);
    } else {
      console.error(`❌ FAILED on file ${file.name}. Resetting consecutive count.`);
      consecutiveSuccesses = 0;
    }
  }

  console.log(`\nConsecutive Success Summary for [${modelName}]: ${consecutiveSuccesses}/3`);
  return { consecutiveSuccesses, transcripts };
}

async function main() {
  const primaryModel = "gemini-3.1-flash-lite";
  const step1Result = await runStep1And2(primaryModel);

  if (step1Result.status !== 200) {
    console.log("\nWaiting 10 seconds before retry...");
    await new Promise((r) => setTimeout(r, 10000));
    await runStep1And2(primaryModel);
  }

  const result = await runConsecutiveTranscriptions(primaryModel);
  if (result.consecutiveSuccesses >= 3) {
    console.log("\n=========================================================================");
    console.log("VERIFICATION COMPLETE: 3 CONSECUTIVE NON-EMPTY TRANSCRIPTIONS CONFIRMED!");
    console.log("Transcripts:");
    result.transcripts.forEach((t, idx) => console.log(`  ${idx + 1}. "${t}"`));
    console.log("=========================================================================");
  } else {
    console.log("\nTrying fallback model: gemini-3.6-flash...");
    await runConsecutiveTranscriptions("gemini-3.6-flash");
  }
}

main();
