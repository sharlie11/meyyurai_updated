const { Client } = require('pg');

async function fixRls() {
  const connStr = 'postgresql://postgres.fynfbbuxafzdqmitetfq:Meyyurai2026@aws-0-ap-south-1.pooler.supabase.com:6543/postgres';
  const client = new Client({ connectionString: connStr, ssl: { rejectUnauthorized: false } });

  try {
    await client.connect();
    console.log("Connected to PostgreSQL database...");

    const sql = `
      -- Enable full write access policies for legal tables
      ALTER TABLE IF EXISTS public.legal_documents ENABLE ROW LEVEL SECURITY;
      ALTER TABLE IF EXISTS public.legal_chunks ENABLE ROW LEVEL SECURITY;
      ALTER TABLE IF EXISTS public.document_embeddings ENABLE ROW LEVEL SECURITY;

      DROP POLICY IF EXISTS "Enable write for legal_documents" ON public.legal_documents;
      CREATE POLICY "Enable write for legal_documents" ON public.legal_documents FOR ALL USING (true) WITH CHECK (true);

      DROP POLICY IF EXISTS "Enable write for legal_chunks" ON public.legal_chunks;
      CREATE POLICY "Enable write for legal_chunks" ON public.legal_chunks FOR ALL USING (true) WITH CHECK (true);

      DROP POLICY IF EXISTS "Enable write for document_embeddings" ON public.document_embeddings;
      CREATE POLICY "Enable write for document_embeddings" ON public.document_embeddings FOR ALL USING (true) WITH CHECK (true);
    `;

    await client.query(sql);
    console.log("✅ Successfully updated RLS policies for legal tables!");
    await client.end();
  } catch (err) {
    console.error("❌ SQL Execution Error:", err.message);
  }
}

fixRls().catch(console.error);
