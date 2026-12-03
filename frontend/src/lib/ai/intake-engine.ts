/**
 * Meyyurai Intelligent Local Intake & Case Decision Engine
 * 
 * Provides local deterministic backend decision-making before calling Gemini:
 * - Detects user acknowledgments ("thanks", "ok", "got it") and responds locally.
 * - Detects if a question was already answered or is being repeated.
 * - Extracts essential case facts deterministically (amounts, parties, timeline, proof).
 * - Determines whether sufficient facts are available to bypass preliminary intake questions.
 * - Generates strictly ONE targeted, legally necessary question at a time.
 * - Prevents calling Gemini for simple acknowledgments, repeated queries, or obvious classifications.
 */

import { CaseConversationState, IntakeStage } from "./conversation-state";

export interface IntakeAnalysisResult {
  requiresGemini: boolean;
  isAcknowledgment: boolean;
  isQuestionAlreadyAnswered: boolean;
  isSufficientForGuidance: boolean;
  category: string;
  extractedNewFacts: string[];
  singleFollowUpQuestion?: string;
  localDirectResponse?: any;
  searchQuery: string;
  bypassReason?: string;
}

/**
 * Standard legal domain category detector
 */
export function detectQueryCategory(text: string): string {
  const q = text.toLowerCase();

  // 1. Immediate Emergency
  if (
    q.includes("beating me") ||
    q.includes("threat to life") ||
    q.includes("threatening to kill") ||
    q.includes("immediate danger") ||
    q.includes("kill me") ||
    q.includes("bleeding") ||
    q.includes("weapon") ||
    q.includes("hostage") ||
    q.includes("emergency right now")
  ) {
    return "emergency";
  }

  // 2. Non-legal / Out-of-scope
  if (
    q.includes("capital of") ||
    q.includes("bake a cake") ||
    q.includes("recipe for") ||
    q.includes("chocolate cake") ||
    q.includes("football world cup") ||
    q.includes("write a poem") ||
    q.includes("weather in") ||
    q.includes("calculate 2+2")
  ) {
    return "non_legal";
  }

  // 3. Cyber crime
  if (
    q.includes("cyber") ||
    q.includes("hacked") ||
    q.includes("otp") ||
    q.includes("phishing") ||
    q.includes("fraud") ||
    q.includes("unauthorized transfer") ||
    q.includes("money debited") ||
    q.includes("bank account") ||
    q.includes("scam")
  ) {
    return "cyber";
  }

  // 4. Workplace, Recruitment & Employment
  if (
    q.includes("salary") ||
    q.includes("wages") ||
    q.includes("manager") ||
    q.includes("employer") ||
    q.includes("employment") ||
    q.includes("workplace") ||
    q.includes("termination") ||
    q.includes("terminated") ||
    q.includes("unpaid") ||
    q.includes("resignation") ||
    q.includes("bond") ||
    q.includes("overtime") ||
    q.includes("pf") ||
    q.includes("gratuity") ||
    q.includes("equal remuneration") ||
    q.includes("equal pay") ||
    q.includes("working hours") ||
    q.includes("night shift") ||
    q.includes("late-night") ||
    q.includes("recruitment") ||
    q.includes("candidate") ||
    (q.includes("discrimination") && (q.includes("job") || q.includes("work") || q.includes("gender") || q.includes("female")))
  ) {
    return "workplace";
  }

  // 5. Women Safety & Domestic Violence
  if (
    q.includes("dowry") ||
    q.includes("domestic violence") ||
    q.includes("husband beating") ||
    q.includes("posh") ||
    q.includes("harassment") ||
    q.includes("stalking") ||
    q.includes("in-laws")
  ) {
    return "women";
  }

  // 6. Consumer rights
  if (
    q.includes("defective") ||
    q.includes("consumer") ||
    q.includes("refund") ||
    q.includes("warranty") ||
    q.includes("replacement") ||
    q.includes("seller refused") ||
    q.includes("e-commerce")
  ) {
    return "consumer";
  }

  // 7. Tenancy
  if (
    q.includes("landlord") ||
    q.includes("tenant") ||
    q.includes("security deposit") ||
    q.includes("eviction") ||
    q.includes("rent agreement") ||
    q.includes("vacate")
  ) {
    return "tenant";
  }

  // 8. Property & Succession
  if (
    q.includes("ancestral") ||
    q.includes("property") ||
    q.includes("partition") ||
    q.includes("inheritance") ||
    q.includes("patta") ||
    q.includes("chitta") ||
    q.includes("will") ||
    q.includes("land encroachment")
  ) {
    return "property";
  }

  // 9. Police Notice
  if (
    q.includes("police notice") ||
    q.includes("section 41a") ||
    q.includes("section 35") ||
    q.includes("summons") ||
    q.includes("police station")
  ) {
    return "police_notice";
  }

  return "general";
}

