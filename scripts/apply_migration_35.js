const fs = require('fs');
const path = require('path');
const { createClient } = require('../frontend/node_modules/@supabase/supabase-js');
const { Client } = require('../frontend/node_modules/pg');

const url = process.env.SUPABASE_URL || 'https://fynfbbuxafzdqmitetfq.supabase.co';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_k0zGHSGxlVZw6v09hOZUeA_wKSfySTS';

async function main() {
  console.log("==========================================================================");
  console.log("   Meyyurai Supabase Law Tables & Constitution Articles Migrator (35)    ");
  console.log("==========================================================================");

  const sqlPath = path.join(__dirname, '../database/supabase/migration/35_constitution_and_category_laws.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  const projectRef = 'fynfbbuxafzdqmitetfq';
  const connectionStrings = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    `postgresql://postgres.${projectRef}:Meyyurai2026@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`,
    `postgresql://postgres.${projectRef}:Meyyurai2026@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`,
  ].filter(Boolean);

  let pgConnected = false;
  for (const connStr of connectionStrings) {
    try {
      console.log(`Attempting direct PostgreSQL connection to Supabase pooler...`);
      const client = new Client({ connectionString: connStr, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 5000 });
      await client.connect();
      console.log("Connected directly to Supabase PostgreSQL!");
      await client.query(sql);
      await client.end();
      console.log("SUCCESS: Migration 35 executed directly on Supabase PostgreSQL!");
      pgConnected = true;
      break;
    } catch (e) {
      console.log(`Direct PG connection info: ${e.message}`);
    }
  }

  if (!pgConnected) {
    console.log("\nNotice: Outbound TCP ports 5432/6543 require either direct DB access or applying via Supabase Dashboard SQL Editor.");
    console.log(`File ready for Supabase Dashboard: ${sqlPath}`);
  }

  // Also verify accessibility through Supabase Client REST
  const sb = createClient(url, key);
  console.log("\nVerifying Supabase REST endpoints...");
  try {
    const { count, error } = await sb.from('constitution_articles').select('*', { count: 'exact', head: true });
    if (!error) {
      console.log(`Supabase constitution_articles table accessible via REST! Count: ${count}`);
    } else {
      console.log(`Supabase REST note: ${error.message} (Apply 35_constitution_and_category_laws.sql in Supabase Dashboard SQL Editor to publish cloud tables).`);
    }
  } catch (err) {
    console.log(`REST test info: ${err.message}`);
  }
}

main().catch(console.error);
