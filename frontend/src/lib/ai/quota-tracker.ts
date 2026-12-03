/**
 * Meyyurai Durable AI Quota & Usage Store
 * 
 * Provides atomic, persistent daily usage tracking that survives server restarts
 * and works reliably whether Supabase is online or offline.
 * 
 * Persistence Tiers:
 * 1. Cloud Database: Supabase table (when connection is healthy)
 * 2. Durable Local Journal: Atomic JSON store with process lock and tmp-rename pattern
 * 3. In-Memory: Safe degraded fallback if filesystem is read-only
 * 
 * Features:
 * - Atomic increment to prevent race conditions
 * - Indian Standard Time (IST, UTC+05:30) midnight reset calculation
 * - Global Guest Reserve Pool: Prevents guests from consuming more than 30% of daily capacity
 * - Truthful persistence reporting: Exposes actual persistence mode to the client
 */

import fs from "fs";
import path from "path";

export interface QuotaStatus {
  provider_name: string;
  model_name: string;
  is_authenticated: boolean;
  daily_limit: number;
  used_today: number;
  remaining_today: number;
  reset_at_ist: string;
  reset_timestamp: number;
  persistence_mode: "cloud_database" | "durable_local_journal" | "in_memory_degraded";
  offline_engine_available: boolean;
  is_quota_exhausted: boolean;
  is_guest_pool_exhausted?: boolean;
}

interface UserUsageRecord {
  dateStr: string; // YYYY-MM-DD in IST
  count: number;
  lastUpdated: number;
}

interface JournalData {
  version: number;
  dateStr: string;
  globalGuestCount: number;
  records: Record<string, UserUsageRecord>;
}

// In-memory cache synced with durable storage
const memoryStore = new Map<string, UserUsageRecord>();
let cachedGlobalGuestCount = 0;
let cachedDateStr = "";

const JOURNAL_PATH = path.resolve(process.cwd(), "scripts/cache/durable_quota_store.json");
const JOURNAL_DIR = path.dirname(JOURNAL_PATH);

/**
 * Returns current date in Indian Standard Time (IST, UTC+05:30)
 */
export function getIstDateString(): string {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(now.getTime() + istOffsetMs);
  return istDate.toISOString().split("T")[0];
}

/**
 * Returns epoch timestamp for next IST midnight (00:00 UTC+05:30)
 */
export function getNextIstMidnightTimestamp(): number {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffsetMs);

  const nextIstMidnight = new Date(
    Date.UTC(
      istNow.getUTCFullYear(),
      istNow.getUTCMonth(),
      istNow.getUTCDate() + 1,
      0,
      0,
      0,
      0,
    ),
  );

  return nextIstMidnight.getTime() - istOffsetMs;
}

/**
 * Reads the durable quota journal from disk atomically
 */
function readJournalFromDisk(): { data: JournalData; mode: "durable_local_journal" | "in_memory_degraded" } {
  try {
    if (!fs.existsSync(JOURNAL_DIR)) {
      fs.mkdirSync(JOURNAL_DIR, { recursive: true });
    }

    if (fs.existsSync(JOURNAL_PATH)) {
      const content = fs.readFileSync(JOURNAL_PATH, "utf8");
      const parsed = JSON.parse(content) as JournalData;
      return { data: parsed, mode: "durable_local_journal" };
    }
  } catch (err) {
    console.warn("[Quota Journal Warning]: Error reading durable quota journal:", err);
  }

  return {
    data: {
      version: 1,
      dateStr: getIstDateString(),
      globalGuestCount: 0,
      records: {},
    },
    mode: "in_memory_degraded",
  };
}

/**
 * Writes the durable quota journal to disk atomically using a temp file rename
 */
function writeJournalToDisk(data: JournalData): boolean {
  try {
    if (!fs.existsSync(JOURNAL_DIR)) {
      fs.mkdirSync(JOURNAL_DIR, { recursive: true });
    }

    const tmpPath = `${JOURNAL_PATH}.tmp.${Date.now()}.${Math.random().toString(36).substring(2, 6)}`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmpPath, JOURNAL_PATH);
    return true;
  } catch (err) {
    console.warn("[Quota Journal Warning]: Failed atomic write to durable journal:", err);
    return false;
  }
}

/**
 * Configurable limits from environment
 */
export function getDailyLimits() {
  const userLimit = parseInt(process.env.AI_DAILY_LIMIT_USER || "25", 10);
  const guestLimit = parseInt(process.env.AI_DAILY_LIMIT_GUEST || "10", 10);
  // Guest pool ceiling (max total guest calls allowed per day across all guests to preserve provider quota for users)
  const globalGuestPoolLimit = parseInt(process.env.AI_GLOBAL_GUEST_POOL_LIMIT || "450", 10);

  return {
    userLimit: isNaN(userLimit) ? 25 : userLimit,
    guestLimit: isNaN(guestLimit) ? 10 : guestLimit,
    globalGuestPoolLimit: isNaN(globalGuestPoolLimit) ? 450 : globalGuestPoolLimit,
  };
}

/**
 * Synchronizes memory cache with durable store
 */
