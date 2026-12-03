import fs from "fs";
import path from "path";
import { fetchAndIngestIndiaCodeAct, resolveActTitleToHandle } from "../src/lib/ingestion/indiacode-fetcher";

// Load .env variables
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

async function main() {
  const args = process.argv.slice(2);
  const inputQuery = args.join(" ").trim() || "Payment of Wages Act";

  console.log("=========================================================================");
  console.log(`📜 [MEYYURAI INDIA CODE LAW FETCHER CLI]`);
  console.log(`   Target Query/Act: "${inputQuery}"`);
  console.log(`   OpenRouter Key  : ${process.env.OPENROUTER_API_KEY ? "CONFIGURED" : "NOT SET"}`);
  console.log("=========================================================================\n");

  console.log("🔍 Resolving India Code statute handle...");
  const handle = await resolveActTitleToHandle(inputQuery);

  if (!handle) {
    console.error(`❌ Could not resolve India Code handle for query: "${inputQuery}".`);
    process.exit(1);
  }

  console.log(`✓ Resolved Handle: "${handle}"`);
  console.log(`🚀 Triggering law fetch and ingestion pipeline...\n`);

  const result = await fetchAndIngestIndiaCodeAct(handle, { forceRefetch: false });

  console.log("=================== [INGESTION SUMMARY] ===================");
  console.log(`Success            : ${result.success}`);
  console.log(`Act Name           : ${result.act_name || "N/A"}`);
  console.log(`Document ID        : ${result.document_id || "N/A"}`);
  console.log(`Sections Ingested  : ${result.sections_ingested || 0}`);
  console.log(`Embeddings Created : ${result.embeddings_created || 0}`);
  console.log(`Cache Hit          : ${result.cache_hit ? "YES" : "NO"}`);
  console.log(`Checksum           : ${result.checksum || "N/A"}`);
  if (result.error) {
    console.error(`Error              : ${result.error}`);
  }
  console.log("===========================================================\n");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