/**
 * Checks if user message is an acknowledgment, closing, or simple confirmation
 */
export function isUserAcknowledgment(text: string): boolean {
  const clean = text.trim().toLowerCase().replace(/[^a-z\s]/g, "");
  const ackPhrases = new Set([
    "ok",
    "okay",
    "thanks",
    "thank you",
    "thank you so much",
    "got it",
    "understood",
    "i understand",
    "yes understood",
    "noted",
    "alright",
    "fine",
    "clear",
    "yes thank you",
    "no that is all",
    "no thats all",
    "bye",
    "goodbye",
  ]);

  if (ackPhrases.has(clean)) return true;
  if (
    clean.startsWith("ok ") ||
    clean.startsWith("thanks ") ||
    clean.startsWith("thank you ") ||
    clean.includes("this is clear") ||
    clean.includes("all clear") ||
    clean.includes("noted with thanks") ||
    clean.includes("thanks for the help")
  ) {
    return true;
  }
  return false;
}

/**
 * Extracts facts (amounts, parties, durations, proofs) deterministically
 */
export function extractCaseFacts(text: string): string[] {
  const facts: string[] = [];
  const q = text.toLowerCase();

  // Extract financial sums (₹50,000, Rs 50000, 50k, etc.)
  const amountMatch = text.match(/(?:rs\.?|inr|₹)\s*[\d,]+(?:\.\d+)?|\b\d{3,7}\s*(?:rupees|rs)\b/i);
  if (amountMatch) {
    facts.push(`Disputed Amount: ${amountMatch[0].trim()}`);
  }

  // Extract duration / timeline
  const durationMatch = text.match(/\b\d+\s*(?:days?|weeks?|months?|years?)\b/i);
  if (durationMatch) {
    facts.push(`Timeline / Duration: ${durationMatch[0].trim()}`);
  }

  // Extract evidence references
  if (q.includes("salary slip") || q.includes("payslip")) facts.push("Has payslips/salary slips");
  if (q.includes("appointment letter") || q.includes("offer letter")) facts.push("Has appointment/offer letter");
  if (q.includes("email") || q.includes("emails")) facts.push("Has email communication proof");
  if (q.includes("whatsapp") || q.includes("chat") || q.includes("sms")) facts.push("Has digital chat/SMS records");
  if (q.includes("rent agreement") || q.includes("rental agreement")) facts.push("Has written rental agreement");
  if (q.includes("invoice") || q.includes("bill") || q.includes("receipt")) facts.push("Has purchase invoice/receipt");
  if (q.includes("patta") || q.includes("chitta") || q.includes("deed")) facts.push("Has land revenue/registration document");
  if (q.includes("bank statement") || q.includes("transaction id") || q.includes("utr")) facts.push("Has bank statement/transaction record");

  // Extract party/counterparty mentions
  if (q.includes("manager") || q.includes("boss") || q.includes("hr")) facts.push("Dispute with workplace manager/HR");
  if (q.includes("landlord")) facts.push("Dispute with property landlord");
  if (q.includes("seller") || q.includes("vendor") || q.includes("amazon") || q.includes("flipkart")) facts.push("Dispute with commercial vendor/seller");
  if (q.includes("husband") || q.includes("in-laws")) facts.push("Matrimonial/family dispute");
  if (q.includes("brother") || q.includes("relative") || q.includes("cousin")) facts.push("Family/relative dispute");

  return facts;
}

