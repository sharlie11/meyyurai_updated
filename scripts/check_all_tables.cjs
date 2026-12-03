const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL || 'https://fynfbbuxafzdqmitetfq.supabase.co';
const key = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_k0zGHSGxlVZw6v09hOZUeA_wKSfySTS';
const client = createClient(url, key);

async function checkAllPossibleTables() {
  const possibleTables = [
    'legal_documents',
    'legal_chunks',
    'document_embeddings',
    'support_organizations',
    'rights_articles',
    'rights_categories',
    'statutory_chunks',
    'statutory_embeddings',
    'legal_sections',
    'emergency_contacts',
    'tracking_sessions',
    'location_breadcrumbs',
    'sos_alerts',
    'profiles',
    'user_profiles'
  ];

  console.log('--- SUPABASE DATABASE AUDIT ---');
  for (const t of possibleTables) {
    try {
      const { data, count, error } = await client.from(t).select('*', { count: 'exact' });
      if (error) {
        console.log(`Table '${t}': ERROR (${error.message} - Code: ${error.code})`);
      } else {
        console.log(`Table '${t}': COUNT = ${count}`);
        if (data && data.length > 0) {
          console.log(`  Sample 1st row:`, JSON.stringify(data[0]).substring(0, 200));
        }
      }
    } catch (e) {
      console.log(`Table '${t}': EXCEPTION (${e.message})`);
    }
  }
}

checkAllPossibleTables();
