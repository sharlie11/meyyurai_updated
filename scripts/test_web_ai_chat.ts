import fs from 'fs';
import path from 'path';

const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, 'utf8');
  for (const line of envConfig.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      let val = valueParts.join('=').trim();
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
      if (key && val) {
        process.env[key.trim()] = val;
      }
    }
  }
}

import { getAIProvider } from '../src/lib/ai/provider';

async function testAI() {
  console.log("--- WEB AI CHAT END-TO-END TEST ---");
  console.log("AI_PROVIDER =", process.env.AI_PROVIDER);
  console.log("OLLAMA_BASE_URL =", process.env.OLLAMA_BASE_URL);
  
  try {
    const provider = await getAIProvider();
    console.log("Provider instantiated:", provider.constructor.name);
    
    const question = "What should I do if my employer is withholding my salary?";
    console.log("Sending question:", question);
    
    const startTime = Date.now();
    const investigation = await provider.investigate(question, []);
    console.log(`Investigation completed in ${Date.now() - startTime}ms`);
    
    const combined = await provider.generateCombinedRAGResponse!(
      question,
      investigation.internal_case_summary,
      [], // zero retrieved docs in DB
      []
    );
    
    console.log("\nRAW RESPONSE JSON:");
    console.log(JSON.stringify(combined, null, 2));
  } catch (err: any) {
    console.error("AI PROVIDER ERROR:", err.message || err);
  }
}

testAI();