/**
 * Checks if the existing case information has sufficient facts to generate legal advice
 * without needing further clarifying questions.
 */
export function checkCaseSufficiency(
  category: string,
  complaint: string,
  extractedFacts: string[],
): { isSufficient: boolean; missingEssentialFacts: string[]; searchKeywords: string } {
  const q = complaint.toLowerCase();
  const missing: string[] = [];
  let keywords = "";

  switch (category) {
    case "workplace": {
      const isDiscrimination =
        q.includes("discriminat") ||
        q.includes("gender") ||
        q.includes("female") ||
        q.includes("candidate") ||
        q.includes("equal remuneration") ||
        q.includes("working hours") ||
        q.includes("night");
      if (isDiscrimination) {
        keywords = "Equal Remuneration Act Code on Wages Article 14 15 16 gender discrimination employment";
        return { isSufficient: true, missingEssentialFacts: [], searchKeywords: keywords };
      }

      keywords = "Code on Wages 2019 Payment of Wages delayed salary overtime";
      const hasDuration = q.includes("month") || q.includes("year") || q.includes("week") || extractedFacts.some((f) => f.includes("Timeline"));
      const hasAmount = extractedFacts.some((f) => f.includes("Amount")) || q.includes("salary") || q.includes("wages");
      const hasIssue = q.includes("unpaid") || q.includes("refuses to pay") || q.includes("not paid") || q.includes("termination") || q.includes("harass");

      if (hasIssue && (hasDuration || hasAmount)) {
        return { isSufficient: true, missingEssentialFacts: [], searchKeywords: keywords };
      }
      if (complaint.length > 80) {
        return { isSufficient: true, missingEssentialFacts: [], searchKeywords: keywords };
      }
      if (!hasDuration && !hasAmount) missing.push("duration or amount of unpaid wages");
      break;
    }

    case "cyber": {
      keywords = "Information Technology Act 2000 Section 66C 66D cyber fraud 1930";
      const hasFraud = q.includes("phishing") || q.includes("hacked") || q.includes("otp") || q.includes("fraud") || q.includes("unauthorized") || q.includes("link");
      const hasAmount = extractedFacts.some((f) => f.includes("Amount")) || q.includes("money") || q.includes("account");

      if (hasFraud && hasAmount) {
        return { isSufficient: true, missingEssentialFacts: [], searchKeywords: keywords };
      }
      if (!hasFraud) missing.push("manner in which fraud occurred");
      break;
    }

    case "women": {
      keywords = "Protection of Women from Domestic Violence Act Section 12 18 Dowry Prohibition";
      return { isSufficient: true, missingEssentialFacts: [], searchKeywords: keywords };
    }

    case "consumer": {
      keywords = "Consumer Protection Act 2019 Section 35 unfair trade practice refund";
      const hasProduct = q.includes("phone") || q.includes("laptop") || q.includes("product") || q.includes("item") || q.includes("service");
      const hasRefusal = q.includes("refuse") || q.includes("not working") || q.includes("defective") || q.includes("replace");

      if (hasProduct && hasRefusal) {
        return { isSufficient: true, missingEssentialFacts: [], searchKeywords: keywords };
      }
      if (!hasProduct) missing.push("specific product or service purchased");
      break;
    }

    case "tenant": {
      keywords = "Model Tenancy Act Section 13 security deposit eviction refund";
      const hasIssue = q.includes("deposit") || q.includes("evict") || q.includes("vacate") || q.includes("rent");
      if (hasIssue) {
        return { isSufficient: true, missingEssentialFacts: [], searchKeywords: keywords };
      }
      missing.push("whether dispute is about security deposit return or eviction notice");
      break;
    }

    case "property": {
      keywords = "Hindu Succession Act partition ancestral property patta";
      const hasPropertyType = q.includes("ancestral") || q.includes("self-acquired") || q.includes("land") || q.includes("house") || q.includes("share");
      if (hasPropertyType) {
        return { isSufficient: true, missingEssentialFacts: [], searchKeywords: keywords };
      }
      missing.push("whether property is ancestral or self-acquired");
      break;
    }

    case "police_notice": {
      keywords = "Bharatiya Nagarik Suraksha Sanhita Section 35 CrPC Section 41A police notice";
      return { isSufficient: true, missingEssentialFacts: [], searchKeywords: keywords };
    }

    default:
      keywords = "General Citizens Rights legal aid 15100 NALSA";
      if (complaint.length > 50) {
        return { isSufficient: true, missingEssentialFacts: [], searchKeywords: keywords };
      }
      missing.push("specific dispute or grievance description");
      break;
  }

  return {
    isSufficient: missing.length === 0,
    missingEssentialFacts: missing,
    searchKeywords: keywords,
  };
}

