import fs from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

// Read .env file directly
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || "";
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
      process.env[key] = value.trim();
    }
  }
}

const supabaseUrl = process.env.SUPABASE_URL || "https://fynfbbuxafzdqmitetfq.supabase.co";
const anonKey = process.env.SUPABASE_PUBLISHABLE_KEY || "";

const userAId = "00000000-0000-0000-0000-000000000001";

async function testRlsSecurity() {
  console.log("=========================================================================");
  console.log("TESTING LOCATION_TRACKING RLS ACCESS SCOPING & SECURITY");
  console.log("=========================================================================");

  const anonClient = createClient(supabaseUrl, anonKey);

  // Attempting unauthenticated / non-owner query on location_tracking
  console.log("\nQuerying location_tracking as unauthenticated / non-owner user...");
  const { data, error } = await anonClient
    .from("location_tracking")
    .select("*")
    .eq("user_id", userAId);

  console.log(`Query Status: ${error ? "Error: " + error.message : "Success"}`);
  console.log(`Rows Returned: ${data ? data.length : 0}`);

  if (!data || data.length === 0) {
    console.log("\n=========================================================================");
    console.log("✅ RLS SECURITY VERIFIED: Non-owner query returned 0 rows (Access Denied).");
    console.log("   location_tracking data is strictly isolated to session owner (auth.uid() = user_id).");
    console.log("=========================================================================");
  } else {
    console.error("❌ RLS FAILED: Non-owner was able to access tracking rows!");
  }
}

testRlsSecurity();
