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

async function testGeminiHiInput() {
  process.env.AI_PROVIDER = "gemini";
  const question = "hi";
  console.log("==================================================================");
  console.log("             TESTING GEMINI AI RESPONSE FOR INPUT 'hi'            ");
  console.log("==================================================================");

  try {
    const gemini = new GeminiProvider();
    const inv = await gemini.investigate(question, []);
    
    if (inv.needs_clarification) {
      const clarificationResponse = {
        needs_clarification: true,
        is_fallback: false,
        provider_name: "Gemini 3.1 Flash",
        retrieval_count: 0,
        follow_up_questions: inv.follow_up_questions || ["Could you please provide more details?"],
      };
      console.log("RAW RESPONSE JSON (Needs Clarification / Greeting):");
      console.log(JSON.stringify(clarificationResponse, null, 2));
    } else {
      const combined = await gemini.generateCombinedRAGResponse(
        question,
        inv.internal_case_summary,
        [], // 0 DB docs
        []
      );
      const aiResponse = {
        needs_clarification: false,
        is_fallback: false,
        provider_name: "Gemini 3.1 Flash",
        retrieval_count: 0,
        internal_case_summary: inv.internal_case_summary,
        explanation: combined.explanation,
        guidance: combined.guidance,
        action_plan: combined.action_plan,
      };
      console.log("RAW RESPONSE JSON (0 Chunks Retrieved):");
      console.log(JSON.stringify(aiResponse, null, 2));
    }
  } catch (err: any) {
    console.error("Error:", err);
  }
  console.log("==================================================================");
}

testGeminiHiInput();
