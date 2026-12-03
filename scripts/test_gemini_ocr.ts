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

async function testDocumentOcr(imagePath: string, mimeType: string, fileName: string) {
  const imageBuffer = fs.readFileSync(imagePath);
  const base64Data = imageBuffer.toString("base64");
  const prompt = "You are Meyyurai Evidence OCR & Document Analyzer. Extract all text, statutory references, dates, amounts, names, and key legal evidence facts from this document image concisely.";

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

  console.log("=== RAW OCR REQUEST PAYLOAD DETAILS ===");
  console.log("Document File:", fileName);
  console.log("Model:", modelName);
  console.log("Target Endpoint:", `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=[REDACTED]`);
  console.log("Headers:", { "Content-Type": "application/json" });
  console.log("Base64 Length:", base64Data.length);
  console.log("mimeType field:", mimeType);
  console.log("JSON Body Structure:\n", JSON.stringify({
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: mimeType,
              data: `<base64 string of length ${base64Data.length}>`
            }
          }
        ]
      }
    ]
  }, null, 2));

  console.log("\nExecuting Multimodal Document OCR request...");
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
  console.log("\nResponse Body:\n", bodyText);

  let extractedText = "";
  try {
    const data = JSON.parse(bodyText);
    extractedText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  } catch {}

  console.log("\n======================================================");
  console.log("EXTRACTED OCR TEXT FROM LEGAL NOTICE DOCUMENT:");
  console.log("======================================================");
  console.log(extractedText);
  console.log("======================================================\n");

  return { status: res.status, extractedText };
}

async function run() {
  const legalDocPath = path.join(process.cwd(), "scripts", "legal_notice_doc.png");
  if (!fs.existsSync(legalDocPath)) {
    console.error("Legal document image not found at", legalDocPath);
    return;
  }
  await testDocumentOcr(legalDocPath, "image/png", "legal_notice_doc.png");
}

run();
