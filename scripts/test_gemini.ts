import path from "path";
import fs from "fs";

// Load .env file
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
      const [key, ...valParts] = trimmed.split("=");
      const val = valParts.join("=").replace(/^["']|["']$/g, "").trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function testGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  const models = ["gemini-1.5-flash", "gemini-2.5-flash", "gemini-pro"];

  for (const m of models) {
    try {
      console.log(`Testing Gemini API with model: ${m}...`);
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "Respond with JSON: {\"status\": \"ok\"}" }] }],
          generationConfig: { responseMimeType: "application/json" }
        })
      });

      if (res.ok) {
        const json = await res.json();
        console.log(`✅ SUCCESS! Model ${m} responded:`, json.candidates[0].content.parts[0].text);
        return m;
      } else {
        console.log(`  Model ${m} failed (${res.status} ${res.statusText})`);
      }
    } catch (e: any) {
      console.log(`  Exception for model ${m}:`, e.message);
    }
  }
}

testGemini().catch(console.error);
