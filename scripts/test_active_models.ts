import fs from "fs";
import path from "path";

const env = fs.readFileSync(".env", "utf8");
const match = env.match(/GEMINI_API_KEY=["']?([^"'\r\n]+)/);
const key = match ? match[1].trim() : "";

async function test(model: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
  const start = Date.now();
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: "Respond with JSON: {\"ping\": \"pong\"}" }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });
    const latency = Date.now() - start;
    console.log(`[${model}] Status: ${res.status} ${res.statusText} (${latency}ms)`);
    if (res.ok) {
      const data = await res.json() as any;
      console.log(`   Response: ${data.candidates?.[0]?.content?.parts?.[0]?.text?.trim()}`);
    } else {
      const err = await res.text();
      console.log(`   Error: ${err.slice(0, 120)}`);
    }
  } catch (e: any) {
    console.log(`[${model}] Exception: ${e.message}`);
  }
}

async function run() {
  await test("gemini-3.8-flash");
  await test("gemini-3.1-flash-lite");
  await test("gemini-3.6-flash");
  await test("gemini-flash-latest");
}

run();
