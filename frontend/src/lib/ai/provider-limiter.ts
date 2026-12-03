/**
 * Meyyurai Provider-Aware Outgoing Rate Limiter, Gemini Budget Ledger & Deduplication Gate
 * 
 * Protects against tripping Google AI Studio's 15 RPM free-tier limit
 * by gating outgoing calls with a token-bucket queue and bounded exponential backoff.
 * 
 * Features:
 * - Requirement 6B: Independent Gemini API budget tracking
 *   (API requests, input tokens, output tokens, model usage, and estimated cost).
 * - Configurable backend limits: GEMINI_MAX_DAILY_CALLS, GEMINI_MAX_DAILY_TOKENS, GEMINI_DAILY_BUDGET_USD.
 * - Requirement 7: Request deduplication / idempotency to prevent duplicate calls on retries.
 * - Outgoing rate limit queue: Default 12 RPM (leaving a 20% safety margin under Google's 15 RPM).
 * - Bounded retries: 2 retries with exponential backoff and jitter for transient HTTP 429 and 503 errors.
 * - Durable persistence to scripts/cache/gemini_budget_ledger.json.
 */

import fs from "fs";
import path from "path";
import crypto from "crypto";

export interface ProviderMetrics {
  totalCallsToday: number;
  totalTokensIn: number;
  totalTokensOut: number;
  successfulCalls: number;
  failedCalls: number;
  retryAttempts: number;
  rateLimitHits: number;
  averageLatencyMs: number;
  estimatedCostUsd: number;
  deduplicatedBypasses: number;
}

export interface GeminiRequestAudit {
  id: string;
  timestamp: number;
  callType: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costUsd: number;
  latencyMs: number;
  cacheHit?: boolean;
}

export interface GeminiBudgetConfig {
  maxDailyCalls: number;
  maxDailyTokens: number;
  dailyBudgetUsd: number;
  maxRpm: number;
}

interface BudgetLedgerJournal {
  version: number;
  dateStr: string;
  metrics: ProviderMetrics;
  recentAudits: GeminiRequestAudit[];
}

const LEDGER_PATH = path.resolve(process.cwd(), "scripts/cache/gemini_budget_ledger.json");
const LEDGER_DIR = path.dirname(LEDGER_PATH);

const metrics: ProviderMetrics = {
  totalCallsToday: 0,
  totalTokensIn: 0,
  totalTokensOut: 0,
  successfulCalls: 0,
  failedCalls: 0,
  retryAttempts: 0,
  rateLimitHits: 0,
  averageLatencyMs: 0,
  estimatedCostUsd: 0,
  deduplicatedBypasses: 0,
};

const recentAudits: GeminiRequestAudit[] = [];
let isLedgerLoaded = false;

function ensureDirExists() {
  if (!fs.existsSync(LEDGER_DIR)) {
    fs.mkdirSync(LEDGER_DIR, { recursive: true });
  }
}

function getTodayString(): string {
  return new Date().toISOString().split("T")[0];
}

function loadLedgerFromDisk(): void {
  try {
    ensureDirExists();
    if (fs.existsSync(LEDGER_PATH)) {
      const raw = fs.readFileSync(LEDGER_PATH, "utf8");
      const parsed: BudgetLedgerJournal = JSON.parse(raw);
      if (parsed?.dateStr === getTodayString()) {
        Object.assign(metrics, parsed.metrics);
        if (Array.isArray(parsed.recentAudits)) {
          recentAudits.push(...parsed.recentAudits);
        }
      }
    }
  } catch (err) {
    console.warn("[ProviderLimiter]: Error loading budget ledger:", err);
  }
  isLedgerLoaded = true;
}

function persistLedgerToDisk(): boolean {
  try {
    ensureDirExists();
    const data: BudgetLedgerJournal = {
      version: 1,
      dateStr: getTodayString(),
      metrics: { ...metrics },
      recentAudits: recentAudits.slice(-50), // keep last 50 audits
    };
    const tmpPath = `${LEDGER_PATH}.tmp.${Date.now()}.${Math.random().toString(36).substring(2, 6)}`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmpPath, LEDGER_PATH);
    return true;
  } catch (err) {
    console.warn("[ProviderLimiter]: Error persisting budget ledger to disk:", err);
    return false;
  }
}

