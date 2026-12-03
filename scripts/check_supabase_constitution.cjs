const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envContent = fs.readFileSync('frontend/.env', 'utf8');
let supabaseUrl = '';
let supabaseKey = '';

envContent.split('\n').forEach(line => {
  if (line.startsWith('VITE_SUPABASE_URL=')) supabaseUrl = line.split('=')[1].replace(/['"]/g, '').trim();
  if (line.startsWith('VITE_SUPABASE_PUBLISHABLE_KEY=')) supabaseKey = line.split('=')[1].replace(/['"]/g, '').trim();
});

console.log('Connecting to Supabase at:', supabaseUrl);
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
  try {
    const { data, error, count } = await supabase
      .from('constitution_articles')
      .select('*', { count: 'exact', head: true });
    
    if (error) {
      console.log('Error querying constitution_articles on Supabase:', error.message, error.code);
    } else {
      console.log('Success! constitution_articles table exists on Supabase. Row count:', count);
    }

    // Also check category tables
    const categoryTables = [
      'law_civil_matters', 'law_consumer_rights', 'law_criminal_law',
      'law_cyber_crime', 'law_domestic_violence', 'law_general_awareness',
      'law_labour_employment', 'law_property_rental', 'law_traffic_rules',
      'law_women_child_safety'
    ];
    for (const t of categoryTables) {
      const res = await supabase.from(t).select('*', { count: 'exact', head: true });
      if (res.error) {
        console.log(`Table ${t}: Error (${res.error.message})`);
      } else {
        console.log(`Table ${t}: Exists, count = ${res.count}`);
      }
    }
  } catch (err) {
    console.error('Unexpected error:', err);
  }
}

check();