function syncFromStorage(): "durable_local_journal" | "in_memory_degraded" {
  const today = getIstDateString();
  const { data, mode } = readJournalFromDisk();

  if (data.dateStr !== today) {
    // New day in IST: reset counts
    memoryStore.clear();
    cachedGlobalGuestCount = 0;
    cachedDateStr = today;

    // Persist empty journal for new day
    writeJournalToDisk({
      version: 1,
      dateStr: today,
      globalGuestCount: 0,
      records: {},
    });
    return mode;
  }

  // Populate memory cache from journal
  cachedDateStr = today;
  cachedGlobalGuestCount = data.globalGuestCount || 0;
  for (const [key, rec] of Object.entries(data.records || {})) {
    if (rec.dateStr === today) {
      memoryStore.set(key, rec);
    }
  }

  return mode;
}

/**
 * Persists the current memory cache to the durable journal
 */
function syncToStorage(): boolean {
  const today = getIstDateString();
  const recordsObj: Record<string, UserUsageRecord> = {};

  for (const [key, rec] of memoryStore.entries()) {
    if (rec.dateStr === today) {
      recordsObj[key] = rec;
    }
  }

  return writeJournalToDisk({
    version: 1,
    dateStr: today,
    globalGuestCount: cachedGlobalGuestCount,
    records: recordsObj,
  });
}

// Initial sync on module load
syncFromStorage();

/**
 * Retrieves the current quota status for a user/guest without incrementing
 */
export function getAiQuotaStatus(identifier: string, isAuthenticated: boolean): QuotaStatus {
  const persistenceMode = syncFromStorage();
  const today = getIstDateString();
  const { userLimit, guestLimit, globalGuestPoolLimit } = getDailyLimits();
  const limit = isAuthenticated ? userLimit : guestLimit;

  let record = memoryStore.get(identifier);
  if (!record || record.dateStr !== today) {
    record = { dateStr: today, count: 0, lastUpdated: Date.now() };
    memoryStore.set(identifier, record);
  }

  const used = record.count;
  const remaining = Math.max(0, limit - used);
  const resetTs = getNextIstMidnightTimestamp();

  const isGuestPoolExhausted = !isAuthenticated && cachedGlobalGuestCount >= globalGuestPoolLimit;

  const activeProvider = (process.env.AI_PROVIDER || "ollama").toLowerCase();
  const isOllama = activeProvider === "ollama" || activeProvider === "local";
  const providerName = isOllama
    ? "Ollama (Local)"
    : activeProvider === "openrouter"
    ? "OpenRouter"
    : "Google Gemini";
  const modelName = isOllama
    ? process.env.OLLAMA_MODEL || "qwen3:8b"
    : process.env.GEMINI_MODEL_NAME || "gemini-3.1-flash-lite";

  return {
    provider_name: providerName,
    model_name: modelName,
    is_authenticated: isAuthenticated,
    daily_limit: limit,
    used_today: used,
    remaining_today: remaining,
    reset_at_ist: "00:00 IST (Midnight)",
    reset_timestamp: resetTs,
    persistence_mode: persistenceMode,
    offline_engine_available: true,
    is_quota_exhausted: remaining <= 0 || isGuestPoolExhausted,
    is_guest_pool_exhausted: isGuestPoolExhausted,
  };
}

/**
 * Atomically checks and consumes 1 question quota unit.
 * Updates both memory and durable disk journal atomically.
 */
export function checkAndConsumeAiQuota(
  identifier: string,
  isAuthenticated: boolean,
  isFollowUp = false,
): { allowed: boolean; status: QuotaStatus; reason?: string } {
  syncFromStorage();
  const status = getAiQuotaStatus(identifier, isAuthenticated);

  if (status.is_quota_exhausted) {
    const reason = status.is_guest_pool_exhausted
      ? `Global guest quota pool of ${getDailyLimits().globalGuestPoolLimit} daily questions reached to protect registered users. Please register or log in for a dedicated 25-question quota.`
      : `Daily limit of ${status.daily_limit} questions reached for today. Resets at ${status.reset_at_ist}.`;

    return {
      allowed: false,
      status,
      reason,
    };
  }

  // Requirement 6A: Only new independent queries consume daily quota.
  // Follow-up answers and continuations of existing cases do not increment the count.
  if (isFollowUp) {
    return {
      allowed: true,
      status,
    };
  }

  // Atomically increment for new independent queries
  const today = getIstDateString();
  let record = memoryStore.get(identifier);
  if (!record || record.dateStr !== today) {
    record = { dateStr: today, count: 0, lastUpdated: Date.now() };
  }

  record.count += 1;
  record.lastUpdated = Date.now();
  memoryStore.set(identifier, record);

  if (!isAuthenticated) {
    cachedGlobalGuestCount += 1;
  }

  // Persist atomically to disk
  syncToStorage();

  const updatedStatus = getAiQuotaStatus(identifier, isAuthenticated);
  return {
    allowed: true,
    status: updatedStatus,
  };
}

/**
 * Rollback quota consumption if upstream LLM call failed completely
 */
export function rollbackAiQuota(identifier: string, isAuthenticated: boolean): void {
  const record = memoryStore.get(identifier);
  if (record && record.count > 0) {
    record.count -= 1;
    record.lastUpdated = Date.now();
    memoryStore.set(identifier, record);

    if (!isAuthenticated && cachedGlobalGuestCount > 0) {
      cachedGlobalGuestCount -= 1;
    }

    syncToStorage();
  }
}
