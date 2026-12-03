import { getServiceRoleClient } from "../src/lib/server-utils";
import path from "path";
import fs from "fs";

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

async function checkDb() {
  const client = getServiceRoleClient();

  const { data: docs, error: docErr } = await client.from("legal_documents").select("*");
  const { data: chunks, error: chunkErr } = await client.from("legal_chunks").select("id, section_number, chapter_title, document_id").limit(10);
  const { count: embCount, error: embErr } = await client.from("document_embeddings").select("id", { count: "exact", head: true });

  console.log("=== DB STATUS ===");
  console.log("Documents Error:", docErr?.message || "None");
  console.log("Documents Count:", docs?.length || 0);
  if (docs && docs.length > 0) {
    docs.forEach(d => console.log(`  - [Doc] Title: "${d.title}" | ID: ${d.id}`));
  }

  console.log("\nChunks Error:", chunkErr?.message || "None");
  console.log("Chunks Sample Count:", chunks?.length || 0);
  if (chunks && chunks.length > 0) {
    chunks.forEach(c => console.log(`  - [Chunk] ${c.section_number}: "${c.chapter_title}" | DocID: ${c.document_id}`));
  }

  console.log("\nEmbeddings Error:", embErr?.message || "None");
  console.log("Embeddings Total Count:", embCount || 0);
}

checkDb().catch(console.error);
