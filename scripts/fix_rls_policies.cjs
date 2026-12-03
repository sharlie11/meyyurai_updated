const { Client } = require('pg');

async function fixRls() {
  const projectRef = 'fynfbbuxafzdqmitetfq';
  const possibleUrls = [
    `postgresql://postgres.${projectRef}:Meyyurai2026@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`,
    `postgresql://postgres.${projectRef}:Meyyurai2026@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`,
  ];

  let connected = false;
  for (const connStr of possibleUrls) {
    try {
      console.log(`Trying DB connection... ${connStr.replace(/:[^:@]+@/, ':****@')}`);
      const client = new Client({ connectionString: connStr, ssl: { rejectUnauthorized: false } });
      await client.connect();
      console.log("Connected to PostgreSQL database!");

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
      await client.end();
      console.log("✅ Successfully updated RLS policies for legal tables!");
      connected = true;
      break;
    } catch (e) {
      console.error(`Connection attempt info: ${e.message}`);
    }
  }

  if (!connected) {
    console.error("❌ Could not connect to DB via any pooler/direct URL.");
  }
}

fixRls().catch(console.error);