/**
 * Selects strictly ONE legally necessary question to ask the user.
 * Avoids asking questions that were already asked or answered.
 */
export function getSingleNecessaryQuestion(
  category: string,
  state: CaseConversationState,
  missingFacts: string[],
): string {
  const previouslyAsked = new Set(
    (state.answeredQuestions || []).map((q) => q.question.toLowerCase().trim()),
  );
  if (state.lastAskedQuestion) {
    previouslyAsked.add(state.lastAskedQuestion.toLowerCase().trim());
  }

  const candidateQuestions: string[] = [];

  switch (category) {
    case "workplace":
      candidateQuestions.push(
        "For how many months or what approximate amount is your salary or compensation unpaid?",
        "Do you have an appointment letter, official emails, or bank statements showing your employment?",
      );
      break;

    case "cyber":
      candidateQuestions.push(
        "Did this unauthorized debit happen within the last 24 to 72 hours, and have you reported it to your bank?",
        "What was the approximate amount debited or transferred from your account?",
      );
      break;

    case "consumer":
      candidateQuestions.push(
        "Do you have the purchase invoice, warranty card, or written communication with the seller refusing the refund?",
      );
      break;

    case "tenant":
      candidateQuestions.push(
        "Is there an active written tenancy agreement, and how much security deposit is currently held by the landlord?",
      );
      break;

    case "property":
      candidateQuestions.push(
        "Is the disputed property ancestral (inherited across generations) or self-acquired by purchase, and in whose name is the patta/deed?",
      );
      break;

    default:
      candidateQuestions.push(
        "Could you briefly describe the specific legal dispute or relief you are seeking (e.g. refund, unpaid wages, property partition)?",
      );
      break;
  }

  // Find the first unasked question
  for (const q of candidateQuestions) {
    if (!previouslyAsked.has(q.toLowerCase().trim())) {
      return q;
    }
  }

  // Fallback if all candidates were already asked
  return "Could you provide any additional documents, dates, or relevant details regarding your situation?";
}

/**
 * Evaluates whether an incoming user message requires Gemini AI reasoning
 * or can be handled / progressed using deterministic local backend logic.
 */
