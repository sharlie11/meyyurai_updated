const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL || 'https://fynfbbuxafzdqmitetfq.supabase.co';
const key = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_k0zGHSGxlVZw6v09hOZUeA_wKSfySTS';
const client = createClient(url, key);

async function checkMoreTables() {
  const possibleTables = [
    'contacts',
    'sos',
    'tracking',
    'location',
    'breadcrumbs',
    'documents',
    'chunks',
    'embeddings',
    'chat_history',
    'ai_logs',
    'voice_notes'
  ];

  for (const t of possibleTables) {
    try {
      const { data, count, error } = await client.from(t).select('*', { count: 'exact' });
      if (!error) {
        console.log(`Table '${t}': COUNT = ${count}`);
      }
    } catch (e) {}
  }
}

checkMoreTables();
