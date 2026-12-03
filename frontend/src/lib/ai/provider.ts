export interface RetrievalDocument {
  chunk_id: string;
  document_id: string;
  act_name: string;
  official_url: string;
  chapter_number: string | null;
  chapter_title: string | null;
  section_number: string | null;
  subsection: string | null;
  official_text: string;
  similarity: number;
  provenance?: "live_official" | "cached_archive";
  verified_at?: string;
  commencement_status?: "in_force" | "published_not_commenced" | "unverified_commencement";
  commencement_note?: string;
}

export interface GovernmentService {
  id: string;
  service_type: "Authority" | "Portal" | "Helpline" | "Legal Aid" | "Police";
  name: string;
  official_url?: string;
  contact_details?: Record<string, string>;
  jurisdiction: string;
  description: string;
}

export interface InternalCaseSummary {
  legal_category?: string;
  jurisdiction?: string;
  timeline?: string;
  parties_involved?: string;
  important_facts?: string[];
  missing_facts?: string[];
  possible_authorities?: string[];
  evidence_mentioned?: string[];
  confidence: "low" | "medium" | "high";
}

export interface InvestigationResult {
  needs_clarification: boolean;
  is_emergency?: boolean;
  is_non_legal?: boolean;
  follow_up_questions?: string[];
  internal_case_summary?: InternalCaseSummary;
  search_query?: string;
  domain_tags?: string[];
}

export interface RelevantLawCitation {
  act_name: string;
  section: string;
  official_source: string;
  official_url: string;
  provenance?: "live_official" | "cached_archive";
  verified_at?: string;
  commencement_status?: "in_force" | "published_not_commenced" | "unverified_commencement";
  commencement_note?: string;
}

export interface ExplanationGeneratorResponse {
  situation_summary: string;
  relevant_laws: RelevantLawCitation[];
  what_this_means: string;
  confidence_level: "High" | "Medium" | "Low";
}

export interface GuidanceEngineResponse {
  why_these_laws_apply: string;
  immediate_actions: string[];
  where_to_file?: {
    authority: string;
    portal_url?: string;
    contact_details?: string;
    why_this_authority: string;
  };
  government_helplines?: {
    name: string;
    number: string;
    description: string;
  }[];
  documents_to_prepare: string[];
  expected_process: string[];
  time_limits?: string;
}

export interface ActionPlanGeneratorResponse {
  current_stage: string;
  immediate_actions: string[];
  authorities_to_contact: string[];
  expected_outcomes: string[];
  additional_information_needed: string[];
  continue_guidance: string[];
}

export interface LiveRetrievalStatus {
  attempted: boolean;
  success: boolean;
  source_name?: string;
  source_url?: string;
  latency_ms?: number;
  provenance: "live_official" | "cached_archive";
  message: string;
}

// Final aggregated response sent to UI
export interface GeneratedAiResponse {
  needs_clarification: boolean;
  is_emergency?: boolean;
  is_non_legal?: boolean;
  is_fallback?: boolean;
  fallback_reason?: string | null;
  provider_name?: string;
  retrieval_count?: number;
  live_retrieval_status?: LiveRetrievalStatus;
  quota_status?: any;
  follow_up_questions?: string[];
  explanation?: ExplanationGeneratorResponse;
  guidance?: GuidanceEngineResponse;
  action_plan?: ActionPlanGeneratorResponse;
  internal_case_summary?: InternalCaseSummary;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface CombinedRAGResponse {
  explanation: ExplanationGeneratorResponse;
  guidance: GuidanceEngineResponse;
  action_plan: ActionPlanGeneratorResponse;
}

export interface AIProvider {
  /**
   * Stage 1-3: Listen, Investigate, Build Case Summary
   */
  investigate(userQuery: string, chatHistory: ChatMessage[]): Promise<InvestigationResult>;

  /**
   * Stage 5: Explain the Law
   */
  explain(
    userQuery: string,
    caseSummary: InternalCaseSummary | undefined,
    retrievedDocuments: RetrievalDocument[],
  ): Promise<ExplanationGeneratorResponse>;

  /**
   * Stage 6: Generate Guidance from Govt Services
   */
  guide(
    explanation: ExplanationGeneratorResponse,
    retrievedServices: GovernmentService[],
  ): Promise<GuidanceEngineResponse>;

  /**
   * Stage 7: Generate Action Plan
   */
  generateActionPlan(guidance: GuidanceEngineResponse): Promise<ActionPlanGeneratorResponse>;

  /**
   * Single-pass combined generator for explanation, guidance, and action plan.
   * Significantly reduces latency by combining stages into 1 LLM call.
   */
  generateCombinedRAGResponse?(
    userQuery: string,
    caseSummary: InternalCaseSummary | undefined,
    retrievedDocuments: RetrievalDocument[],
    retrievedServices: GovernmentService[],
  ): Promise<CombinedRAGResponse>;

