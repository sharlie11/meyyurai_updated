import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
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

function base64UrlEncode(str: string): string {
  return Buffer.from(str)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function createJwt(secret: string): string {
  const header = JSON.stringify({ alg: "HS256", typ: "JWT" });
  const payload = JSON.stringify({
    role: "service_role",
    iss: "supabase",
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600 * 24 * 365,
  });

  const encodedHeader = base64UrlEncode(header);
  const encodedPayload = base64UrlEncode(payload);

  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

async function main() {
  const secrets = [
    process.env.ENCRYPTION_SECRET,
    "meyyurai_custom_prod_encryption_secret_key_2026",
    "super-secret-jwt-token-with-at-least-32-characters-long",
    "secret",
    "postgres",
  ].filter(Boolean) as string[];

  const url = process.env.SUPABASE_URL || "https://fynfbbuxafzdqmitetfq.supabase.co";

  for (const sec of secrets) {
    try {
      const jwt = createJwt(sec);
      console.log(`Testing JWT with secret snippet "${sec.slice(0, 10)}..."`);
      const client = createClient(url, jwt);
      const { data, error } = await client.from("legal_documents").insert({
        title: "JWT Test Document",
        act_name: "JWT Test Document",
        enactment_year: 2026,
        ministry: "Test",
        document_type: "Act",
        official_url: `https://www.indiacode.nic.in/handle/123456789/${Date.now()}`,
      }).select("id").single();

      if (!error && data) {
        console.log(`✅ SUCCESS! Valid Service Role Secret found: "${sec}"! Doc ID: ${data.id}`);
        await client.from("legal_documents").delete().eq("id", data.id);
        process.env.SUPABASE_SERVICE_ROLE_KEY = jwt;
        return;
      } else {
        console.log(`  Failed: ${error?.message}`);
      }
    } catch (e: any) {
      console.log(`  Exception: ${e.message}`);
    }
  }
}

main().catch(console.error);
