import fs from 'fs';

const env = fs.readFileSync('.env', 'utf8');
const urlMatch = env.match(/SUPABASE_URL="?([^\r\n"]+)"?/);
const keyMatch = env.match(/SUPABASE_PUBLISHABLE_KEY="?([^\r\n"]+)"?/);
const url = urlMatch ? urlMatch[1] : '';
const key = keyMatch ? keyMatch[1] : '';

console.log('Testing Supabase URL:', url);
const start = Date.now();
fetch(url + '/rest/v1/', { headers: { apikey: key }, signal: AbortSignal.timeout(4000) })
  .then(r => console.log('Supabase Status:', r.status, 'Latency:', Date.now() - start, 'ms'))
  .catch(e => console.log('Supabase Ping Result:', e.message));
