import fs from "fs";
import path from "path";

// Simple manual .env parser
function loadEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf8").split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith("#")) {
        const [key, ...vals] = trimmed.split("=");
        if (key) {
          const val = vals.join("=").replace(/^["']|["']$/g, "").trim();
          if (!process.env[key.trim()]) {
            process.env[key.trim()] = val;
          }
        }
      }
    }
  }
}

loadEnv();

/**
 * Normalizes any embedding vector to strictly 768 dimensions for Supabase VECTOR(768) compatibility.
 * - If vector length === 768, returns as-is.
 * - If vector length > 768 (e.g. 1536), slices first 768 dimensions and re-normalizes L2 so ||v||_2 = 1.0.
 * - If vector length < 768, pads with zeros and re-normalizes.
 */
export function normalizeVectorTo768(vec: number[]): number[] {
  if (!vec || vec.length === 0) {
    return new Array(768).fill(0);
  }

  let sliced: number[];
  if (vec.length >= 768) {
    sliced = vec.slice(0, 768);
  } else {
    sliced = [...vec, ...new Array(768 - vec.length).fill(0)];
  }

  // L2 Norm Re-normalization
  let sumSq = 0;
  for (let i = 0; i < sliced.length; i++) {
    sumSq += sliced[i] * sliced[i];
  }

  const norm = Math.sqrt(sumSq);
  if (norm === 0) return sliced;

  return sliced.map((val) => val / norm);
}

async function runSpikeTest() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  console.log("=================== [OPENROUTER SPIKE TEST] ===================");
  console.log("API Key configured:", apiKey ? `YES (${apiKey.slice(0, 8)}...)` : "NO");

  if (!apiKey) {
    console.warn("⚠️ OPENROUTER_API_KEY is not set in environment. Skipping network test.");
    console.log("\nVector Dimension Adapter Unit Verification:");
    const mock1536 = new Array(1536).fill(0.5);
    const adapted = normalizeVectorTo768(mock1536);
    console.log(`- Input vector length : 1536`);
    console.log(`- Output vector length: ${adapted.length}`);
    const l2Norm = Math.sqrt(adapted.reduce((acc, val) => acc + val * val, 0));
    console.log(`- Adapted L2 Norm     : ${l2Norm.toFixed(6)} (Expected: 1.000000)`);
    console.log("===============================================================\n");
    return;
  }

  const model = process.env.OPENROUTER_EMBEDDING_MODEL || "openai/text-embedding-3-small";
  console.log(`Testing embeddings endpoint with model "${model}" & dimensions: 768...`);

  try {
    const res = await fetch("https://openrouter.ai/api/v1/embeddings", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://meyyurai.app",
        "X-Title": "Meyyurai Legal Assistant Spike",
      },
      body: JSON.stringify({
        model,
        input: "Equal remuneration for equal work under Indian Labour Law.",
        dimensions: 768,
      }),
    });

    console.log(`Response Status: ${res.status} ${res.statusText}`);

    if (res.ok) {
      const data = (await res.json()) as any;
      const returnedVector = data.data?.[0]?.embedding;
      if (Array.isArray(returnedVector)) {
        console.log(`✓ Returned vector raw dimension length: ${returnedVector.length}`);
        const adapted = normalizeVectorTo768(returnedVector);
        console.log(`✓ Dimension adapter output length     : ${adapted.length}`);
        const norm = Math.sqrt(adapted.reduce((a, b) => a + b * b, 0));
        console.log(`✓ L2 Norm after adaptation           : ${norm.toFixed(6)}`);
      } else {
        console.warn("⚠️ Response payload did not contain embedding array:", JSON.stringify(data));
      }
    } else {
      const errText = await res.text();
      console.warn(`❌ OpenRouter API returned error ${res.status}: ${errText}`);
    }
  } catch (err: any) {
    console.error("❌ Exception calling OpenRouter embeddings:", err.message);
  }

  console.log("===============================================================\n");
}

runSpikeTest();
