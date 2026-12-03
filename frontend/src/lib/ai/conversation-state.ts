/**
 * Meyyurai Conversation State Storage
 * 
 * Manages long-lived legal intake state for each case session.
 * Stores:
 * - Original complaint and extracted facts
 * - Previously answered questions (Q&A history)
 * - Missing essential facts
 * - Current investigation stage
 * - Cached legal provisions and generated guidance
 * 
 * Works synchronously and durably with atomic disk journal
 * and syncs with Supabase ai_sessions (internal_case_summary) when online.
 */

import fs from "fs";
import path from "path";
import { RelevantLawCitation } from "./provider";

export type IntakeStage =
  | "new_complaint"
  | "intake_clarifying"
  | "facts_sufficient"
  | "guidance_generated"
  | "followup_inquiry"
  | "completed";

export interface AnsweredQuestion {
  question: string;
  answer: string;
  extractedFacts: string[];
  timestamp: number;
}

export interface CaseConversationState {
  sessionId: string;
  originalComplaint: string;
  originalComplaintSummary: string;
  category: string;
  currentStage: IntakeStage;
  extractedFacts: string[];
  answeredQuestions: AnsweredQuestion[];
  missingEssentialFacts: string[];
  lastAskedQuestion?: string;
  cachedLaws?: RelevantLawCitation[];
  lastGeneratedGuidance?: any;
  retrievedDocsSummary?: Array<{
    act_name: string;
    section: string;
    title: string;
    excerpt: string;
  }>;
  turnCount: number;
  createdAt: number;
  updatedAt: number;
}

interface StateJournalData {
  version: number;
  sessions: Record<string, CaseConversationState>;
}

const STATE_JOURNAL_PATH = path.resolve(process.cwd(), "scripts/cache/ai_conversation_state.json");
const STATE_JOURNAL_DIR = path.dirname(STATE_JOURNAL_PATH);

// In-memory cache for fast lookups
const stateMemoryStore = new Map<string, CaseConversationState>();
let isInitialized = false;

function ensureDirExists() {
  if (!fs.existsSync(STATE_JOURNAL_DIR)) {
    fs.mkdirSync(STATE_JOURNAL_DIR, { recursive: true });
  }
}

function loadJournalFromDisk(): void {
  try {
    ensureDirExists();
    if (fs.existsSync(STATE_JOURNAL_PATH)) {
      const raw = fs.readFileSync(STATE_JOURNAL_PATH, "utf8");
      const parsed: StateJournalData = JSON.parse(raw);
      if (parsed && parsed.sessions) {
        stateMemoryStore.clear();
        for (const [k, v] of Object.entries(parsed.sessions)) {
          stateMemoryStore.set(k, v);
        }
      }
    }
  } catch (err) {
    console.warn("[ConversationState]: Error reading local state journal:", err);
  }
  isInitialized = true;
}

function persistJournalToDisk(): boolean {
  try {
    ensureDirExists();
    const sessionsObj: Record<string, CaseConversationState> = {};
    for (const [k, v] of stateMemoryStore.entries()) {
      sessionsObj[k] = v;
    }
    const data: StateJournalData = {
      version: 1,
      sessions: sessionsObj,
    };
    const tmpPath = `${STATE_JOURNAL_PATH}.tmp.${Date.now()}.${Math.random().toString(36).substring(2, 6)}`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmpPath, STATE_JOURNAL_PATH);
    return true;
  } catch (err) {
    console.warn("[ConversationState]: Error persisting state journal to disk:", err);
    return false;
  }
}

/**
 * Retrieves the stored conversation state for a session.
 */
export async function getConversationState(
  sessionId: string,
  supabaseClient?: any,
): Promise<CaseConversationState | null> {
  if (!isInitialized) {
    loadJournalFromDisk();
  }

  // 1. Check in-memory store
  let state = stateMemoryStore.get(sessionId) || null;
  if (state) {
    return state;
  }

  // 2. Fallback to Supabase ai_sessions if available
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from("ai_sessions")
        .select("internal_case_summary")
        .eq("id", sessionId)
        .maybeSingle();

      if (data?.internal_case_summary) {
        const parsed =
          typeof data.internal_case_summary === "string"
            ? JSON.parse(data.internal_case_summary)
            : data.internal_case_summary;

        if (parsed && parsed.sessionId) {
          state = parsed as CaseConversationState;
          stateMemoryStore.set(sessionId, state);
          persistJournalToDisk();
          return state;
        }
      }
    } catch {
      // Supabase offline or column not populated
    }
  }

  return null;
}

/**
 * Creates or initializes a new conversation state.
 */
export function createConversationState(
  sessionId: string,
  complaint: string,
  category = "general",
): CaseConversationState {
  if (!isInitialized) {
    loadJournalFromDisk();
  }

  const now = Date.now();
  const summary = complaint.length > 120 ? complaint.substring(0, 120) + "..." : complaint;

  const newState: CaseConversationState = {
    sessionId,
    originalComplaint: complaint,
    originalComplaintSummary: summary,
    category,
    currentStage: "new_complaint",
    extractedFacts: [complaint],
    answeredQuestions: [],
    missingEssentialFacts: [],
    turnCount: 1,
    createdAt: now,
    updatedAt: now,
  };

  stateMemoryStore.set(sessionId, newState);
  persistJournalToDisk();
  return newState;
}

/**
 * Durably saves or updates a conversation state in memory, disk journal,
 * and asynchronously in Supabase (if client is healthy).
 */
export async function saveConversationState(
  state: CaseConversationState,
  supabaseClient?: any,
): Promise<void> {
  if (!isInitialized) {
    loadJournalFromDisk();
  }

  state.updatedAt = Date.now();
  stateMemoryStore.set(state.sessionId, state);
  persistJournalToDisk();

  // Async save to Supabase ai_sessions if client provided
  if (supabaseClient) {
    try {
      await supabaseClient
        .from("ai_sessions")
        .update({
          internal_case_summary: JSON.stringify(state),
        })
        .eq("id", state.sessionId);
    } catch {
      // Safe non-fatal skip
    }
  }
}

/**
 * Resets or clears a conversation state
 */
export function removeConversationState(sessionId: string): void {
  if (!isInitialized) loadJournalFromDisk();
  stateMemoryStore.delete(sessionId);
  persistJournalToDisk();
}
