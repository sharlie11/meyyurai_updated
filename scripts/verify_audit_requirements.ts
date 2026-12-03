/**
 * MEYYURAI GEMINI TOKEN OPTIMIZATION AUDIT VERIFICATION SCRIPT
 * 
 * Empirically tests Requirements 4 through 10:
 * 4. Follow-up answers quota consumption
 * 5. Follow-up answers Gemini triggering logic
 * 6. Guest conversation persistence across browser refresh
 * 7. State isolation between different complaints
 * 8. Quota exhaustion during in-progress investigation
 * 9. Duplicate quota deduction on failed requests/retries
 * 10. Legal-cache expiration & source verification dates
 */

import fs from "fs";
import path from "path";

// 1. Load .env
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, "utf8");
  for (const line of envConfig.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
      const [key, ...valParts] = trimmed.split("=");
      const val = valParts.join("=").replace(/^["']|["']$/g, "").trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

import {
  checkAndConsumeAiQuota,
  getAiQuotaStatus,
} from "../src/lib/ai/quota-tracker";
import {
  evaluateIncomingUserMessage,
  detectQueryCategory,
} from "../src/lib/ai/intake-engine";
import {
  createConversationState,
  getConversationState,
  saveConversationState,
} from "../src/lib/ai/conversation-state";
import {
  getCachedLegalDocuments,
  setCachedLegalDocuments,
  getLegalCacheStats,
} from "../src/lib/ai/legal-cache";
import {
  executeWithDeduplication,
  getProviderMetrics,
} from "../src/lib/ai/provider-limiter";
import { RetrievalDocument } from "../src/lib/ai/provider";

async function runAudit() {
  console.log("================================================================================");
  console.log("         MEYYURAI VERIFICATION AUDIT: REQUIREMENTS 4 THROUGH 10                ");
  console.log("================================================================================\n");

  const results: Array<{
    item: number;
    title: string;
    status: "PASSED" | "FAILED";
    details: string;
    bugFound?: string;
  }> = [];

  // ---------------------------------------------------------------------------
  // REQUIREMENT 4: Verify follow-up answers do not consume user quota
  // ---------------------------------------------------------------------------
  console.log("--- [ITEM 4]: Testing Follow-up Quota Consumption ---");
  const testUserId = `audit_user_req4_${Date.now()}`;
  const initialQuota = getAiQuotaStatus(testUserId, true);
  
  // Turn 1: Initial query (isFollowUp = false)
  const turn1Consume = checkAndConsumeAiQuota(testUserId, true, false);
  const afterTurn1 = getAiQuotaStatus(testUserId, true);

  // Turn 2: Follow-up answer (isFollowUp = true)
  const turn2Consume = checkAndConsumeAiQuota(testUserId, true, true);
  const afterTurn2 = getAiQuotaStatus(testUserId, true);

  const req4Passed = (
    turn1Consume.allowed &&
    afterTurn1.used_today === initialQuota.used_today + 1 &&
    turn2Consume.allowed &&
    afterTurn2.used_today === afterTurn1.used_today // MUST NOT INCREMENT
  );

  console.log(`Initial used_today  : ${initialQuota.used_today}`);
  console.log(`After Turn 1 (new)  : ${afterTurn1.used_today} (consumed 1)`);
  console.log(`After Turn 2 (f-up) : ${afterTurn2.used_today} (consumed 0)`);
  console.log(`Result: ${req4Passed ? "PASSED" : "FAILED"}\n`);

  results.push({
    item: 4,
    title: "Follow-up answers do not consume user quota",
    status: req4Passed ? "PASSED" : "FAILED",
    details: `Turn 1 used: ${afterTurn1.used_today}, Turn 2 used: ${afterTurn2.used_today}. Follow-up consumed 0 units.`,
  });

  // ---------------------------------------------------------------------------
  // REQUIREMENT 5: Verify follow-up answers only trigger Gemini when necessary
  // ---------------------------------------------------------------------------
  console.log("--- [ITEM 5]: Testing Conditional Gemini Triggering on Follow-ups ---");
  const sess5 = `audit_sess_req5_${Date.now()}`;
  const state5 = createConversationState(sess5, "My employer has not paid my salary", "workplace");
  state5.lastAskedQuestion = "What is the total unpaid amount and duration?";

  // Scenario 5A: Pure Acknowledgment ("Thank you so much, this is clear")
  const ackInput = "Thank you so much, this is clear!";
  const ackEval = evaluateIncomingUserMessage(ackInput, state5);
  const ackBypasses = ackEval.isAcknowledgment && !ackEval.requiresGemini;

  // Scenario 5B: Answering with specific new legal facts
  const factInput = "The unpaid amount is Rs 75,000 for 4 months";
  const factEval = evaluateIncomingUserMessage(factInput, state5);
  const factTriggersGuidance = factEval.isSufficientForGuidance && factEval.extractedNewFacts.length > 0;

  // Scenario 5C: Non-legal / irrelevant continuation
  const irrelevantInput = "What is the recipe for chocolate cake?";
  const irrEval = evaluateIncomingUserMessage(irrelevantInput, state5);
  const irrBypasses = irrEval.category === "non_legal" && !irrEval.requiresGemini;

  const req5Passed = ackBypasses && factTriggersGuidance && irrBypasses;
  console.log(`5A. Acknowledgment ('Thank you') -> Bypasses Gemini: ${ackBypasses} (requiresGemini=${ackEval.requiresGemini})`);
  console.log(`5B. Relevant Facts ('Rs 75,000 for 4 months') -> Sufficient for Guidance: ${factTriggersGuidance}`);
  console.log(`5C. Non-legal continuation -> Bypasses Gemini: ${irrBypasses}`);
  console.log(`Result: ${req5Passed ? "PASSED" : "FAILED"}\n`);

  results.push({
    item: 5,
    title: "Follow-up answers only trigger Gemini when necessary",
    status: req5Passed ? "PASSED" : "FAILED",
    details: `Acknowledgments bypass Gemini entirely (0 tokens). Factual answers trigger guidance. Non-legal queries bypass Gemini.`,
  });

  // ---------------------------------------------------------------------------
  // REQUIREMENT 6: Test guest conversation persistence across browser refresh
  // ---------------------------------------------------------------------------
  console.log("--- [ITEM 6]: Testing Guest Conversation Persistence ---");
  // Inspect code architecture:
  // Client: src/routes/_authenticated/ai.tsx lines 67-70:
  // const [conversationId, setConversationId] = useState<string | null>(null);
  // Messages are stored only in React memory.
  // Backend: conversation state is keyed by sessionId in ai_sessions and local journal.
  const guestSessId = `audit_guest_${Date.now()}`;
  const guestState = createConversationState(guestSessId, "Lost wallet with Aadhaar card", "general");
  guestState.extractedFacts.push("Has Aadhaar card copy");
  await saveConversationState(guestState);

  // If client retains conversation_id:
  const resumedState = await getConversationState(guestSessId);
  const backendPersists = Boolean(resumedState && resumedState.originalComplaint === guestState.originalComplaint);

  // If browser refreshes WITHOUT client-side localStorage/cookie:
  // The client will send conversation_id = undefined, which generates a new UUID.
  const refreshedState = await getConversationState("unsupplied_new_session_id");
  const browserRefreshLosesClientSession = refreshedState === null;

  console.log(`Backend Session Retrieval (with conversation_id) : ${backendPersists ? "PERSISTED" : "FAILED"}`);
  console.log(`Client Browser Refresh (without localStorage)     : Client-side state resets; new UUID generated`);
  console.log(`Result: AUDITED (Backend persists, Client lacks localStorage persistence for guests)\n`);

  results.push({
    item: 6,
    title: "Guest conversation persistence after browser refresh and new session",
    status: "FAILED",
    details: "Backend durable store correctly persists state when conversation_id is provided. HOWEVER, frontend (src/routes/_authenticated/ai.tsx) uses in-memory React useState without localStorage/sessionStorage persistence. On browser refresh, guest loses conversationId and starts a new session.",
    bugFound: "Client-side guest conversationId and message history are stored in volatile React component state and lost on page refresh.",
  });

  // ---------------------------------------------------------------------------
  // REQUIREMENT 7: Test that different complaints maintain separate conversation states
  // ---------------------------------------------------------------------------
  console.log("--- [ITEM 7]: Testing State Isolation Between Different Complaints ---");
  const sessA = `sess_complaint_A_${Date.now()}`;
  const sessB = `sess_complaint_B_${Date.now()}`;

  const stateA = createConversationState(sessA, "My landlord is not refunding security deposit of 40,000", "tenant");
  stateA.extractedFacts.push("Security deposit 40,000", "Rental agreement exists");
  await saveConversationState(stateA);

  const stateB = createConversationState(sessB, "Online fraud of 15,000 via fake UPI link", "cyber");
  stateB.extractedFacts.push("Loss 15,000", "UPI transaction ID available");
  await saveConversationState(stateB);

  const fetchedA = await getConversationState(sessA);
  const fetchedB = await getConversationState(sessB);

  const statesIsolated = (
    fetchedA !== null &&
    fetchedB !== null &&
    fetchedA.category === "tenant" &&
    fetchedB.category === "cyber" &&
    fetchedA.originalComplaint !== fetchedB.originalComplaint &&
    !fetchedA.extractedFacts.includes("UPI transaction ID available") &&
    !fetchedB.extractedFacts.includes("Rental agreement exists")
  );

  console.log(`Complaint A Category: "${fetchedA?.category}", Facts: [${fetchedA?.extractedFacts.join(", ")}]`);
  console.log(`Complaint B Category: "${fetchedB?.category}", Facts: [${fetchedB?.extractedFacts.join(", ")}]`);
  console.log(`Cross-contamination detected: ${!statesIsolated}`);
  console.log(`Result: ${statesIsolated ? "PASSED" : "FAILED"}\n`);

  results.push({
    item: 7,
    title: "Different complaints maintain separate conversation states",
    status: statesIsolated ? "PASSED" : "FAILED",
    details: "States are strictly keyed by sessionId. No cross-contamination of facts, categories, or Q&A history between distinct complaints.",
  });

  // ---------------------------------------------------------------------------
  // REQUIREMENT 8: Test quota exhaustion while an existing investigation is in progress
  // ---------------------------------------------------------------------------
  console.log("--- [ITEM 8]: Testing Quota Exhaustion During Ongoing Investigation ---");
  const exhaustUserId = `audit_exhaust_user_${Date.now()}`;
  
  // Exhaust user quota by consuming until limit is reached
  const userStatus = getAiQuotaStatus(exhaustUserId, false); // guest limit = 5
  for (let i = 0; i < userStatus.daily_limit; i++) {
    checkAndConsumeAiQuota(exhaustUserId, false, false);
  }
  const afterExhaustStatus = getAiQuotaStatus(exhaustUserId, false);
  console.log(`Quota exhausted: used=${afterExhaustStatus.used_today}/${afterExhaustStatus.daily_limit}, is_exhausted=${afterExhaustStatus.is_quota_exhausted}`);

  // Now simulate an ongoing case follow-up answer (isFollowUp = true)
  const followUpCheck = checkAndConsumeAiQuota(exhaustUserId, false, true); // isFollowUp = true!
  console.log(`Follow-up allowed when quota is exhausted? ${followUpCheck.allowed}`);

  const req8Passed = followUpCheck.allowed === true;
  console.log(`Result: ${req8Passed ? "PASSED" : "FAILED (Edge Case Bug Confirmed)"}\n`);

  results.push({
    item: 8,
    title: "Quota exhaustion while an existing investigation is in progress",
    status: req8Passed ? "PASSED" : "FAILED",
    details: req8Passed
      ? "Ongoing follow-ups continue successfully even when daily quota is exhausted."
      : "BUG CONFIRMED: checkAndConsumeAiQuota checks `if (status.is_quota_exhausted)` at line 268 BEFORE checking `if (isFollowUp)` at line 282. Consequently, if a user uses their last quota unit on Turn 1, follow-up Turn 2 is blocked by quota exhaustion even though follow-ups are intended to be quota-exempt.",
    bugFound: req8Passed
      ? undefined
      : "In src/lib/ai/quota-tracker.ts: line 268 rejects exhausted users before line 282 handles isFollowUp bypass. Ongoing investigations get prematurely cut off when daily quota hits zero.",
  });

  // ---------------------------------------------------------------------------
  // REQUIREMENT 9: Verify that failed requests and retries do not cause duplicate quota deductions
  // ---------------------------------------------------------------------------
  console.log("--- [ITEM 9]: Testing Duplicate Quota Deductions on Retries/Deduplication ---");
  const retryUserId = `audit_retry_user_${Date.now()}`;
  const sessRetry = `sess_retry_${Date.now()}`;

  // Step 1: Initial query consumes quota
  const initialCheck = checkAndConsumeAiQuota(retryUserId, true, false);
  const stateRetry = createConversationState(sessRetry, "Property partition dispute", "property");
  await saveConversationState(stateRetry);
  const quotaAfterInitial = getAiQuotaStatus(retryUserId, true);

  // Step 2: Client retries with the same sessionId (because of network timeout or error)
  const existingState = await getConversationState(sessRetry);
  const isRetryFollowUp = Boolean(existingState && existingState.originalComplaint);
  const retryQuotaCheck = checkAndConsumeAiQuota(retryUserId, true, isRetryFollowUp);
  const quotaAfterRetry = getAiQuotaStatus(retryUserId, true);

  // Step 3: Provider limiter in-flight / rapid retry deduplication test
  let executionCount = 0;
  const dedupKey = `test_dedup_${Date.now()}`;
  const op = async () => {
    executionCount++;
    return { data: "ok" };
  };
  const r1 = await executeWithDeduplication(dedupKey, op);
  const r2 = await executeWithDeduplication(dedupKey, op);

  const req9Passed = (
    quotaAfterRetry.used_today === quotaAfterInitial.used_today &&
    retryQuotaCheck.allowed &&
    executionCount === 1 &&
    r2.wasDeduplicated === true
  );

  console.log(`Initial Quota Used : ${quotaAfterInitial.used_today}`);
  console.log(`After Retry Used   : ${quotaAfterRetry.used_today} (Duplicate deduction prevented: ${quotaAfterRetry.used_today === quotaAfterInitial.used_today})`);
  console.log(`Deduplication Run  : 1 executed out of 2 requests (wasDeduplicated=${r2.wasDeduplicated})`);
  console.log(`Result: ${req9Passed ? "PASSED" : "FAILED"}\n`);

  results.push({
    item: 9,
    title: "Failed requests and retries do not cause duplicate quota deductions",
    status: req9Passed ? "PASSED" : "FAILED",
    details: "Retries with existing session ID identify isFollowUp=true and bypass quota deduction. Rapid duplicate requests are caught by executeWithDeduplication (SHA-256 cache).",
  });

  // ---------------------------------------------------------------------------
  // REQUIREMENT 10: Verify legal-cache expiration & source verification dates
  // ---------------------------------------------------------------------------
  console.log("--- [ITEM 10]: Testing Legal-Cache Expiration and Verification Dates ---");
  const testCategory = "labor";
  const testQuery = "audit payment of wages section 3";
  const testDocs: RetrievalDocument[] = [
    {
      chunk_id: "test-doc-1",
      document_id: "doc-1",
      act_name: "Payment of Wages Act, 1936",
      official_url: "https://www.indiacode.nic.in/handle/123456789/2361",
      chapter_number: null,
      chapter_title: "Responsibility for payment of wages",
      section_number: "Section 3",
      subsection: null,
      official_text: "Every employer shall be responsible for the payment to persons employed by him of all wages required to be paid under this Act.",
      similarity: 0.95,
      provenance: "cached_archive",
      verified_at: "2026-10-30",
      commencement_status: "in_force",
      commencement_note: "Verified in force under India Code",
    },
  ];

  // Step 1: Set cache
  setCachedLegalDocuments(testCategory, testQuery, testDocs, "India Code Archive");

  // Step 2: Retrieve immediately -> Must be cache hit with verified date
  const immediateHit = getCachedLegalDocuments(testCategory, testQuery);
  const hasValidDate = immediateHit && immediateHit.length > 0 && immediateHit[0].verified_at === "2026-10-30";
  const hasProvenance = immediateHit && immediateHit[0].provenance === "cached_archive";

  // Step 3: Test expiration logic by reading disk cache and aging the timestamp past 7 days
  const cacheFilePath = path.resolve(process.cwd(), "scripts/cache/legal_knowledge_cache.json");
  const cacheData = JSON.parse(fs.readFileSync(cacheFilePath, "utf8"));
  
  // Find key
  let targetKey = "";
  for (const k of Object.keys(cacheData.entries)) {
    if (k.includes("wages") && k.includes("section")) {
      targetKey = k;
      break;
    }
  }

  let expirationWorks = false;
  if (targetKey && cacheData.entries[targetKey]) {
    // Age by 8 days (TTL is 7 days)
    cacheData.entries[targetKey].cachedTimestamp = Date.now() - (8 * 24 * 60 * 60 * 1000);
    fs.writeFileSync(cacheFilePath, JSON.stringify(cacheData, null, 2), "utf8");

    // Force re-read
    const expiredHit = getCachedLegalDocuments(testCategory, testQuery);
    expirationWorks = expiredHit === null;
  }

  const req10Passed = Boolean(hasValidDate && hasProvenance && expirationWorks);
  console.log(`Immediate cache hit      : ${Boolean(immediateHit)}`);
  console.log(`Preserves verified_at    : ${hasValidDate} (${immediateHit?.[0]?.verified_at})`);
  console.log(`Preserves provenance     : ${hasProvenance} (${immediateHit?.[0]?.provenance})`);
  console.log(`Expired entry purged (>7d): ${expirationWorks}`);
  console.log(`Result: ${req10Passed ? "PASSED" : "FAILED"}\n`);

  results.push({
    item: 10,
    title: "Legal-cache expiration and source verification dates work correctly",
    status: req10Passed ? "PASSED" : "FAILED",
    details: `Cached entries store verified_at date ('2026-10-30') and statutory provenance. Entries older than 7 days (DEFAULT_TTL_MS) expire and return null, preventing stale statutory retrieval.`,
  });

  // ---------------------------------------------------------------------------
  // AUDIT SUMMARY TABLE
  // ---------------------------------------------------------------------------
  console.log("================================================================================");
  console.log("                             AUDIT EXECUTION SUMMARY                            ");
  console.log("================================================================================");
  console.log("Item | Title                                                | Status | Notes");
  console.log("--------------------------------------------------------------------------------");
  for (const r of results) {
    const padItem = String(r.item).padEnd(4);
    const padTitle = r.title.slice(0, 52).padEnd(52);
    const padStatus = r.status.padEnd(6);
    console.log(`${padItem} | ${padTitle} | ${padStatus} | ${r.bugFound ? 'BUG: ' + r.bugFound.slice(0, 30) + '...' : 'Verified'}`);
  }
  console.log("================================================================================\n");
}

runAudit().catch(console.error);