// Configurable Limits
export function getGeminiBudgetConfig(): GeminiBudgetConfig {
  const maxDailyCalls = parseInt(process.env.GEMINI_MAX_DAILY_CALLS || "1500", 10);
  const maxDailyTokens = parseInt(process.env.GEMINI_MAX_DAILY_TOKENS || "1000000", 10);
  const dailyBudgetUsd = parseFloat(process.env.GEMINI_DAILY_BUDGET_USD || "5.00");
  const maxRpm = parseInt(process.env.PROVIDER_MAX_RPM || "12", 10);

  return {
    maxDailyCalls: isNaN(maxDailyCalls) ? 1500 : maxDailyCalls,
    maxDailyTokens: isNaN(maxDailyTokens) ? 1000000 : maxDailyTokens,
    dailyBudgetUsd: isNaN(dailyBudgetUsd) ? 5.0 : dailyBudgetUsd,
    maxRpm: isNaN(maxRpm) ? 12 : maxRpm,
  };
}

/**
 * Checks if Gemini API budget is currently healthy or exhausted
 */
export function checkGeminiBudget(): { allowed: boolean; reason?: string } {
  if (!isLedgerLoaded) loadLedgerFromDisk();
  const config = getGeminiBudgetConfig();

  if (metrics.totalCallsToday >= config.maxDailyCalls) {
    return {
      allowed: false,
      reason: `Gemini API daily budget limit reached (${metrics.totalCallsToday}/${config.maxDailyCalls} requests today). Switching to verified statutory offline engine.`,
    };
  }

  const totalTokens = metrics.totalTokensIn + metrics.totalTokensOut;
  if (totalTokens >= config.maxDailyTokens) {
    return {
      allowed: false,
      reason: `Gemini API daily token budget limit reached (${totalTokens}/${config.maxDailyTokens} tokens today). Switching to verified statutory offline engine.`,
    };
  }

  if (metrics.estimatedCostUsd >= config.dailyBudgetUsd) {
    return {
      allowed: false,
      reason: `Gemini API daily cost budget limit reached ($${metrics.estimatedCostUsd.toFixed(2)}/$${config.dailyBudgetUsd.toFixed(2)} USD today). Switching to verified statutory offline engine.`,
    };
  }

  return { allowed: true };
}

// ============================================================================
// DEDUPLICATION & IDEMPOTENCY CACHE (Requirement 7)
// ============================================================================
interface DeduplicationCacheEntry {
  response: any;
  timestamp: number;
}
const recentDeduplicationCache = new Map<string, DeduplicationCacheEntry>();
const inFlightRequests = new Map<string, Promise<any>>();
const DEDUP_TTL_MS = 60 * 1000; // 60 seconds

/**
 * Prevents duplicate Gemini API calls on quick retries or double-clicks.
 * If an identical request is in-flight or completed within the last 60 seconds,
 * returns the existing response.
 */
export async function executeWithDeduplication<T>(
  key: string,
  executeFn: () => Promise<T>,
): Promise<{ result: T; wasDeduplicated: boolean }> {
  const hashKey = crypto.createHash("md5").update(key).digest("hex");
  const now = Date.now();

  // 1. Check completed recent cache
  const cached = recentDeduplicationCache.get(hashKey);
  if (cached && now - cached.timestamp < DEDUP_TTL_MS) {
    metrics.deduplicatedBypasses += 1;
    persistLedgerToDisk();
    return { result: cached.response as T, wasDeduplicated: true };
  }

  // 2. Check in-flight promise
  const existingInFlight = inFlightRequests.get(hashKey);
  if (existingInFlight) {
    metrics.deduplicatedBypasses += 1;
    const res = await existingInFlight;
    return { result: res as T, wasDeduplicated: true };
  }

  // 3. Execute and store in in-flight map
  const promise = (async () => {
    try {
      const res = await executeFn();
      recentDeduplicationCache.set(hashKey, { response: res, timestamp: Date.now() });
      persistLedgerToDisk();
      return res;
    } finally {
      inFlightRequests.delete(hashKey);
    }
  })();

  inFlightRequests.set(hashKey, promise);
  const result = await promise;
  return { result, wasDeduplicated: false };
}

// ============================================================================
// RATE LIMITER & QUEUE
// ============================================================================
interface QueuedRequest {
  execute: () => Promise<Response>;
  resolve: (res: Response) => void;
  reject: (err: any) => void;
}

const requestQueue: QueuedRequest[] = [];
let isProcessingQueue = false;

const MAX_RPM = getGeminiBudgetConfig().maxRpm;
const MIN_INTERVAL_MS = Math.ceil(60000 / MAX_RPM); // ~5000ms between calls
let lastCallTimestamp = 0;

