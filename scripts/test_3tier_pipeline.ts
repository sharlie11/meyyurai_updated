import fs from 'fs';
import path from 'path';

const envPath = path.resolve(process.cwd(), '.env');
let originalApiKey = "";
let originalProvider = "";

if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, 'utf8');
  for (const line of envConfig.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      let val = valueParts.join('=').trim();
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
      if (key === 'GEMINI_API_KEY') originalApiKey = val;
      if (key === 'AI_PROVIDER') originalProvider = val;
    }
  }
}

import { GeminiProvider } from '../src/lib/ai/providers/gemini';
import { OllamaProvider } from '../src/lib/ai/providers/ollama';

async function auditTier(tierName: string, providerSetup: () => Promise<any>) {
  console.log(`\n==================================================================`);
  console.log(` AUDIT CONDITION: ${tierName}`);
  console.log(`==================================================================`);

  try {
    const { provider, isFallbackExpected } = await providerSetup();
    const question = "What should I do if my employer is withholding my salary?";
    
    const inv = await provider.investigate(question, []);
    const combined = await provider.generateCombinedRAGResponse(
      question,
      inv.internal_case_summary,
      [],
      []
    );

    const lastFailed = (provider as any).lastCallFailed === true;
    const isFallback = isFallbackExpected || lastFailed;
    const providerName = isFallback ? "⚡ Offline Statutory Engine" : (provider instanceof OllamaProvider ? "Ollama (llama3)" : "Gemini 3.1 Flash");

    console.log("BADGE RENDERED :");
    if (isFallback) {
      console.log(`⚠️ Fallback Mode — limited guidance (${providerName})`);
    } else if (combined.explanation?.relevant_laws?.length > 0) {
      console.log(`✓ Verified — ${providerName} + RAG (${combined.explanation.relevant_laws.length} Legal Sources)`);
    } else {
      console.log(`General guidance — no specific statute matched (${providerName})`);
    }

    console.log("\nRAW RESPONSE JSON:");
    console.log(JSON.stringify({
      is_fallback: isFallback,
      provider_name: providerName,
      retrieval_count: combined.explanation?.relevant_laws?.length || 0,
      situation_summary: combined.explanation?.situation_summary?.substring(0, 120) + "..."
    }, null, 2));
  } catch (err: any) {
    console.error("Tier Execution Exception:", err.message || err);
  }
}

async function runAllTierTests() {
  // 1. Tier 1: Valid Gemini Key Present
  await auditTier("TIER 1 (Valid Gemini API Key Present)", async () => {
    process.env.AI_PROVIDER = "gemini";
    process.env.GEMINI_API_KEY = originalApiKey;
    return { provider: new GeminiProvider(), isFallbackExpected: false };
  });

  // 2. Tier 2: Ollama Provider Configured (Ollama Offline -> Fallback to Tier 3 Statutory Engine)
  await auditTier("TIER 2 (Ollama Provider Configured - Offline Fallback to Tier 3)", async () => {
    process.env.AI_PROVIDER = "ollama";
    process.env.OLLAMA_BASE_URL = "http://localhost:11434";
    return { provider: new OllamaProvider(), isFallbackExpected: false };
  });

  // 3. Tier 3: Neither Key nor Ollama Available (Guaranteed Baseline Statutory Engine)
  await auditTier("TIER 3 (Baseline Offline Statutory Engine - Zero Key & Zero Ollama)", async () => {
    process.env.AI_PROVIDER = "gemini";
    process.env.GEMINI_API_KEY = ""; // Intentionally empty key
    return { provider: new GeminiProvider(), isFallbackExpected: true };
  });
}

runAllTierTests();
