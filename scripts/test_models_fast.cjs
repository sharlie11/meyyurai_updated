const fs = require("fs");

const env = fs.readFileSync(".env", "utf8");
const match = env.match(/GEMINI_API_KEY=["']?([^"'\r\n]+)/);
const key = match ? match[1].trim() : "";

async function test(model) {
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
    const body = await res.text();
    console.log(`   Response: ${body.slice(0, 150)}`);
  } catch (e) {
    console.log(`[${model}] Exception: ${e.message}`);
  }
}

async function run() {
  await test("gemini-3.1-flash-lite");
  await test("gemini-3.8-flash");
}

run();
