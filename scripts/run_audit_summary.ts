import { INDIAN_LAWS_DATABASE, searchIndianLaws } from "../src/lib/data/legal-statutes";
import { RIGHTS_DATA } from "../src/lib/data/rights-data";

console.log("================================================================================");
console.log("               MEYYURAI SYSTEM AUDIT: STATUTES & LEGAL SEARCH                  ");
console.log("================================================================================\n");

console.log("1. STATUTES DATABASE OVERVIEW:");
console.log(`- Total Statutes Registered: ${INDIAN_LAWS_DATABASE.length}`);
const catCounts: Record<string, number> = {};
for (const law of INDIAN_LAWS_DATABASE) {
  catCounts[law.categorySlug] = (catCounts[law.categorySlug] || 0) + 1;
}
for (const [slug, count] of Object.entries(catCounts)) {
  console.log(`  * ${slug}: ${count} verified statutes`);
}

console.log("\n2. CATEGORY KNOWLEDGE BASE (RIGHTS_DATA):");
for (const [key, val] of Object.entries(RIGHTS_DATA)) {
  console.log(`  * [${key}] ${val.title}:`);
  console.log(`    - Laws Count: ${val.laws?.length || 0}`);
  console.log(`    - Schemes Count: ${val.schemes?.length || 0}`);
  console.log(`    - Authorities Count: ${val.authorities?.length || 0}`);
}

console.log("\n3. HYBRID SEARCH ENGINE VERIFICATION:");
const queries = [
  "consumer defect",
  "salary unpaid wages",
  "domestic violence husband in-laws",
  "cyber phishing upi fraud",
  "sexual harassment workplace posh",
  "sc st atrocities caste abuse",
  "elderly parent maintenance eviction"
];

for (const q of queries) {
  const matches = searchIndianLaws(q);
  console.log(`  * Query: "${q}" -> ${matches.length} matches`);
  if (matches[0]) {
    console.log(`    - Top Match: ${matches[0].statute.title}`);
    console.log(`    - Match Type: ${matches[0].matchType} (Score: ${matches[0].score})`);
    console.log(`    - Reason: ${matches[0].matchedReason}`);
  }
}

console.log("\n4. STATUTORY DETAIL VIEW COMPLETENESS CHECK:");
let missingSections = 0;
for (const law of INDIAN_LAWS_DATABASE) {
  if (!law.whatIsTheLaw || !law.whyItApplies || !law.whereAndHowToApply || !law.realWorldExample) {
    missingSections++;
    console.log(`    [INCOMPLETE] Statute ID: ${law.id} is missing core detail sections`);
  }
}
if (missingSections === 0) {
  console.log("  * All statutes have 100% complete 'What', 'Why', 'Where/How', and 'Real-world Example' breakdowns.");
}

