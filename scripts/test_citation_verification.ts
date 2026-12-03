import fs from "fs";
import path from "path";
import { getServiceRoleClient } from "../src/lib/server-utils";
import { getAIProvider, RetrievalDocument, GovernmentService } from "../src/lib/ai/provider";
import { searchLocalIngestedChunks } from "../src/lib/ingestion/indiacode-fetcher";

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

const AUDIT_5_QUERIES = [
  {
    id: "Q1",
    domain: "Wages / Labor",
    query: "My employer hasn't paid my salary for 2 months and is deducting money arbitrarily without notice",
  },
  {
    id: "Q2",
    domain: "Cyber Fraud / IT Act",
    query: "Money was stolen from my bank account via an online OTP banking fraud scam",
  },
  {
    id: "Q3",
    domain: "Consumer Protection",
    query: "Bought a defective phone online and the seller refuses to give refund or replacement",
  },
  {
    id: "Q4",
    domain: "Property / Succession",
    query: "Brother grabbed ancestral property and is selling land without legal heir consent",
  },
  {
    id: "Q5",
    domain: "Tenancy / Eviction",
    query: "Landlord trying to evict tenant without notice and refusing security deposit refund",
  },
];

async function runCitationVerificationAudit() {
  console.log("===========================================================");
  console.log("📊 MEYYURAI PHASE 2 AUDIT: CITATION VERIFICATION TEST");
  console.log("===========================================================\n");

  const client = getServiceRoleClient();
  const provider = await getAIProvider();

  let totalMismatches = 0;
  let totalCitationsEvaluated = 0;
  let totalPassedQueries = 0;

  for (const item of AUDIT_5_QUERIES) {
    console.log(`===========================================================`);
    console.log(`TEST QUERY ${item.id} [${item.domain}]: "${item.query}"`);
    console.log(`===========================================================`);

    const searchQuery = item.query;

    // 1. Embed & Retrieve Chunks via hybrid_search_legal_chunks RPC or local vector store
    const queryEmbedding = await provider.generateEmbedding(searchQuery);

    let retrievedDocs: RetrievalDocument[] = [];
    const { data: rpcData, error: rpcErr } = await client.rpc("hybrid_search_legal_chunks", {
      query_text: searchQuery,
      query_embedding: queryEmbedding,
      match_count: 5,
    });

    if (!rpcErr && rpcData && Array.isArray(rpcData) && rpcData.length > 0) {
      retrievedDocs = rpcData as unknown as RetrievalDocument[];
    } else {
      retrievedDocs = searchLocalIngestedChunks(searchQuery, queryEmbedding, 5);
    }

    console.log(`\n1. RETRIEVED CHUNKS (${retrievedDocs.length}):`);
    if (retrievedDocs.length === 0) {
      console.log(`   (0 Chunks Retrieved — Testing Zero-Document Fallback Mode)`);
    } else {
      retrievedDocs.forEach((doc, idx) => {
        console.log(`   [Chunk ${idx + 1}] Act: "${doc.act_name}" | Section: "${doc.section_number}" | Title: "${doc.chapter_title}" | Similarity: ${doc.similarity?.toFixed(4)}`);
      });
    }

    // 2. Generate Combined RAG Response
    const mockServices: GovernmentService[] = [
      {
        id: "nalsa-1",
        service_type: "Legal Aid",
        name: "National Legal Services Authority (NALSA)",
        contact_details: { phone: "15100" },
        jurisdiction: "Central",
        description: "Free statutory legal assistance for citizens",
      },
    ];

    let combinedRes;
    if (typeof provider.generateCombinedRAGResponse === "function") {
      combinedRes = await provider.generateCombinedRAGResponse(item.query, undefined, retrievedDocs, mockServices);
    } else {
      const explanation = await provider.explain(item.query, undefined, retrievedDocs);
      const guidance = await provider.guide(explanation, mockServices);
      const action_plan = await provider.generateActionPlan(guidance);
      combinedRes = { explanation, guidance, action_plan };
    }

    const { explanation } = combinedRes;

    // 3. Citation Traceability Audit & Verification
    console.log(`\n2. AI GENERATED EXPLANATION SUMMARY:`);
    console.log(`   "${explanation.situation_summary}"`);

    console.log(`\n3. CITED LAWS VERIFICATION:`);
    const citedLaws = explanation.relevant_laws || [];

    if (citedLaws.length === 0) {
      console.log(`   No specific statutory sections cited.`);
      if (retrievedDocs.length === 0) {
        console.log(`   ✓ Correct behavior for 0 retrieved chunks.`);
      }
    }

    let queryMismatches = 0;

    for (const law of citedLaws) {
      totalCitationsEvaluated++;
      const citedAct = (law.act_name || "").toLowerCase();
      const citedSec = (law.section || "").toLowerCase();

      // Check against retrievedDocs
      const isTraceable = retrievedDocs.some((doc) => {
        const docAct = (doc.act_name || "").toLowerCase();
        const docSec = (doc.section_number || "").toLowerCase();
        const docText = (doc.official_text || "").toLowerCase();

        const citedNum = citedSec.match(/\d+[a-z]?/i)?.[0];
        const docNum = docSec.match(/\d+[a-z]?/i)?.[0];

        const actMatches = !citedAct || docAct.includes(citedAct) || citedAct.includes(docAct);
        const secMatches = (citedNum && docNum && citedNum === docNum) || docSec.includes(citedSec) || docText.includes(citedSec);

        return actMatches && secMatches;
      });

      if (isTraceable) {
        console.log(`   ✅ PASS: Cited "${law.act_name}" -> "${law.section}" is 100% TRACEABLE to retrieved chunk.`);
      } else {
        queryMismatches++;
        totalMismatches++;
        console.error(`   ❌ MISMATCH: Cited "${law.act_name}" -> "${law.section}" was NOT present in retrieved chunks!`);
      }
    }

    if (queryMismatches === 0) {
      totalPassedQueries++;
      console.log(`\nVERDICT FOR ${item.id}: ✅ ZERO MISMATCHES`);
    } else {
      console.error(`\nVERDICT FOR ${item.id}: ❌ ${queryMismatches} MISMATCH(ES) FOUND`);
    }
    console.log(`\n`);
  }

  console.log("===========================================================");
  console.log("🏆 CITATION VERIFICATION AUDIT FINAL SUMMARY");
  console.log(`   - Test Queries Evaluated  : ${AUDIT_5_QUERIES.length}`);
  console.log(`   - Passed (0 Mismatches)  : ${totalPassedQueries}/${AUDIT_5_QUERIES.length}`);
  console.log(`   - Total Citations Tested : ${totalCitationsEvaluated}`);
  console.log(`   - Total Mismatches Found : ${totalMismatches}`);
  console.log("===========================================================");

  if (totalMismatches === 0) {
    console.log("\n🎉 AUDIT PASSED WITH ZERO MISMATCHES BAR ACHIEVED!\n");
  } else {
    console.error(`\n❌ AUDIT FAILED: ${totalMismatches} mismatch(es) detected.\n`);
    process.exit(1);
  }
}

runCitationVerificationAudit().catch(console.error);
