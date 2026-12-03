import { getServiceRoleClient } from "../src/lib/server-utils";

async function testTables() {
  const client = getServiceRoleClient();

  const tables = [
    "legal_documents",
    "legal_chunks",
    "document_embeddings",
    "rights_articles",
    "ai_sessions",
    "ai_messages",
    "chat_conversations",
    "bookmarks"
  ];

  for (const t of tables) {
    const { error } = await client.from(t as any).insert({} as any);
    console.log(`Table '${t}':`, error?.message || "NO RLS ERROR");
  }
}

testTables().catch(console.error);