/**
 * Returns current provider metrics
 */
export function getProviderMetrics(): ProviderMetrics & { budgetConfig: GeminiBudgetConfig } {
  if (!isLedgerLoaded) loadLedgerFromDisk();
  return {
    ...metrics,
    budgetConfig: getGeminiBudgetConfig(),
  };
}

/**
 * Executes an HTTP call through the rate limiter queue
 */
export async function scheduleProviderCall(
  callFn: () => Promise<Response>,
): Promise<Response> {
  if (!isLedgerLoaded) loadLedgerFromDisk();
  return new Promise<Response>((resolve, reject) => {
    requestQueue.push({
      execute: callFn,
      resolve,
      reject,
    });
    processQueue();
  });
}

async function processQueue() {
  if (isProcessingQueue || requestQueue.length === 0) return;
  isProcessingQueue = true;

  while (requestQueue.length > 0) {
    const now = Date.now();
    const timeSinceLast = now - lastCallTimestamp;

    if (timeSinceLast < MIN_INTERVAL_MS && metrics.totalCallsToday > 0) {
      const waitTime = MIN_INTERVAL_MS - timeSinceLast;
      await new Promise((r) => setTimeout(r, waitTime));
    }

    const item = requestQueue.shift();
    if (!item) break;

    lastCallTimestamp = Date.now();

    try {
      const response = await executeWithRetries(item.execute);
      item.resolve(response);
    } catch (err) {
      item.reject(err);
    }
  }

  isProcessingQueue = false;
}

/**
 * Executes a call with bounded exponential backoff for 429 and 503 errors
 */
async function executeWithRetries(
  callFn: () => Promise<Response>,
  maxRetries = 2,
): Promise<Response> {
  let attempt = 0;
  const startTime = Date.now();

  while (attempt <= maxRetries) {
    try {
      metrics.totalCallsToday += 1;
      const response = await callFn();

      if (response.status === 429 || response.status === 503) {
        metrics.rateLimitHits += 1;
        if (attempt < maxRetries) {
          attempt += 1;
          metrics.retryAttempts += 1;
          const baseDelay = attempt === 1 ? 1000 : 2500;
          const jitter = Math.floor(Math.random() * 500);
          const delay = baseDelay + jitter;
          console.warn(`[Provider Rate Limiter]: Upstream HTTP ${response.status}. Retrying attempt ${attempt}/${maxRetries} after ${delay}ms...`);
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }
      }

      const latency = Date.now() - startTime;
      if (response.ok) {
        metrics.successfulCalls += 1;
      } else {
        metrics.failedCalls += 1;
      }

      metrics.averageLatencyMs = Math.round(
        (metrics.averageLatencyMs * (metrics.totalCallsToday - 1) + latency) / metrics.totalCallsToday,
      );

      persistLedgerToDisk();
      return response;
    } catch (err) {
      if (attempt < maxRetries) {
        attempt += 1;
        metrics.retryAttempts += 1;
        const delay = 1200 + Math.floor(Math.random() * 500);
        console.warn(`[Provider Limiter]: Network error on attempt ${attempt}. Retrying in ${delay}ms...`);
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      metrics.failedCalls += 1;
      persistLedgerToDisk();
      throw err;
    }
  }

  throw new Error("Provider call exceeded maximum retries.");
}

/**
 * Tracks token usage and estimates cost (Gemini Flash: $0.075 / 1M input, $0.30 / 1M output)
 */
export function recordTokenUsage(
  inputTokens: number,
  outputTokens: number,
  meta?: { callType?: string; model?: string; latencyMs?: number; cacheHit?: boolean },
): void {
  if (!isLedgerLoaded) loadLedgerFromDisk();

  metrics.totalTokensIn += inputTokens;
  metrics.totalTokensOut += outputTokens;

  const inputCost = (inputTokens / 1_000_000) * 0.075;
  const outputCost = (outputTokens / 1_000_000) * 0.30;
  const cost = inputCost + outputCost;
  metrics.estimatedCostUsd += cost;

  recentAudits.push({
    id: `req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: Date.now(),
    callType: meta?.callType || "rag_generation",
    model: meta?.model || "gemini-3.1-flash-lite",
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    costUsd: cost,
    latencyMs: meta?.latencyMs || 0,
    cacheHit: meta?.cacheHit || false,
  });

  persistLedgerToDisk();
}