  /**
   * Generates a vector embedding for the given text.
   */
  generateEmbedding(text: string): Promise<number[]>;
}


/**
 * Response Validation & Citation Traceability Filter
 * Ensures that:
 * 1. If retrievedChunks is 0/empty, no section numbers are invented, and situation_summary explicitly states:
 *    "I couldn't find a specific matching statute — here's general guidance, please verify with NALSA (15100) or a lawyer"
 * 2. If retrievedChunks is non-empty, every cited act_name/section in relevant_laws must correspond to a chunk in retrievedChunks.
 */
export function validateAndFilterCitations(
  response: CombinedRAGResponse,
  retrievedDocs: RetrievalDocument[],
): CombinedRAGResponse {
  if (!retrievedDocs || retrievedDocs.length === 0) {
    const zeroMsg = "I couldn't find a specific matching statute — here's general guidance, please verify with NALSA (15100) or a lawyer";
    response.explanation.relevant_laws = [];
    if (!response.explanation.situation_summary.includes("NALSA")) {
      response.explanation.situation_summary = `${zeroMsg}. ${response.explanation.situation_summary}`;
    }

    // Ensure NALSA legal aid helpline is included in guidance
    const hasNalsa = response.guidance.government_helplines?.some((h) => h.number === "15100" || h.name.includes("NALSA"));
    if (!hasNalsa) {
      response.guidance.government_helplines = response.guidance.government_helplines || [];
      response.guidance.government_helplines.unshift({
        name: "National Legal Services Authority (NALSA)",
        number: "15100",
        description: "24x7 Free Legal Advice & Lawyer Assistance Helpline",
      });
    }

    return response;
  }

  // Non-empty retrievedDocs: Verify every cited act and section against retrievedDocs
  const validLaws: RelevantLawCitation[] = [];

  const normalizeAct = (s: string) =>
    s
      .toLowerCase()
      .replace(/india'?s\s+constitution/g, "constitution of india")
      .replace(/\b(the|of|and|for|in|india|act|rules|supreme|law)\b/g, " ")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  for (const law of response.explanation.relevant_laws || []) {
    const citedAct = (law.act_name || "").toLowerCase();
    const citedSec = (law.section || "").toLowerCase();
    const normCitedAct = normalizeAct(citedAct);

    // Check if any chunk in retrievedDocs matches this citation
    const matchingDoc = retrievedDocs.find((doc) => {
      const docAct = (doc.act_name || "").toLowerCase();
      const docSec = (doc.section_number || "").toLowerCase();
      const docText = (doc.official_text || "").toLowerCase();
      const normDocAct = normalizeAct(docAct);

      // Extract section/article numbers from either section field or act_name
      const citedNum =
        citedSec.match(/\d+[a-z]?/i)?.[0] ||
        citedAct.match(/(?:article|art\.?|section|sec\.?)\s*(\d+[a-z]?)/i)?.[1];
      const docNum =
        docSec.match(/\d+[a-z]?/i)?.[0] ||
        docAct.match(/(?:article|art\.?|section|sec\.?)\s*(\d+[a-z]?)/i)?.[1];

      const isBothConstitution =
        citedAct.includes("constitution") && (docAct.includes("constitution") || docSec.includes("article"));

      const actWords = normCitedAct.split(" ").filter((w) => w.length > 2);
      const wordOverlapMatch =
        actWords.length > 0 && actWords.some((w) => normDocAct.includes(w) || docText.includes(w));

      const actMatches =
        !citedAct ||
        isBothConstitution ||
        docAct.includes(citedAct) ||
        citedAct.includes(docAct) ||
        (normCitedAct && normDocAct && (normDocAct.includes(normCitedAct) || normCitedAct.includes(normDocAct))) ||
        wordOverlapMatch;

      const secMatches =
        (citedNum && docNum && citedNum === docNum) ||
        (citedNum && new RegExp(`\\b(?:article|art\\.?|section|sec\\.?)\\s*${citedNum}\\b`, "i").test(docText)) ||
        (citedSec && (docSec.includes(citedSec) || docText.includes(citedSec)));

      return actMatches && secMatches;
    });

    if (matchingDoc) {
      validLaws.push({
        ...law,
        provenance: matchingDoc.provenance || "cached_archive",
        verified_at: matchingDoc.verified_at || new Date().toISOString().split("T")[0],
        commencement_status: matchingDoc.commencement_status || "in_force",
        commencement_note: matchingDoc.commencement_note,
      });
    } else {
      console.warn(`⚠️ [Citation Validation]: Purged unretrieved citation "${law.act_name} ${law.section}" from AI output.`);
    }
  }

  response.explanation.relevant_laws = validLaws;
  return response;
}

export interface AIFactoryOptions {
  provider?: "gemini" | "ollama" | "local" | "openai" | "anthropic" | "openrouter";
}

/**
 * Factory to get the configured AI provider.
 */
export async function getAIProvider(options?: AIFactoryOptions): Promise<AIProvider> {
  const openRouterKey = (process.env.OPENROUTER_API_KEY || "").trim();
  const rawProvider = (options?.provider || process.env.AI_PROVIDER || "").toLowerCase();

  const providerType = rawProvider
    ? rawProvider
    : openRouterKey && !openRouterKey.startsWith("your_")
    ? "openrouter"
    : "gemini";

  if (providerType === "openrouter") {
    const { OpenRouterProvider } = await import("./providers/openrouter");
    return new OpenRouterProvider();
  }

  if (providerType === "gemini") {
    const { GeminiProvider } = await import("./providers/gemini");
    return new GeminiProvider();
  }

  if (providerType === "ollama" || providerType === "local") {
    const { OllamaProvider } = await import("./providers/ollama");
    return new OllamaProvider();
  }

  throw new Error(`AI Provider ${providerType} is not supported or not implemented.`);
}