export function evaluateIncomingUserMessage(
  userQuery: string,
  state: CaseConversationState | null,
): IntakeAnalysisResult {
  const cleanQuery = userQuery.trim();

  // 1. Check if user input is an acknowledgment
  if (isUserAcknowledgment(cleanQuery)) {
    const lastSummary = state?.originalComplaintSummary || "your legal query";
    const localAckResponse = {
      needs_clarification: false,
      is_fallback: false,
      provider_name: "⚡ Meyyurai Local Rule Engine",
      retrieval_count: state?.cachedLaws?.length || 0,
      quota_status: null,
      explanation: {
        situation_summary: `Your acknowledgment for case ("${lastSummary}") has been recorded. All guidance, statutory references, and action steps remain active above.`,
        relevant_laws: state?.cachedLaws || [],
        what_this_means: "You have reviewed the applicable statutory rights for your matter. Whenever you have further legal updates or questions regarding authorities, feel free to ask.",
        confidence_level: "High" as const,
      },
      guidance: state?.lastGeneratedGuidance?.guidance || {
        why_these_laws_apply: "Statutory rights are fully preserved.",
        immediate_actions: [
          "Follow the chronological steps outlined in the action plan above.",
          "For immediate free legal assistance, reach out to the National Legal Services Authority at 15100.",
        ],
        government_helplines: [
          { name: "National Legal Services Authority (NALSA)", number: "15100", description: "24/7 Free Legal Assistance" },
          { name: "Emergency Citizen Service", number: "112", description: "Police & Emergency Response" },
        ],
        documents_to_prepare: ["Relevant notices, agreements, receipts, and correspondence."],
        expected_process: ["Follow up with the designated authority or consult an advocate."],
      },
      action_plan: state?.lastGeneratedGuidance?.action_plan || {
        current_stage: "Active Guidance Stage",
        immediate_actions: ["Retain all documentary evidence", "Contact legal aid helpline 15100 if needed"],
        authorities_to_contact: ["DLSA / NALSA (15100)"],
        expected_outcomes: ["Legal dispute resolution under governing Indian statutes"],
        additional_information_needed: [],
        continue_guidance: ["How do I file a formal complaint?", "What documents are required?"],
      },
    };

    return {
      requiresGemini: false,
      isAcknowledgment: true,
      isQuestionAlreadyAnswered: false,
      isSufficientForGuidance: true,
      category: state?.category || "general",
      extractedNewFacts: [],
      localDirectResponse: localAckResponse,
      searchQuery: state?.originalComplaint || cleanQuery,
      bypassReason: "User input is an acknowledgment / closing; resolved via local rule engine without consuming Gemini API tokens.",
    };
  }

  // 2. Check if this is a brand new complaint or continuing an existing case
  const isContinuing = Boolean(state && state.originalComplaint);
  const category = isContinuing ? state!.category : detectQueryCategory(cleanQuery);
  const newFacts = extractCaseFacts(cleanQuery);

  // 3. Check if user is repeating an already answered question
  let isQuestionAlreadyAnswered = false;
  if (state && state.answeredQuestions) {
    for (const qa of state.answeredQuestions) {
      if (qa.answer.toLowerCase().trim() === cleanQuery.toLowerCase()) {
        isQuestionAlreadyAnswered = true;
        break;
      }
    }
  }

  // 4. Combine existing complaint facts with new facts
  const fullFacts = [...(state?.extractedFacts || []), ...newFacts];
  const combinedText = isContinuing
    ? `${state!.originalComplaint} ${cleanQuery}`
    : cleanQuery;

  // 5. Check sufficiency
  const sufficiency = checkCaseSufficiency(category, combinedText, fullFacts);

  // 6. If intake is in progress and we are not yet sufficient:
  if (!sufficiency.isSufficient && (!state || state.turnCount <= 2)) {
    const singleQ = getSingleNecessaryQuestion(category, state || ({} as any), sufficiency.missingEssentialFacts);

    const localIntakeResponse = {
      needs_clarification: true,
      is_fallback: false,
      provider_name: "⚡ Meyyurai Local Rule Engine",
      retrieval_count: 0,
      follow_up_questions: [singleQ],
    };

    return {
      requiresGemini: false,
      isAcknowledgment: false,
      isQuestionAlreadyAnswered,
      isSufficientForGuidance: false,
      category,
      extractedNewFacts: newFacts,
      singleFollowUpQuestion: singleQ,
      localDirectResponse: localIntakeResponse,
      searchQuery: sufficiency.searchKeywords,
      bypassReason: "Targeted single follow-up question selected locally without LLM overhead.",
    };
  }

  // 7. If we reach here, we have sufficient facts or new information requiring legal interpretation!
  // Gemini reasoning is required to generate or refine legal guidance.
  return {
    requiresGemini: true,
    isAcknowledgment: false,
    isQuestionAlreadyAnswered,
    isSufficientForGuidance: true,
    category,
    extractedNewFacts: newFacts,
    searchQuery: sufficiency.searchKeywords || cleanQuery,
  };
}
