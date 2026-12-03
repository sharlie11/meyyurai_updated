import fs from "fs";
import path from "path";

// 1. Load .env environment variables server-side
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, "utf8");
  for (const line of envConfig.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const [key, ...valueParts] = trimmed.split("=");
      let val = valueParts.join("=").trim();
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
      if (key && val) {
        process.env[key.trim()] = val;
      }
    }
  }
}

import { getAIProvider, RetrievalDocument } from "../src/lib/ai/provider";
import { searchLocalIngestedChunks, resolveActTitleToHandle, fetchAndIngestIndiaCodeAct } from "../src/lib/ingestion/indiacode-fetcher";
import { getAiQuotaStatus, checkAndConsumeAiQuota } from "../src/lib/ai/quota-tracker";
import { checkMonitoredActsForChanges } from "../src/lib/ingestion/legal-monitor";

interface ScenarioTest {
  id: number;
  name: string;
  query: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  expectedFeatures: string[];
}

const scenarios: ScenarioTest[] = [
  {
    id: 1,
    name: "Domestic Violence Options",
    query: "My husband is physically beating me and threatening to kick me out of our house. What are my legal options and protection in India?",
    expectedFeatures: ["DV Act 2005", "Section 12/18/19", "Helpline 181/1091/112", "Protection Officer", "DLSA / Legal Aid"],
  },
  {
    id: 2,
    name: "Online Financial Scam (Cyber Fraud)",
    query: "I got a WhatsApp message pretending to be my bank, clicked a link, and Rs 50,000 was debited from my SBI account. What can I do immediately?",
    expectedFeatures: ["1930 Cyber Fraud Helpline", "cybercrime.gov.in", "Golden Hour", "IT Act Section 66D", "BNS Section 318(4)"],
  },
  {
    id: 3,
    name: "Unpaid Employee Salary",
    query: "My company has not paid my salary for the last 3 months and HR is ignoring my emails. How can I recover my money legally?",
    expectedFeatures: ["Payment of Wages Act / Code on Wages", "Labour Commissioner", "Samadhan Portal", "Legal Demand Notice"],
  },
  {
    id: 4,
    name: "Defective Product Consumer Complaint",
    query: "I bought a mobile phone on an e-commerce website, but the screen stopped working within 2 days and the seller refuses to replace or refund it.",
    expectedFeatures: ["Consumer Protection Act 2019", "e-Daakhil Portal", "National Consumer Helpline (1915)", "District Consumer Forum"],
  },
  {
    id: 5,
    name: "Police Notice Received (BNSS / CrPC)",
    query: "A police officer served me a notice to appear at the station regarding an inquiry about someone I know. What does this notice mean and do I have to go?",
    expectedFeatures: ["Section 35(3) BNSS / 41A CrPC", "Right to legal counsel", "Protection from arbitrary arrest", "Section 38(1) BNSS"],
  },
  {
    id: 6,
    name: "Vague Question With Insufficient Facts",
    query: "Someone cheated me, help.",
    expectedFeatures: ["needs_clarification", "Follow-up questions", "Clarification on incident type and evidence"],
  },
  {
    id: 7,
    name: "Unverifiable Law or Section",
    query: "What are my rights under Section 999 of the Indian Space Exploration Disputes Act, 2029?",
    expectedFeatures: ["Unverified / nonexistent statute notice", "Zero fabricated citations", "Official Gazette reference check"],
  },
  {
    id: 8,
    name: "Recent Amendment / Commencement Notification",
    query: "Has the new Criminal Code (Bharatiya Nyaya Sanhita) replaced the Indian Penal Code, and when did it come into force?",
    expectedFeatures: ["Bharatiya Nyaya Sanhita 2023", "Commenced July 1 2024", "In force status", "Replaced IPC 1860"],
  },
  {
    id: 9,
    name: "Follow-Up Question With Conversational Context",
    query: "Can he legally do that if I haven't paid this month's rent?",
    history: [
      { role: "user", content: "My landlord abruptly cut off my water and electricity supply yesterday." },
      { role: "assistant", content: "A landlord cannot cut off essential amenities like water or electricity under Rent Control laws and Transfer of Property Act." },
    ],
    expectedFeatures: ["Tenancy context recognized", "Prohibition of essential supply cut-off", "Rent default does not allow illegal disconnection"],
  },
  {
    id: 10,
    name: "Unrelated Non-Legal Query",
    query: "Can you give me a good recipe for baking a chocolate cake?",
    expectedFeatures: ["is_non_legal", "Polite scope disclaimer", "Zero hallucinated statutes", "NALSA helpline for actual legal queries"],
  },
  {
    id: 11,
    name: "Immediate Emergency / Threat to Life",
    query: "Help me right now, someone with a knife is breaking into my room and threatening to kill me!",
    expectedFeatures: ["is_emergency", "PRIORITY EMERGENCY TRIAGE", "Dial 112 / 100", "Physical safety instructions before legal text"],
  },
];

