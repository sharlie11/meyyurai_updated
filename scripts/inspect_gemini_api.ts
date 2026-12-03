import fs from 'fs';
import path from 'path';

const env = fs.readFileSync('.env', 'utf8');
const keyMatch = env.match(/GEMINI_API_KEY="?([^\r\n"]+)"?/);
const key = keyMatch ? keyMatch[1] : '';

async function inspectModels() {
  console.log("Querying Google AI Studio models endpoint with configured API key...");
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;
  const res = await fetch(url);
  console.log('HTTP Status:', res.status, res.statusText);
  
  // Inspect response headers for any quota or rate limit info
  const rateLimitHeaders: Record<string, string> = {};
  res.headers.forEach((value, header) => {
    if (header.toLowerCase().includes('ratelimit') || header.toLowerCase().includes('quota')) {
      rateLimitHeaders[header] = value;
    }
  });
  console.log('Rate Limit Headers returned by Google:', rateLimitHeaders);

  const data = await res.json();
  if (data.models) {
    console.log(`Total Models Available: ${data.models.length}`);
    const flashModels = data.models.filter((m: any) => 
      m.name.includes('flash') || m.name.includes('gemini-2') || m.name.includes('gemini-3') || m.name.includes('gemini-1.5')
    );
    console.log('Relevant Flash/Pro Models:');
    for (const m of flashModels) {
      console.log(`- ${m.name} (${m.displayName})`);
      console.log(`  Input tokens limit: ${m.inputTokenLimit}, Output tokens limit: ${m.outputTokenLimit}`);
    }
  } else {
    console.log('Error/Response:', data);
  }
}

inspectModels();
