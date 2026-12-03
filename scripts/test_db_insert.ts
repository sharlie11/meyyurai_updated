import { createClient } from "@supabase/supabase-js";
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

const supabaseUrl = process.env.SUPABASE_URL || "https://fynfbbuxafzdqmitetfq.supabase.co";
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_k0zGHSGxlVZw6v09hOZUeA_wKSfySTS";

const client = createClient(supabaseUrl, supabaseKey);

async function testInsert() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || key === "your_supabase_service_role_key") {
    console.log("⚠️ SUPABASE_SERVICE_ROLE_KEY is still placeholder. Please add valid key to .env file.");
  }

  console.log("Attempting sign up...");
  const testEmail = `user_${Date.now()}@test.com`;
  const { data: signUpData, error: signUpErr } = await client.auth.signUp({
    email: testEmail,
    password: "TestPassword123!",
  });

  if (signUpErr) {
    console.warn("Sign up error:", signUpErr.message);
  } else {
    console.log("✅ Sign up success! User ID:", signUpData.user?.id);
  }

  console.log("Testing insert into legal_documents...");
  const { data, error } = await client
    .from("legal_documents")
    .insert({
      title: "Test Ingestion Act 2026",
      act_name: "Test Ingestion Act",
      enactment_year: 2026,
      ministry: "Ministry of Law and Justice",
      document_type: "Act",
      official_url: "https://www.indiacode.nic.in/handle/123456789/99999",
      last_updated_by_source: "2026-08-21",
    })
    .select("id")
    .single();

  if (error) {
    console.error("❌ Insert Error:", error.message);
  } else {
    console.log("✅ Successfully inserted record! ID:", data.id);
    await client.from("legal_documents").delete().eq("id", data.id);
    console.log("✅ Cleaned up test record.");
  }
}

testInsert().catch(console.error);
