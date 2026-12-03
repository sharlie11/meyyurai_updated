import fs from "fs";
import path from "path";
import { fetchAndIngestIndiaCodeAct, resolveActTitleToHandle } from "../src/lib/ingestion/indiacode-fetcher";
import { getServiceRoleClient } from "../src/lib/server-utils";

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

// 7 Target Legal Acts across Meyyurai's core domains
const TARGET_ACTS = [
  { name: "Payment of Wages Act, 1936", defaultHandle: "123456789/2275", domain: "Wages / Labor" },
  { name: "Information Technology Act, 2000", defaultHandle: "123456789/15612", domain: "Cyber Fraud / IT Act" },
  { name: "Consumer Protection Act, 2019", defaultHandle: "123456789/13197", domain: "Consumer Protection" },
  { name: "Transfer of Property Act, 1882", defaultHandle: "123456789/5443", domain: "Property Transfer" },
  { name: "Hindu Succession Act, 1956", defaultHandle: "123456789/1628", domain: "Succession / Property" },
  { name: "Bharatiya Nyaya Sanhita, 2023", defaultHandle: "123456789/18991", domain: "Women Safety / BNS Criminal Law" },
  { name: "Model Tenancy Act, 2021", defaultHandle: "123456789/17094", domain: "Tenancy / Rent Control" },
];

async function main() {
  console.log("===========================================================");
  console.log("🏛️  MEYYURAI REAL LEGAL ACTS INGESTION PIPELINE (PHASE 2)");
  console.log("===========================================================\n");

  const forceRefetch = process.argv.includes("--force");
  const client = getServiceRoleClient();

  // First clean legacy dummy zero-vector seeds if present
  console.log("🧹 Cleaning legacy dummy zero-vector seed data...");
  const { data: legacyDocs } = await client
    .from("legal_documents")
    .select("id, title")
    .ilike("title", "%Code on Wages%");

  if (legacyDocs && legacyDocs.length > 0) {
    for (const doc of legacyDocs) {
      console.log(`   - Removing legacy dummy document "${doc.title}" (ID: ${doc.id})`);
      await client.from("legal_documents").delete().eq("id", doc.id);
    }
  }

  let totalIngested = 0;
  let totalChunks = 0;
  let totalEmbeddings = 0;

  for (const item of TARGET_ACTS) {
    console.log(`\n📌 Domain: ${item.domain} | Target: ${item.name}`);
    let handleId: string | null = item.defaultHandle;

    // Try resolving if default handle fails or is missing
    if (!handleId) {
      handleId = await resolveActTitleToHandle(item.name);
    }

    if (!handleId) {
      console.error(`❌ Could not resolve handle for "${item.name}". Skipping.`);
      continue;
    }

    const result = await fetchAndIngestIndiaCodeAct(handleId, { forceRefetch });
    if (result.success) {
      totalIngested++;
      totalChunks += result.sections_ingested || 0;
      totalEmbeddings += result.embeddings_created || 0;
      console.log(`✅ Success for "${result.act_name}" (Doc ID: ${result.document_id})`);
    } else {
      console.error(`❌ Ingestion failed for "${item.name}": ${result.error}`);
    }
  }

  // Verification of embeddings in DB
  const { count: totalEmbeddingsInDb } = await client
    .from("document_embeddings")
    .select("id", { count: "exact", head: true });

  console.log("\n===========================================================");
  console.log(`📊 INGESTION SUMMARY REPORT`);
  console.log(`   - Acts Ingested           : ${totalIngested}/${TARGET_ACTS.length}`);
  console.log(`   - Total Chunks Inserted   : ${totalChunks}`);
  console.log(`   - Total Vector Embeddings : ${totalEmbeddingsInDb}`);
  console.log("===========================================================\n");
}

main().catch(console.error);