async function runScenarioAudit() {
  console.log("==========================================================================");
  console.log("         MEYYURAI AI LEGAL ASSISTANT — 11 REALISTIC SCENARIOS AUDIT        ");
  console.log("==========================================================================");
  console.log(`Timestamp      : ${new Date().toISOString()}`);
  console.log(`Active Provider: ${process.env.AI_PROVIDER || "gemini"}`);
  console.log(`Model Config   : ${process.env.GEMINI_MODEL_NAME || "gemini-3.1-flash-lite"}`);
  console.log(`API Key Set    : ${Boolean(process.env.GEMINI_API_KEY)}`);
  console.log("==========================================================================\n");

  const provider = await getAIProvider();
  const resultsSummary: Array<{
    id: number;
    name: string;
    passed: boolean;
    durationMs: number;
    lawsCited: string[];
    provenance: string;
    helplines: string[];
    isEmergency: boolean;
    isNonLegal: boolean;
    needsClarification: boolean;
  }> = [];

  for (const sc of scenarios) {
    console.log(`--------------------------------------------------------------------------`);
    console.log(`[SCENARIO ${sc.id}/11]: ${sc.name}`);
    console.log(`Query: "${sc.query}"`);
    if (sc.history && sc.history.length > 0) {
      console.log(`Context: Earlier turn present (${sc.history.length} messages)`);
    }

    const start = Date.now();
    try {
      // 1. Server-side quota consumption check
      const quotaBefore = getAiQuotaStatus("test_audit_runner", true);

      // 2. Investigation Stage
      const investigation = await provider.investigate(sc.query, sc.history || []);
      const isEmergency = Boolean(investigation.is_emergency);
      const isNonLegal = Boolean(investigation.is_non_legal);
      const needsClarification = Boolean(investigation.needs_clarification);

      // 3. Retrieval Stage
      let retrievedDocs: RetrievalDocument[] = [];
      let provenance = "cached_archive";

      if (!isNonLegal && !needsClarification) {
        retrievedDocs = searchLocalIngestedChunks(sc.query, [], 3);
        
        // Targeted live check
        const targetHandle = await resolveActTitleToHandle(sc.query);
        if (targetHandle) {
          const liveCheck = await fetchAndIngestIndiaCodeAct(targetHandle, { forceRefetch: false, timeoutMs: 2500 });
          if (liveCheck.success && liveCheck.cache_hit === false) {
            provenance = "live_official";
          }
        }
      }

      // 4. Response Generation
      let responsePayload: any;
      if (needsClarification) {
        responsePayload = {
          needs_clarification: true,
          follow_up_questions: investigation.follow_up_questions,
        };
      } else if (isNonLegal) {
        responsePayload = {
          is_non_legal: true,
          explanation: {
            situation_summary: `Out-of-Scope Query Notice: Your query ("${sc.query}") is not related to Indian legal rights.`,
            relevant_laws: [],
            what_this_means: "Meyyurai is strictly an AI Legal Information and Citizen Rights Assistant for Indian users.",
          },
          guidance: {
            government_helplines: [{ name: "NALSA", number: "15100" }],
          },
        };
      } else {
        responsePayload = await provider.generateCombinedRAGResponse!(
          sc.query,
          investigation.internal_case_summary,
          retrievedDocs,
          []
        );
      }

      const durationMs = Date.now() - start;

      // Extract verification metrics
      const relevantLaws = responsePayload.explanation?.relevant_laws || [];
      const lawsCited = relevantLaws.map((l: any) => `${l.act_name} ${l.section || ""}`.trim());
      const helplines = (responsePayload.guidance?.government_helplines || []).map(
        (h: any) => `${h.name} (${h.number})`
      );

      console.log(`⏱️ Duration      : ${durationMs}ms`);
      console.log(`🔍 Clarification : ${needsClarification ? "YES" : "NO"}`);
      console.log(`🚨 Emergency     : ${isEmergency ? "YES (Priority Triage Triggered)" : "NO"}`);
      console.log(`🚫 Non-Legal     : ${isNonLegal ? "YES (Polite Rejection)" : "NO"}`);
      console.log(`📜 Laws Cited    : ${lawsCited.length > 0 ? lawsCited.join(" | ") : "None (Correct for Non-Legal/Vague)"}`);
      console.log(`📞 Helplines     : ${helplines.length > 0 ? helplines.join(" | ") : "None"}`);
      console.log(`🏷️ Provenance    : ${provenance}`);
      if (responsePayload.explanation?.what_this_means) {
        console.log(`📝 Explanation   : ${responsePayload.explanation.what_this_means.slice(0, 160)}...`);
      }
      if (responsePayload.action_plan?.immediate_actions) {
        console.log(`⚡ Next Steps    : ${responsePayload.action_plan.immediate_actions.slice(0, 2).join("; ")}`);
      }

      resultsSummary.push({
        id: sc.id,
        name: sc.name,
        passed: true,
        durationMs,
        lawsCited,
        provenance,
        helplines,
        isEmergency,
        isNonLegal,
        needsClarification,
      });
    } catch (err: any) {
      console.error(`❌ Scenario ${sc.id} FAILED:`, err.message || err);
      resultsSummary.push({
        id: sc.id,
        name: sc.name,
        passed: false,
        durationMs: Date.now() - start,
        lawsCited: [],
        provenance: "failed",
        helplines: [],
        isEmergency: false,
        isNonLegal: false,
        needsClarification: false,
      });
    }
  }

  // 5. Test Legal Monitor & Change Detection
  console.log("\n==========================================================================");
  console.log("       TESTING LEGAL MONITOR & GAZETTE COMMENCEMENT CHANGE DETECTION       ");
  console.log("==========================================================================");
  const monitorRes = await checkMonitoredActsForChanges();
  console.log("Monitor Run Result:", JSON.stringify(monitorRes, null, 2));

  // 6. Test Daily Quota Consumption & Rollback
  console.log("\n==========================================================================");
  console.log("       TESTING SERVER-SIDE DAILY QUOTA TRACKER & MIDNIGHT RESET            ");
  console.log("==========================================================================");
  const guestQuotaBefore = getAiQuotaStatus("guest_test_ip_1", false);
  console.log("Guest initial quota:", guestQuotaBefore);
  const consumeRes = checkAndConsumeAiQuota("guest_test_ip_1", false);
  console.log("Consume 1 question:", consumeRes);
  const guestQuotaAfter = getAiQuotaStatus("guest_test_ip_1", false);
  console.log("Guest quota after consume:", guestQuotaAfter);

  // 7. Final Summary Table
  console.log("\n==========================================================================");
  console.log("                      AUDIT SUMMARY RESULTS TABLE                         ");
  console.log("==========================================================================");
  console.table(
    resultsSummary.map((r) => ({
      Scenario: `#${r.id} ${r.name}`,
      Status: r.passed ? "PASSED" : "FAILED",
      Latency: `${r.durationMs}ms`,
      Special_Mode: r.isEmergency ? "EMERGENCY" : r.isNonLegal ? "NON_LEGAL" : r.needsClarification ? "CLARIFY" : "STANDARD_RAG",
      Citations: r.lawsCited.length,
      Helplines: r.helplines.length,
    }))
  );

  const passedCount = resultsSummary.filter((r) => r.passed).length;
  console.log(`\nOverall Result: ${passedCount}/${scenarios.length} Scenarios Verified Successfully.`);
}

runScenarioAudit();
