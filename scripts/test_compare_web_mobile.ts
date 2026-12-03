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

import { GeminiProvider } from '../src/lib/ai/providers/gemini';
import { sendLegalAIQuery as mobileSendLegalAIQuery } from '../Meyyurai-Mobile/src/lib/ai-provider';

async function compareWebAndMobile() {
  const question = "What should I do if my employer is withholding my salary?";

  console.log("==================================================================");
  console.log("       MOBILE VS WEB AI RESPONSE COMPARISON AUDIT                  ");
  console.log("==================================================================");
  console.log("QUESTION:", question);
  console.log("------------------------------------------------------------------");

  // 1. Mobile AI (Local Rule-Engine)
  console.log("📱 MOBILE AI (sendLegalAIQuery local fallback response):");
  const mobileRes = await mobileSendLegalAIQuery(question, 'en');
  console.log(JSON.stringify(mobileRes, null, 2));

  console.log("------------------------------------------------------------------");

  // 2. Web AI (Gemini Provider with GEMINI_API_KEY)
  console.log("🌐 WEB AI (GeminiProvider response via API):");
  try {
    const gemini = new GeminiProvider();
    const inv = await gemini.investigate(question, []);
    const combined = await gemini.generateCombinedRAGResponse(
      question,
      inv.internal_case_summary,
      [], // 0 DB docs
      []
    );
    console.log(JSON.stringify(combined, null, 2));
  } catch (err: any) {
    console.log("Gemini Error:", err.message || err);
  }

  console.log("==================================================================");
}

compareWebAndMobile();
