// src/lib/data/legal-statutes.ts
/**
 * Comprehensive Indian Statutory Laws Knowledge Base
 * Covers Consumer Rights, Women's Rights, Domestic Violence, Labour & Employment,
 * Cyber Crime, Property Rights, Free Legal Aid, SC/ST Rights, Senior Citizens & Child Protection.
 * 
 * Provides:
 * - What is the Law (Plain language explanation + Bare act text)
 * - Why it Applies (Legislative purpose, triggering conditions, protected persons, rights)
 * - Where and How to Apply (Courts/Authorities, step-by-step procedure, required evidence, penalties & relief)
 * - Real-world practical scenarios
 * - Official Ministry Gazette & Indian Kanoon verified URLs
 */

export interface IndianLawStatute {
  id: string;
  title: string;
  actName: string;
  section: string;
  sectionTitle: string;
  category: string;
  categorySlug: "consumer" | "women" | "domestic" | "labor" | "cyber" | "property" | "legalaid" | "scst" | "senior" | "child";
  tags: string[];
  summary: string;
  whatIsTheLaw: string;
  whyItApplies: {
    purpose: string;
    triggeringConditions: string[];
    whoIsProtected: string[];
    guaranteedRights: string[];
  };
  whereAndHowToApply: {
    forumName: string;
    forumType: string;
    jurisdictionRules: string;
    helpline?: string;
    portalUrl?: string;
    procedureSteps: string[];
    requiredDocuments: string[];
    remediesAndPenalties: {
      reliefForComplainant: string[];
      penaltyOnOppositeParty: string;
    };
  };
  realWorldExample: {
    scenario: string;
    howLawHelped: string;
  };
  bareActText: string;
  classification: string;
  punishment?: string;
  trialCourt: string;
  officialSource: string;
  officialUrl: string;
  sectionUrl: string;
}

export const INDIAN_LAWS_DATABASE: IndianLawStatute[] = [
  // ==========================================
  // 1. CONSUMER RIGHTS (consumer)
  // ==========================================
  {
    id: "cpa-2019-sec-2-7",
    title: "Consumer Protection Act, 2019 - Section 2(7)",
    actName: "Consumer Protection Act, 2019",
    section: "Section 2(7)",
    sectionTitle: "Definition of Consumer & Six Inalienable Consumer Rights",
    category: "Consumer Rights",
    categorySlug: "consumer",
    tags: ["consumer", "definition", "buyer", "e-commerce", "goods", "services", "six rights", "refund", "defective goods", "amazon", "flipkart"],
    summary: "Defines who is recognized as a legal consumer and establishes the 6 fundamental consumer rights in India.",
    whatIsTheLaw:
      "Under Section 2(7), anyone who buys any goods or hires any service for personal use or livelihood (and not for commercial resale) is a legally protected 'Consumer'. This includes purchases made through offline shops, online e-commerce websites (Amazon, Flipkart, Blinkit, etc.), teleshopping, direct selling, or electronic transactions. Crucially, the Act guarantees six fundamental consumer rights: 1) Right to Safety, 2) Right to Information (price, quality, purity, standards), 3) Right to Choose, 4) Right to be Heard, 5) Right to Seek Redressal against unfair trade practices or exploitation, and 6) Right to Consumer Awareness.",
    whyItApplies: {
      purpose: "To protect individual citizens from exploitation by corporations, fraudulent sellers, e-commerce platforms, and service providers who exploit unequal bargaining power.",
      triggeringConditions: [
        "You purchased goods or paid for services and received defective, substandard, or non-functional items.",
        "A seller, online portal, or service provider refuses to repair, replace, or refund your money.",
        "You were misled about price, specifications, expiry dates, or product capabilities.",
        "A service you paid for (telecom, hospital, flight, banking, builder) caused you financial or personal loss due to negligence."
      ],
      whoIsProtected: [
        "Any individual buying goods or hiring services for personal, domestic, or family use.",
        "Self-employed individuals using goods exclusively to earn their personal livelihood (e.g., a taxi driver buying a car).",
        "Users of online marketplaces, digital apps, delivery platforms, and subscription services."
      ],
      guaranteedRights: [
        "Right to be protected against marketing of goods hazardous to life and property.",
        "Right to be informed of quality, quantity, potency, purity, standard, and price of goods.",
        "Right to be assured access to a variety of goods and services at competitive prices.",
        "Right to full compensation and refund for defective goods or deficient services."
      ]
    },
    whereAndHowToApply: {
      forumName: "National Consumer Helpline (NCH) & District Consumer Commission (DCDRC)",
      forumType: "Consumer Redressal Commission / Online Portal",
      jurisdictionRules: "You can file a complaint where you personally reside or work, NOT just where the seller's head office is located.",
      helpline: "National Consumer Helpline: 1915 or SMS to 8800001915",
      portalUrl: "https://consumerhelpline.gov.in",
      procedureSteps: [
        "Step 1: Send a formal written notice or email to the seller/company citing Section 2(7), demanding refund or replacement within 7 to 15 days.",
        "Step 2: If the seller ignores or rejects your claim, call 1915 or file a free grievance on the National Consumer Helpline portal (consumerhelpline.gov.in) with your invoice.",
        "Step 3: If mediation fails within 30 days, file an official consumer court case on e-Daakhil (edaakhil.nic.in) directly without hiring a lawyer.",
        "Step 4: The District Commission issues summons to the opposite party. Cases under ₹5 Lakhs require ZERO court filing fees."
      ],
      requiredDocuments: [
        "Original Purchase Tax Invoice / Cash Memo / Order Receipt",
        "Proof of payment (Bank statement, UPI transaction ID, Credit card slip)",
        "Photographs or unboxing videos showing the defect or delivery of wrong item",
        "Copy of written communication (emails, chat logs, complaint tickets) with the company"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Full 100% refund of money paid along with interest (typically 9% to 12% per annum).",
          "Replacement of the defective product with a new defect-free item.",
          "Monetary compensation for mental agony, harassment, and legal expenses."
        ],
        penaltyOnOppositeParty: "Order to recall defective batches, cease misleading ads, and deposit punitive damages into Consumer Welfare Fund."
      }
    },
    realWorldExample: {
      scenario: "Ravi ordered a laptop worth ₹65,000 online. Upon delivery, the display was cracked. Customer support claimed 'physical damage after delivery' and refused return or refund.",
      howLawHelped: "Under Section 2(7), Ravi cited his Right to Redressal and submitted unboxing video evidence to the National Consumer Helpline (1915). Within 10 days, the e-commerce platform reversed the decision, picked up the defective laptop, and credited a full refund of ₹65,000."
    },
    bareActText:
      "Section 2(7) of the Consumer Protection Act, 2019: 'consumer' means any person who— (i) buys any goods for a consideration which has been paid or promised or partly paid and partly promised... or (ii) hires or avails of any service for a consideration... but does not include a person who obtains such goods for resale or for any commercial purpose.",
    classification: "Statutory Civil Right | Summary Consumer Forum Jurisdiction",
    trialCourt: "District Consumer Disputes Redressal Commission (DCDRC)",
    officialSource: "Ministry of Consumer Affairs, Food and Public Distribution, Govt of India",
    officialUrl: "https://consumeraffairs.nic.in/sites/default/files/act_file/Consumer%20Protection%20Act%202019.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Consumer%20Protection%20Act%202019%20Section%202"
  },
  {
    id: "cpa-2019-sec-2-47",
    title: "Consumer Protection Act, 2019 - Section 2(47)",
    actName: "Consumer Protection Act, 2019",
    section: "Section 2(47)",
    sectionTitle: "Unfair Trade Practices (Misleading Ads, Fake Discounts & Refusal of Return)",
    category: "Consumer Rights",
    categorySlug: "consumer",
    tags: ["unfair trade", "misleading advertisement", "fake discount", "dark patterns", "hidden charges", "refusing refund", "drip pricing", "e-commerce"],
    summary: "Bans false advertising, fake MRP discounts, bait advertising, refusal to issue cash memos, and dark patterns on apps.",
    whatIsTheLaw:
      "Section 2(47) defines an 'Unfair Trade Practice' as any deceptive method or practice used to promote sale, use, or supply of goods and services. This includes: making false statements about standard or quality of goods; advertising fake discounts (hiking MRP and showing fake 50% off); selling goods not confirming to safety standards; refusing to take back defective goods or refund money within promised terms; and employing deceptive digital 'dark patterns' (hidden checkout charges, forced subscriptions, drip pricing).",
    whyItApplies: {
      purpose: "To stamp out dishonest commercial practices and hold sellers accountable for misleading claims and artificial price manipulation.",
      triggeringConditions: [
        "A seller advertised 'Original Brand' but delivered a counterfeit or fake knockoff.",
        "An airline, hotel, or ticketing app showed one price but added mandatory hidden fees at checkout (drip pricing).",
        "A brand ran an advertisement claiming medical cures or unrealistic results without scientific testing.",
        "An online platform refused return or refund despite delivering defective or mismatched goods within return window."
      ],
      whoIsProtected: [
        "Every consumer exposed to commercial advertisements, promotional offers, online banners, or retail sales."
      ],
      guaranteedRights: [
        "Protection from false claims and hidden charges.",
        "Right to transparent pricing without arbitrary cancellation penalties.",
        "Right to authentic cash memo and tax invoice with every purchase."
      ]
    },
    whereAndHowToApply: {
      forumName: "Central Consumer Protection Authority (CCPA) & District Commission",
      forumType: "Regulatory Authority & Consumer Court",
      jurisdictionRules: "Complaints against false ads can be sent to CCPA (ccpa-ca@nic.in) or filed in the local District Consumer Commission.",
      helpline: "National Consumer Helpline: 1915",
      portalUrl: "https://edaakhil.nic.in",
      procedureSteps: [
        "Step 1: Take screenshots or video recordings of the misleading advertisement, false price, or deceptive checkout screen.",
        "Step 2: File a complaint on consumerhelpline.gov.in selecting category 'Misleading Advertisement / Unfair Trade Practice'.",
        "Step 3: Send an email complaint to Central Consumer Protection Authority (ccpa-ca@nic.in) demanding penalty on the advertiser.",
        "Step 4: If you suffered monetary loss, file a petition in District Consumer Commission under Section 35 claiming refund + damages."
      ],
      requiredDocuments: [
        "Screenshot or copy of the original advertisement or promotional message",
        "Invoice / bill showing what was actually delivered and charged",
        "Written refusal of seller to rectify or refund"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Full refund of all amounts deducted plus compensation for deception.",
          "Payment of costs incurred due to reliance on the false statement."
        ],
        penaltyOnOppositeParty: "CCPA can impose fines up to ₹10 Lakhs on manufacturers/advertisers for 1st offense (up to ₹50 Lakhs for subsequent), ban endorsers for up to 1 year, and order mandatory recall."
      }
    },
    realWorldExample: {
      scenario: "Priya booked a hotel room displayed at ₹2,000/night. At the payment gateway, ₹800 extra 'resort convenience fee' was silently added without disclosure until after the payment OTP was entered.",
      howLawHelped: "Priya reported the dark pattern under Section 2(47). The consumer forum ordered the booking platform to refund the unauthorized ₹800 charge and pay ₹15,000 compensation for unfair trade practice."
    },
    bareActText:
      "Section 2(47) of Consumer Protection Act, 2019: 'unfair trade practice' means a trade practice which, for the purpose of promoting the sale, use or supply of any goods or for the provision of any service, adopts any unfair method or unfair or deceptive practice including... falsely representing that the goods are of a particular standard, quality, quantity, grade, composition, style or model.",
    classification: "Statutory Regulatory Violation | Quasi-Judicial Injunction",
    trialCourt: "District Consumer Commission / Central Consumer Protection Authority",
    officialSource: "Central Consumer Protection Authority (CCPA)",
    officialUrl: "https://consumeraffairs.nic.in/sites/default/files/act_file/Consumer%20Protection%20Act%202019.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Consumer%20Protection%20Act%202019%20Section%202(47)"
  },
  {
    id: "cpa-2019-sec-35",
    title: "Consumer Protection Act, 2019 - Section 35",
    actName: "Consumer Protection Act, 2019",
    section: "Section 35",
    sectionTitle: "Filing Complaint with District Consumer Commission (Claims Up to ₹50 Lakhs)",
    category: "Consumer Rights",
    categorySlug: "consumer",
    tags: ["consumer court", "section 35", "district commission", "e-daakhil", "lawyer not required", "filing case", "compensation", "refund"],
    summary: "Enables any consumer to file a formal court case against a seller/company in their home district without needing an advocate.",
    whatIsTheLaw:
      "Section 35 empowers any consumer, recognized consumer association, or group of consumers with identical interest to file a formal complaint before the District Consumer Disputes Redressal Commission (DCDRC). Complaints can be filed for claims up to ₹50 Lakhs (inclusive of compensation). Consumers have the legal right to argue their own case without hiring an advocate. The complaint can be filed either physically at the District Court complex or 100% online through the e-Daakhil portal (edaakhil.nic.in).",
    whyItApplies: {
      purpose: "To provide an accessible, low-cost, lawyer-free judicial forum for citizens to defeat corporate wrongdoing without getting trapped in expensive civil courts.",
      triggeringConditions: [
        "A company, seller, builder, hospital, bank, insurance firm, or school caused financial injury through defective products or deficient service.",
        "Direct communications and customer care escalations failed to provide redressal.",
        "The total value of goods/services paid plus compensation claimed does not exceed ₹50,00,000."
      ],
      whoIsProtected: [
        "Any consumer who paid consideration for goods or services.",
        "Legal heirs or representatives of a deceased consumer.",
        "Parents or legal guardians where the consumer is a minor."
      ],
      guaranteedRights: [
        "Right to file case in the consumer's own hometown or place of work (Section 34(2)).",
        "Zero court fee for claims up to ₹5,00,000.",
        "Right to fast-track admission within 21 days of filing."
      ]
    },
    whereAndHowToApply: {
      forumName: "District Consumer Disputes Redressal Commission (DCDRC)",
      forumType: "District Level Consumer Court",
      jurisdictionRules: "Filing permitted in District Commission where complainant resides or where opposite party works or where cause of action arose.",
      helpline: "1915 / e-Daakhil Tech Support 011-23382755",
      portalUrl: "https://edaakhil.nic.in",
      procedureSteps: [
        "Step 1: Draft a simple complaint petition containing: facts of the transaction, defect/deficiency, financial loss suffered, and relief demanded.",
        "Step 2: Send a final 15-day Demand Notice to opposite party by Registered Post / Email.",
        "Step 3: Register on edaakhil.nic.in using Aadhaar/Email and upload your complaint petition along with annexures.",
        "Step 4: Pay nominal statutory fee via Bharatkosh (₹0 up to ₹5 Lakhs, ₹200 for ₹5L-₹10L, ₹400 for ₹10L-₹20L, ₹1,000 for ₹20L-₹50L).",
        "Step 5: The Commission issues notice to the opposite party to submit reply within 30 days. You can attend hearings in person or via video conference."
      ],
      requiredDocuments: [
        "Index and memo of parties (Name and addresses of both sides)",
        "Affidavit in support of complaint",
        "Purchase Bill, Invoice, or Agreement contract",
        "Payment receipts / transaction records",
        "Notice sent to company and postal tracking report / email delivery confirmation"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Removal of defects from goods / deficiency in services.",
          "Replacement of goods with new goods of similar description.",
          "Return to complainant the price along with interest.",
          "Adequate compensation for injury, mental agony, and legal costs."
        ],
        penaltyOnOppositeParty: "If opposite party fails to comply with District Commission order within 30 days, Section 72 prescribes imprisonment from 1 month to 3 years and fines up to ₹1,00,000."
      }
    },
    realWorldExample: {
      scenario: "Anand purchased an air conditioner for ₹42,000. It stopped cooling within 2 weeks. The brand's service technicians visited 4 times but failed to fix it, and the company refused replacement.",
      howLawHelped: "Anand filed an e-Daakhil case under Section 35 before his local District Consumer Commission without hiring a lawyer. The Commission ordered the brand to refund the full ₹42,000 plus ₹20,000 compensation for harassment during summer."
    },
    bareActText:
      "Section 35 of Consumer Protection Act, 2019: (1) A complaint, in relation to any goods sold or delivered or agreed to be sold or delivered or any service provided or agreed to be provided, may be filed with a District Commission by— (a) the consumer; (b) any recognized consumer association; (c) one or more consumers, where there are numerous consumers having the same interest...",
    classification: "Statutory Judicial Remedy | Summary Trial",
    trialCourt: "District Consumer Commission (DCDRC)",
    officialSource: "Department of Consumer Affairs, Government of India",
    officialUrl: "https://consumeraffairs.nic.in/sites/default/files/act_file/Consumer%20Protection%20Act%202019.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Consumer%20Protection%20Act%202019%20Section%2035"
  },
  {
    id: "cpa-2019-sec-82-87",
    title: "Consumer Protection Act, 2019 - Sections 82 to 87",
    actName: "Consumer Protection Act, 2019",
    section: "Sections 82 to 87",
    sectionTitle: "Product Liability Action Against Manufacturer, Service Provider & Seller",
    category: "Consumer Rights",
    categorySlug: "consumer",
    tags: ["product liability", "harm", "personal injury", "property damage", "manufacturer liability", "e-commerce liability", "defective product injury"],
    summary: "Holds product manufacturers, sellers, and e-commerce platforms strictly liable for physical injury, death, or property damage caused by defective items.",
    whatIsTheLaw:
      "Sections 82 through 87 introduced a strict 'Product Liability' regime in Indian law. If any product has a manufacturing defect, design flaw, deviation from manufacturing specifications, or inadequate usage instructions/warnings, and it causes harm (physical injury, illness, mental anguish, death, or damage to property), the manufacturer, service provider, and seller/e-commerce marketplace are held strictly liable to pay full compensatory damages. Even if the seller did not manufacture the item, they are liable if they altered the product, failed to maintain it, or sold it under their private label.",
    whyItApplies: {
      purpose: "To end the era where brands escape liability for exploding phone batteries, toxic food, failed automobile brakes, or structural collapse by blaming third parties.",
      triggeringConditions: [
        "A home appliance, phone battery, or vehicle caught fire or exploded causing burn injuries or property damage.",
        "Food products or medicines caused illness, hospitalization, or food poisoning.",
        "A power tool or baby crib malfunctioned and injured a family member.",
        "An e-commerce marketplace refused to name the seller or sold counterfeit products that caused harm."
      ],
      whoIsProtected: [
        "Any person who suffered personal injury, loss of life, or property damage due to a defective product (even a bystander or gift recipient)."
      ],
      guaranteedRights: [
        "Right to claim substantial financial damages covering hospital expenses, disability, and income loss.",
        "Right to hold both the manufacturer and the online platform jointly liable."
      ]
    },
    whereAndHowToApply: {
      forumName: "District / State / National Consumer Commission (based on claim value)",
      forumType: "Consumer Commission (Pecuniary Jurisdiction)",
      jurisdictionRules: "Up to ₹50 Lakhs: District Commission; ₹50 Lakhs to ₹2 Crores: State Commission; Above ₹2 Crores: National Commission (NCDRC).",
      helpline: "1915",
      portalUrl: "https://edaakhil.nic.in",
      procedureSteps: [
        "Step 1: Preserve the defective product, packaging, broken parts, and purchase invoice in untouched condition as primary physical evidence.",
        "Step 2: Collect medical treatment records, doctor certificates, hospital bills, and repair estimates for damaged property.",
        "Step 3: Issue a formal legal notice to both manufacturer and seller setting out the injury and liability under Section 84 & 86.",
        "Step 4: File product liability complaint before the appropriate Consumer Commission under Section 83."
      ],
      requiredDocuments: [
        "Physical photographs / video of damaged product and property",
        "Hospital discharge summary, medical bills, and injury certificates",
        "Purchase invoice and warranty card",
        "Expert forensic or laboratory test report (if ordered by Commission under Section 38(2))"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Payment of complete medical expenses, reconstructive surgeries, and lifetime disability support.",
          "Full compensation for damaged home/property.",
          "Substantial punitive damages for gross manufacturing negligence."
        ],
        penaltyOnOppositeParty: "Order to recall the entire product line from the market and criminal prosecution if death resulted."
      }
    },
    realWorldExample: {
      scenario: "Karthik purchased an electric geyser online. Due to faulty thermostat wiring without grounding, the geyser exploded, burning his arm and destroying bathroom tiles.",
      howLawHelped: "Karthik initiated a Product Liability Action under Section 84 against the geyser manufacturer and marketplace. The State Consumer Commission awarded ₹8.5 Lakhs compensation covering hospital surgery, bathroom repairs, and mental trauma."
    },
    bareActText:
      "Section 83 of Consumer Protection Act, 2019: A product liability action may be brought by a complainant against a product manufacturer or a product service provider or a product seller, as the case may be, for any harm caused to him on account of a defective product.",
    classification: "Strict Statutory Civil Liability",
    trialCourt: "Consumer Disputes Redressal Commission (District / State / National)",
    officialSource: "Ministry of Consumer Affairs, Govt of India",
    officialUrl: "https://consumeraffairs.nic.in/sites/default/files/act_file/Consumer%20Protection%20Act%202019.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Consumer%20Protection%20Act%202019%20Section%2083"
  },
  {
    id: "cpa-ecommerce-rules-2020",
    title: "Consumer Protection (E-Commerce) Rules, 2020",
    actName: "Consumer Protection (E-Commerce) Rules, 2020",
    section: "Rules 4, 5 & 6",
    sectionTitle: "E-Commerce Transparency, 48-Hour Grievance & Mandatory Refund Timelines",
    category: "Consumer Rights",
    categorySlug: "consumer",
    tags: ["e-commerce", "amazon", "flipkart", "meesho", "blinkit", "zepto", "swiggy", "zomato", "return policy", "refund within 48 hours", "grievance officer"],
    summary: "Forces e-commerce entities to disclose seller details, appoint a Grievance Officer, acknowledge complaints in 48 hours, and resolve refunds in 1 month.",
    whatIsTheLaw:
      "The Consumer Protection (E-Commerce) Rules, 2020 apply to all electronic retailers and marketplace platforms operating in India (domestic or foreign). The Rules mandate that: 1) Every platform must appoint a Grievance Officer and publish their name, email, and phone prominently on the app; 2) The platform must acknowledge every consumer complaint within 48 hours and resolve it within 1 month; 3) Platforms cannot charge cancellation fees unless the consumer cancelled without justification and the platform suffered equivalent cost; 4) Mandatory display of Country of Origin, expiry date, seller address, and total price with breakup; 5) Cannot manipulate search results or mislead consumers about product authenticity.",
    whyItApplies: {
      purpose: "To eliminate predatory app behavior where digital platforms take money instantly but hide customer service behind automated chatbots and deny refunds.",
      triggeringConditions: [
        "An e-commerce app (Amazon, Flipkart, Myntra, Meesho, etc.) delivered the wrong item, empty box, or damaged goods and the app bot refuses return.",
        "A food delivery app (Zomato, Swiggy) or quick-commerce app (Blinkit, Zepto, Instamart) failed to deliver ordered items and refused refund.",
        "The platform does not display the seller's legal name, registered address, or customer care contact."
      ],
      whoIsProtected: [
        "Every user purchasing products or digital services through any web portal, mobile application, or digital store in India."
      ],
      guaranteedRights: [
        "Right to direct human customer support acknowledgment within 48 hours.",
        "Right to transparent refund of payments directly to source account within 14 days of return approval.",
        "Freedom from unfair cancellation penalties."
      ]
    },
    whereAndHowToApply: {
      forumName: "Nodal Grievance Officer of Platform / National Consumer Helpline / CCPA",
      forumType: "Statutory Escalation Desk & Central Regulatory Authority",
      jurisdictionRules: "Applicable nationwide across all states in India.",
      helpline: "National Consumer Helpline: 1915 / WhatsApp 8800001915",
      portalUrl: "https://consumerhelpline.gov.in",
      procedureSteps: [
        "Step 1: Locate the mandatory 'Grievance Officer' email in the app's Terms & Conditions / Contact Us section.",
        "Step 2: Send a formal email citing Rule 5(4) of E-Commerce Rules 2020 with order ID, tracking history, and photos of wrong/defective item.",
        "Step 3: If no resolution ticket or refund is initiated within 48 hours, immediately register a complaint on National Consumer Helpline (1915) or NCH mobile app.",
        "Step 4: NCH will directly issue an administrative convergence notice to the e-commerce company's nodal officer."
      ],
      requiredDocuments: [
        "Order confirmation email & invoice",
        "Delivery tracking timeline screenshot",
        "Unboxing video / pictures of packaging and shipping label",
        "Chat transcript showing bot refusal"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Immediate processing of replacement or 100% money refund to bank/UPI account.",
          "Waiver of all delivery and return pickup charges."
        ],
        penaltyOnOppositeParty: "Violation of E-Commerce Rules attracts severe action under Section 88 & 89 of Consumer Protection Act 2019, including orders by CCPA to shut down business operations."
      }
    },
    realWorldExample: {
      scenario: "Sneha ordered a smartwatch for ₹4,500 on an e-commerce app. The box delivered contained a cheap plastic toy. The app return window closed automatically and customer service chat repeatedly said 'We cannot accept returns for this category.'",
      howLawHelped: "Sneha emailed the platform's Grievance Officer citing Rule 5 of the E-Commerce Rules 2020 and simultaneously filed ticket on NCH 1915. Within 72 hours, the platform's escalations team contacted her, apologized, picked up the package, and issued a full refund."
    },
    bareActText:
      "Rule 5(4) of Consumer Protection (E-Commerce) Rules, 2020: Every e-commerce entity shall establish an adequate grievance redressal mechanism... and shall appoint a grievance officer for consumer grievance redressal... and such officer shall acknowledge the receipt of any consumer complaint within forty-eight hours and redresses the complaint within one month from the date of receipt of the complaint.",
    classification: "Central Statutory Rules under Consumer Protection Act",
    trialCourt: "District Consumer Commission / CCPA",
    officialSource: "Ministry of Consumer Affairs, Food and Public Distribution",
    officialUrl: "https://consumeraffairs.nic.in/sites/default/files/E%20commerce%20Rules.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Consumer%20Protection%20E-Commerce%20Rules%202020"
  },
  {
    id: "legal-metrology-mrp-2009",
    title: "Legal Metrology Act, 2009 & Packaged Commodities Rules",
    actName: "Legal Metrology Act, 2009",
    section: "Section 18 & 36",
    sectionTitle: "Overcharging Beyond Maximum Retail Price (MRP) & Tampered Packaging",
    category: "Consumer Rights",
    categorySlug: "consumer",
    tags: ["mrp", "overcharging", "dual pricing", "packaged commodities", "weights and measures", "tampered sticker", "airport", "cinema hall"],
    summary: "Prohibits charging even 1 paisa above MRP, dual MRP on identical products, and sticker alteration on packaged goods.",
    whatIsTheLaw:
      "Under Section 18 of the Legal Metrology Act 2009 and the Packaged Commodities Rules 2011, no person or establishment (including restaurants, movie theaters, airports, railway stations, and hotels) can sell, distribute, or deliver any pre-packaged commodity at a price exceeding the Maximum Retail Price (MRP) printed on the package. The Supreme Court and Legal Metrology rules expressly ban 'dual pricing' (charging higher MRP for mineral water or soft drinks inside airports or multiplexes). All mandatory declarations (Net Quantity, MRP inclusive of all taxes, Month/Year of Manufacture, Manufacturer details, Consumer care contact) must be clearly printed, and placing stickers over original prices is illegal.",
    whyItApplies: {
      purpose: "To guarantee price transparency and prevent illegal profiteering by retailers and hospitality venues on daily consumer necessities.",
      triggeringConditions: [
        "A shop, restaurant, airport stall, or theater charged more than the printed MRP for bottled water, snacks, or packaged goods.",
        "A seller put an opaque sticker over the original MRP to inflate the price.",
        "A package lacked mandatory weights, manufacturing date, or consumer care details."
      ],
      whoIsProtected: ["Every consumer purchasing packaged goods across India."],
      guaranteedRights: [
        "Right to buy any packaged commodity at or below MRP inclusive of all taxes.",
        "Right to accurate weight and measure verification."
      ]
    },
    whereAndHowToApply: {
      forumName: "Legal Metrology Department (Controller of Weights & Measures) / NCH 1915",
      forumType: "State Regulatory Enforcement Wing",
      jurisdictionRules: "Inspectors available in every district/taluk across all states.",
      helpline: "National Consumer Helpline: 1915 / State Legal Metrology Helpline",
      portalUrl: "https://consumeraffairs.nic.in",
      procedureSteps: [
        "Step 1: Insist on a tax invoice / printed cash bill showing the amount charged above printed MRP.",
        "Step 2: Take clear photos of the printed MRP on the bottle/pack and the bill receipt showing the higher amount.",
        "Step 3: Call 1915 or register an instant complaint on the NCH portal under 'Legal Metrology / MRP Violation'.",
        "Step 4: The Legal Metrology Inspector will raid the premises, seize stock, and impose statutory compoundable fines."
      ],
      requiredDocuments: [
        "Cash receipt / invoice showing excess charge",
        "Photograph of product packaging showing printed MRP",
        "Name and exact location/stall number of vendor"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Refund of the excess amount charged.",
          "Consumer forum award of compensation (often ₹5,000 to ₹50,000) for unfair trade practice."
        ],
        penaltyOnOppositeParty: "Section 36 prescribes fines up to ₹25,000 for first offense, up to ₹50,000 for second offense, and up to ₹1,00,000 or imprisonment up to 1 year for subsequent violations."
      }
    },
    realWorldExample: {
      scenario: "Manoj was charged ₹60 for a packaged bottle of water having printed MRP ₹20 at an airport lounge. The vendor claimed 'airport maintenance charges extra.'",
      howLawHelped: "Manoj kept the bill, photographed the ₹20 MRP bottle, and filed a complaint on 1915. The Legal Metrology Inspector issued a notice to the vendor, resulting in a ₹25,000 penalty on the vendor and a formal refund to Manoj."
    },
    bareActText:
      "Section 36(1) of Legal Metrology Act, 2009: Whoever manufactures, packs, imports, sells, distributes, delivers or otherwise transfers any pre-packaged commodity which does not conform to the declarations on the package as provided in this Act, shall be punished with fine which may extend to twenty-five thousand rupees, for the second offence, with fine which may extend to fifty thousand rupees and for the subsequent offence, with fine which shall not be less than fifty thousand rupees but which may extend to one lakh rupees or with imprisonment for a term which may extend to one year or with both.",
    classification: "Statutory Regulatory Offence | Summary Fine",
    trialCourt: "Judicial Magistrate First Class / Legal Metrology Controller",
    officialSource: "Department of Consumer Affairs, Legal Metrology Division",
    officialUrl: "https://consumeraffairs.nic.in/acts-and-rules/legal-metrology",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Legal%20Metrology%20Act%202009%20Section%2036"
  },

  // ==========================================
  // 2. WOMEN SAFETY & RIGHTS (women)
  // ==========================================
  {
    id: "bns-2023-sec-74",
    title: "Bharatiya Nyaya Sanhita, 2023 - Section 74 (IPC 354)",
    actName: "Bharatiya Nyaya Sanhita, 2023 (BNS) / IPC",
    section: "BNS Section 74 / IPC Section 354",
    sectionTitle: "Assault or Criminal Force with Intent to Outrage Modesty of Woman",
    category: "Women Safety & Rights",
    categorySlug: "women",
    tags: ["modesty", "assault", "groping", "touching inappropriately", "criminal force", "non-bailable", "police fir", "women safety", "bus harassment", "bns 74", "ipc 354"],
    summary: "Mandates 1 to 5 years rigorous imprisonment for anyone assaulting or using criminal force against any woman to outrage her modesty.",
    whatIsTheLaw:
      "Section 74 of the Bharatiya Nyaya Sanhita, 2023 (corresponding to Section 354 of the Indian Penal Code) makes it a severe cognizable criminal offence to assault or use criminal force against any woman intending to outrage her modesty, or knowing it to be likely that her modesty will be outraged. This covers inappropriate physical touching, groping, grabbing, pulling clothes, forceful embraces in public or private spaces (buses, trains, streets, workplaces). The offence is Non-Bailable, meaning police cannot grant bail at the police station.",
    whyItApplies: {
      purpose: "To safeguard bodily integrity, dignity, and physical safety of women in public, institutional, and private spaces.",
      triggeringConditions: [
        "A man touched you inappropriately, grabbed your hand, or blocked your path with sexual intent.",
        "An individual groped or pushed against you in public transit, crowded markets, or auto/cab.",
        "An acquaintance, coworker, or stranger used physical force or attempted to molest you."
      ],
      whoIsProtected: ["Any female of any age (infant, minor, adult, or elderly)."],
      guaranteedRights: [
        "Right to immediate mandatory registration of FIR by police.",
        "Right to have statement recorded by a female police officer.",
        "Right to Zero FIR if the incident occurred outside the police station's territorial limits."
      ]
    },
    whereAndHowToApply: {
      forumName: "Nearest Police Station / All-Women Police Station (AWPS / Mahila Thana)",
      forumType: "Criminal Law Enforcement / Judicial Magistrate Court",
      jurisdictionRules: "Can be filed at ANY police station under Zero FIR; police must transfer to relevant station without delaying FIR.",
      helpline: "Women Helpline: 1091 / Police Emergency: 112 / Tamil Nadu Kavalan SOS",
      portalUrl: "https://www.tnpolice.gov.in",
      procedureSteps: [
        "Step 1: Call 112 or 1091 immediately. If safe, note perpetrator's vehicle number, face, or clothes.",
        "Step 2: Visit the nearest Police Station or All-Women Police Station. Submit a written complaint detailing the date, exact time, location, and nature of assault.",
        "Step 3: Insist on an FIR registered under Section 74 of BNS 2023 (or IPC 354). Police are legally bound to hand you a free copy of the FIR immediately.",
        "Step 4: Your statement will be recorded by a Judicial Magistrate under BNSS Section 183 (CrPC 164) in privacy."
      ],
      requiredDocuments: [
        "Written signed complaint statement",
        "CCTV footage / Mobile video or photos (if available)",
        "Eyewitness contact details (fellow passengers, shopkeepers)",
        "Medical examination report (if physical injuries occurred)"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Immediate police protection and restraining order against accused.",
          "Victim Compensation Scheme grant under Section 396 BNSS (CrPC 357A)."
        ],
        penaltyOnOppositeParty: "Rigorous imprisonment for a minimum term of 1 year which may extend up to 5 years, plus mandatory fine. Cognizable and Non-Bailable offence."
      }
    },
    realWorldExample: {
      scenario: "Deepa was traveling on a crowded city bus when a co-passenger deliberately groped her and blocked the exit. Deepa raised an alarm with the conductor and dialed 112.",
      howLawHelped: "Police arrived at the bus stop, detained the accused, and registered an FIR under BNS Section 74. Because it is a non-bailable offence, the accused was sent to judicial custody by the Magistrate."
    },
    bareActText:
      "Section 74 of Bharatiya Nyaya Sanhita, 2023: Whoever assaults or uses criminal force to any woman, intending to outrage or knowing it to be likely that he will thereby outrage her modesty, shall be punished with imprisonment of either description for a term which shall not be less than one year but which may extend to five years, and shall also be liable to fine.",
    classification: "Cognizable | Non-Bailable | Triable by Judicial Magistrate 1st Class",
    punishment: "Mandatory imprisonment of 1 to 5 years + Fine",
    trialCourt: "Judicial Magistrate First Class / Metropolitan Magistrate",
    officialSource: "Ministry of Home Affairs, Government of India",
    officialUrl: "https://www.mha.gov.in/sites/default/files/250883_english_01042024.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Bharatiya%20Nyaya%20Sanhita%202023%20Section%2074"
  },
  {
    id: "bns-2023-sec-75-78",
    title: "Bharatiya Nyaya Sanhita, 2023 - Sections 75 & 78 (IPC 354A & 354D)",
    actName: "Bharatiya Nyaya Sanhita, 2023 (BNS) / IPC",
    section: "BNS Section 75 & 78 / IPC Section 354A & 354D",
    sectionTitle: "Sexual Harassment & Physical / Online Cyber Stalking",
    category: "Women Safety & Rights",
    categorySlug: "women",
    tags: ["sexual harassment", "stalking", "cyber stalking", "unwanted calls", "instagram stalking", "following", "lewd comments", "bns 75", "bns 78", "ipc 354a", "ipc 354d"],
    summary: "Criminalizes physical stalking, phone harassment, social media stalking, and demanding sexual favors with up to 3 to 5 years imprisonment.",
    whatIsTheLaw:
      "Section 75 of BNS (IPC 354A) punishes sexual harassment: unwelcome physical contact, demand or request for sexual favors, showing pornography against a woman's will, or making sexually coloured remarks (punishable up to 3 years imprisonment). Section 78 of BNS (IPC 354D) punishes Stalking: following a woman, repeatedly contacting or attempting to contact her despite clear disinterest, or monitoring a woman's internet use, email, or social media activity (punishable up to 3 years for 1st offense, and 5 years for repeat offense).",
    whyItApplies: {
      purpose: "To protect women from predatory surveillance, relentless pursuit, and digital harassment that destroys mental peace and freedom of movement.",
      triggeringConditions: [
        "A person follows you to work, college, or home despite being told to stop.",
        "Someone continuously calls from unknown numbers, sends unwanted WhatsApp messages, or creates fake social media profiles to monitor you.",
        "A senior or peer demands sexual favors in return for grades, appraisal, or job benefits."
      ],
      whoIsProtected: ["Any woman subjected to unwanted physical or digital pursuit."],
      guaranteedRights: [
        "Right to privacy and freedom from fear.",
        "Right to have police seize perpetrator's digital devices and issue restraining orders.",
        "Right to anonymity during trial."
      ]
    },
    whereAndHowToApply: {
      forumName: "Cyber Crime Police Station / Local Police Station / cybercrime.gov.in",
      forumType: "Criminal Law Enforcement & Cyber Wing",
      jurisdictionRules: "Online filing available 24/7 on National Cyber Crime Portal.",
      helpline: "National Cyber Helpline: 1930 / Women Helpline: 1091",
      portalUrl: "https://cybercrime.gov.in",
      procedureSteps: [
        "Step 1: Preserve all evidence — do not delete WhatsApp chats, call logs, Instagram DMs, or emails. Take full screenshots showing dates and timestamps.",
        "Step 2: Lodge a complaint on the National Cyber Crime Reporting Portal (cybercrime.gov.in) under 'Report Crime Related to Women/Child'.",
        "Step 3: Alternatively, visit your local police station and submit a written complaint citing Section 75 & Section 78 BNS.",
        "Step 4: Police will trace the IP address/phone location, summon the stalker, and register criminal charges."
      ],
      requiredDocuments: [
        "Screenshots of messages, call logs, emails, and social media handles",
        "Details of dates, times, and places of following/contact",
        "Copy of warning message showing you explicitly asked them to stop"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Immediate police intervention and bail cancellation if stalker approaches victim.",
          "Takedown of fake accounts and defamatory content via Cyber Cell."
        ],
        penaltyOnOppositeParty: "Section 75: Imprisonment up to 3 years + Fine. Section 78 (Stalking): Up to 3 years imprisonment for 1st conviction; up to 5 years rigorous imprisonment (Non-Bailable) for repeat offenders."
      }
    },
    realWorldExample: {
      scenario: "An ex-colleague whom Meera rejected started following her daily from her metro station and sent dozens of emails from fake accounts threatening to ruin her reputation.",
      howLawHelped: "Meera lodged a report citing BNS Section 78. Police traced the IP address to the colleague's computer, seized his laptop, and arrested him. The court granted Meera an emergency protection order forbidding him within 500 meters."
    },
    bareActText:
      "Section 78(1) of Bharatiya Nyaya Sanhita, 2023: Any man who— (i) follows a woman and contacts, or attempts to contact such woman to foster personal interaction repeatedly despite a clear indication of disinterest by such woman; or (ii) monitors the use by a woman of the internet, email or any other form of electronic communication, commits the offence of stalking.",
    classification: "Cognizable | Bailable on 1st offence, Non-Bailable on repeat offence",
    punishment: "1st Conviction: Up to 3 years + Fine. 2nd Conviction: Up to 5 years + Fine",
    trialCourt: "Judicial Magistrate First Class",
    officialSource: "Ministry of Home Affairs",
    officialUrl: "https://www.mha.gov.in/sites/default/files/250883_english_01042024.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Bharatiya%20Nyaya%20Sanhita%202023%20Section%2078"
  },
  {
    id: "posh-act-2013-sec-4-9",
    title: "Sexual Harassment of Women at Workplace (POSH) Act, 2013",
    actName: "Sexual Harassment of Women at Workplace (POSH) Act, 2013",
    section: "Sections 4, 9, 11 & 26",
    sectionTitle: "Mandatory Internal Committee (ICC), 90-Day Inquiry & Employer Fines",
    category: "Women Safety & Rights",
    categorySlug: "women",
    tags: ["posh", "workplace harassment", "icc", "internal complaints committee", "corporate", "office harassment", "inappropriate remarks", "appraisal threat", "boss harassment", "local committee"],
    summary: "Mandates an Internal Committee in every company with 10+ employees, guarantees 3-month paid leave during inquiry, and cancels company license for non-compliance.",
    whatIsTheLaw:
      "The POSH Act 2013 makes workplace sexual harassment a violation of a woman's fundamental right to equality and life. Under Section 4, every employer with 10 or more employees MUST constitute an Internal Complaints Committee (ICC) headed by a senior woman employee and including an independent external NGO member. Under Section 9, an aggrieved woman can file a written complaint to the ICC within 3 months of the incident. Section 11 empowers the ICC with civil court powers to summon witnesses and discover documents. Crucially, under Section 12, the victim can seek interim relief including up to 3 months paid leave (over and above regular leaves) and transfer of the respondent.",
    whyItApplies: {
      purpose: "To provide a safe, respectful, and dignified work environment free from sexual extortion, lewd conduct, and hostile work conditions.",
      triggeringConditions: [
        "A manager, colleague, client, or vendor touched you inappropriately, passed lewd comments, or sent sexual jokes/messages.",
        "Your promotion, salary increment, or project assignment was conditioned on granting sexual favors (Quid Pro Quo harassment).",
        "Your employer fails to take action or dismisses your complaints."
      ],
      whoIsProtected: [
        "Every woman working in or visiting any workplace — permanent, temporary, intern, consultant, contract staff, or domestic worker."
      ],
      guaranteedRights: [
        "Right to absolute confidentiality — Section 16 strictly bans publishing the victim's name or identity.",
        "Right to 3 months paid leave during the inquiry process.",
        "Protection from retaliation, wrongful dismissal, or hostile appraisal."
      ]
    },
    whereAndHowToApply: {
      forumName: "Internal Complaints Committee (ICC) / Local Committee (LC) for unorganized sector",
      forumType: "Statutory Quasi-Judicial Workplace Committee",
      jurisdictionRules: "For establishments with 10+ staff: ICC. For establishments with <10 staff or complaints against employer himself: District Local Committee (LC).",
      helpline: "Ministry of Women & Child Development SHe-Box Portal / 1091",
      portalUrl: "https://shebox.wcd.gov.in",
      procedureSteps: [
        "Step 1: Write a detailed complaint mentioning dates, places, exact statements/acts of the harasser, and list of witnesses.",
        "Step 2: Submit 6 copies of the complaint to the Presiding Officer of the Internal Committee (or via official POSH email ID) within 3 months.",
        "Step 3: Alternatively, file directly on the Central Government SHe-Box portal (shebox.wcd.gov.in) which routes the complaint to the district collector.",
        "Step 4: The ICC sends a copy to the respondent within 7 days, conducts an inquiry completed within 90 days, and submits the final report within 10 days.",
        "Step 5: Employer must implement recommendations (termination of employment, deduction of salary for compensation) within 60 days."
      ],
      requiredDocuments: [
        "Written signed complaint petition",
        "Email threads, Slack/Teams chats, SMS, WhatsApp messages, or call logs",
        "Names and designations of colleagues who witnessed the behavior"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Transfer of the respondent or complainant to a different department/branch.",
          "Payment of financial compensation deducted directly from respondent's salary.",
          "Up to 3 months additional paid leave."
        ],
        penaltyOnOppositeParty: "Termination of harasser's employment. For companies failing to maintain an ICC: fine of ₹50,000 for 1st violation; cancellation of business license for repeat non-compliance."
      }
    },
    realWorldExample: {
      scenario: "Kavitha was told by her team lead in a tech startup that her probation confirmation depended on her accompanying him on weekend personal dinners.",
      howLawHelped: "Kavitha filed a complaint with the ICC under Section 9 of the POSH Act. The ICC conducted an inquiry, found the team lead guilty of quid pro quo harassment, recommended his immediate termination, and awarded Kavitha ₹1.5 Lakhs compensation."
    },
    bareActText:
      "Section 4(1) of POSH Act, 2013: Every employer of a workplace shall, by an order in writing, constitute a Committee to be known as the 'Internal Complaints Committee'... Section 9(1): Any aggrieved woman may make, in writing, a complaint of sexual harassment at workplace to the Internal Committee... within a period of three months from the date of incident.",
    classification: "Special Statutory Protective Law | Quasi-Judicial Committee",
    trialCourt: "Internal Committee / Industrial Tribunal / Labour Court",
    officialSource: "Ministry of Women and Child Development",
    officialUrl: "https://wcd.nic.in/act/sexual-harassment-women-workplace-prevention-prohibition-and-redressal-act-2013",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Sexual%20Harassment%20of%20Women%20at%20Workplace%20Act%202013"
  },
  {
    id: "maternity-benefit-act-1961",
    title: "Maternity Benefit Act, 1961 (Amended 2017)",
    actName: "Maternity Benefit Act, 1961",
    section: "Sections 5, 11A & 12",
    sectionTitle: "26 Weeks Paid Maternity Leave & Absolute Ban on Dismissal",
    category: "Women Safety & Rights",
    categorySlug: "women",
    tags: ["maternity leave", "pregnant employee", "firing pregnant woman", "26 weeks paid leave", "creche facility", "work from home", "labour rights", "salary during pregnancy"],
    summary: "Guarantees 26 weeks fully paid maternity leave and makes it a criminal offense to fire or penalize a woman employee due to pregnancy.",
    whatIsTheLaw:
      "The Maternity Benefit (Amendment) Act mandates 26 weeks (6 months) of fully paid maternity leave for female employees in all factories, mines, plantations, shops, and commercial establishments with 10 or more employees (up to 2 surviving children). Under Section 12, it is strictly unlawful for an employer to discharge, dismiss, or reduce the salary of a woman at any time during her pregnancy or maternity leave. Section 11A mandates that establishments with 50 or more employees must provide a mandatory Creche facility within 500 meters and permit the mother 4 daily nursing visits.",
    whyItApplies: {
      purpose: "To protect the biological and economic security of working women, preventing discriminatory termination by employers.",
      triggeringConditions: [
        "You worked with your employer for at least 80 days in the 12 months preceding your expected delivery date.",
        "Your employer denied 26 weeks paid maternity leave or offered only unpaid leave.",
        "Your employer issued a termination notice, withheld appraisal, or demoted you after you disclosed your pregnancy."
      ],
      whoIsProtected: [
        "All working women in private companies, IT/software firms, shops, NGOs, hospitals, and factories."
      ],
      guaranteedRights: [
        "26 weeks of full wages based on average daily wage.",
        "Medical bonus of ₹3,500 if pre-natal confinement care is not provided free by employer.",
        "Option to work from home mutually agreed after 26 weeks."
      ]
    },
    whereAndHowToApply: {
      forumName: "Labour Court / Inspector under Maternity Benefit Act / samadhan.labour.gov.in",
      forumType: "Statutory Labour Enforcement",
      jurisdictionRules: "Filing at the office of Deputy Commissioner of Labour in your district.",
      helpline: "National Shram Suvidha Helpline: 1800-180-1111",
      portalUrl: "https://samadhan.labour.gov.in",
      procedureSteps: [
        "Step 1: Give written notice of pregnancy and expected delivery date to your employer under Section 6.",
        "Step 2: If employer fails to disburse wages or issues termination notice, immediately file a complaint with the Inspector of Factories / Labour Officer.",
        "Step 3: Register grievance online on the Ministry of Labour portal (samadhan.labour.gov.in).",
        "Step 4: The Labour Inspector conducts an inquiry and orders recovery of full back wages + penalty on the employer."
      ],
      requiredDocuments: [
        "Employment contract / Offer letter & pay slips",
        "Medical Certificate from registered practitioner confirming pregnancy and expected delivery",
        "Copy of written maternity intimation notice sent to employer"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Immediate reinstatement with full seniority and continuous service benefit.",
          "Payment of all 26 weeks back wages with interest."
        ],
        penaltyOnOppositeParty: "Section 21 prescribes imprisonment for a minimum term of 3 months extending up to 1 year + fine for employer discharging pregnant employee."
      }
    },
    realWorldExample: {
      scenario: "Archana, a senior software engineer, informed HR that she was 5 months pregnant. Two weeks later, the company issued her a 'performance-based termination' notice.",
      howLawHelped: "Archana challenged the termination under Section 12 of the Maternity Benefit Act before the Labour Commissioner. The Commissioner held the termination null and void, ordered full payment of 26 weeks maternity wages, and issued a show-cause notice to the company."
    },
    bareActText:
      "Section 12(1) of Maternity Benefit Act, 1961: When a woman absents herself from work in accordance with the provisions of this Act, it shall be unlawful for her employer to discharge or dismiss her during or on account of such absence, or to give notice of discharge or dismissal on such a day that the notice will expire during such absence.",
    classification: "Protective Labour Legislation | Cognizable Offence",
    trialCourt: "Judicial Magistrate / Labour Court",
    officialSource: "Ministry of Labour and Employment",
    officialUrl: "https://labour.gov.in/sites/default/files/TheMaternityBenefitAct1961.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Maternity%20Benefit%20Act%201961"
  },
  {
    id: "bnss-2023-women-arrest-rights",
    title: "BNSS 2023 Section 35(7) / CrPC 46(4) & Section 176",
    actName: "Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS) / CrPC",
    section: "BNSS Section 35(7) & Section 176 / CrPC 46(4) & 160",
    sectionTitle: "Absolute Ban on Arrest of Women After Sunset / Examination at Residence Only",
    category: "Women Safety & Rights",
    categorySlug: "women",
    tags: ["police arrest", "sunset to sunrise", "women arrest rules", "female police officer", "police questioning", "zero fir", "crpc 46", "bnss 35"],
    summary: "Prohibits police from arresting any woman between sunset and sunrise without prior written order from a Judicial Magistrate, and mandates presence of female police.",
    whatIsTheLaw:
      "Section 35(7) of BNSS 2023 (formerly CrPC 46(4)) establishes an unconditional legal protection: No woman shall be arrested after sunset and before sunrise. Even in exceptional circumstances where immediate arrest is unavoidable, the arrest can ONLY be made by a female police officer after obtaining prior written permission from the Judicial Magistrate First Class having jurisdiction. Under Section 176 BNSS (CrPC 160), no woman can be summoned to a police station for interrogation; police must examine her at her place of residence in the presence of parents or guardians. Furthermore, every woman has the right to file a 'Zero FIR' at any police station across India without being turned away for lack of jurisdiction.",
    whyItApplies: {
      purpose: "To eliminate custodial harassment, intimidation, and illegal detention of women during nighttime.",
      triggeringConditions: [
        "Police officers arrived at your house after 6:00 PM (sunset) and attempted to take you to the police station.",
        "Male police officers attempted to physically touch, search, or arrest a woman without a female officer present.",
        "Police summoned a woman or female witness to the police station for questioning instead of visiting her residence."
      ],
      whoIsProtected: ["Every female citizen accused of an offence or summoned as a witness."],
      guaranteedRights: [
        "Right to refuse to accompany police to station after sunset.",
        "Right to be searched only by a female officer with strict regard to decency (Section 31 BNSS).",
        "Right to immediate free legal representation and call to family before any questioning."
      ]
    },
    whereAndHowToApply: {
      forumName: "Chief Judicial Magistrate / State Human Rights Commission (SHRC) / High Court",
      forumType: "Judicial Oversight & Human Rights Commission",
      jurisdictionRules: "Applicable across all police stations and investigative agencies across India.",
      helpline: "National Human Rights Commission: 14433 / Police Complaints Authority",
      portalUrl: "https://nhrc.nic.in",
      procedureSteps: [
        "Step 1: If police attempt nighttime arrest, firmly cite Section 35(7) BNSS and demand to see the Magistrate's written permission and presence of female officer.",
        "Step 2: Dial 112 immediately and inform the control room that police are attempting an illegal nighttime arrest.",
        "Step 3: If unlawfully detained, file an immediate Habeas Corpus petition before the High Court or a petition before the Judicial Magistrate under Section 190 BNSS.",
        "Step 4: Lodge a formal complaint with the Police Complaints Authority (PCA) and State Human Rights Commission demanding suspension and prosecution of errant officers."
      ],
      requiredDocuments: [
        "Audio/video recording of police arrival time or CCTV footage",
        "GD (General Diary) entry copy from police station",
        "Written complaint detailing police misconduct"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Immediate release from unlawful custody.",
          "Substantial monetary compensation for violation of Article 21 fundamental rights."
        ],
        penaltyOnOppositeParty: "Police officers making illegal nighttime arrest face departmental suspension, contempt of court proceedings, and criminal charges under BNS Section 199 (Public servant disobeying law)."
      }
    },
    realWorldExample: {
      scenario: "At 8:30 PM, two male sub-inspectors arrived at Radhika's home demanding she accompany them to the police station regarding a property dispute case filed by her uncle.",
      howLawHelped: "Radhika's brother cited BNSS Section 35(7) and refused entry, stating that questioning must occur at residence during daylight by a female officer. When police threatened force, they called 112 and informed the ACP. The ACP ordered the officers to withdraw immediately."
    },
    bareActText:
      "Section 35(7) of Bharatiya Nagarik Suraksha Sanhita, 2023: Save in exceptional circumstances, no woman shall be arrested after sunset and before sunrise, and where such exceptional circumstances exist, the woman police officer shall, by making a written report, obtain the prior permission of the Judicial Magistrate of the first class within whose local jurisdiction the offence is committed or the arrest is to be made.",
    classification: "Constitutional & Criminal Procedural Protection | Mandatory Statutory Injunction",
    trialCourt: "Judicial Magistrate / High Court",
    officialSource: "Ministry of Home Affairs",
    officialUrl: "https://www.mha.gov.in/sites/default/files/250882_english_01042024.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=CrPC%20Section%2046%20arrest%20of%20woman"
  },

  // ==========================================
  // 3. DOMESTIC VIOLENCE (domestic)
  // ==========================================
  {
    id: "pwdva-2005-sec-3-12",
    title: "Protection of Women from Domestic Violence Act, 2005 - Section 3 & 12",
    actName: "Protection of Women from Domestic Violence Act, 2005",
    section: "Section 3 & Section 12",
    sectionTitle: "Comprehensive Domestic Violence Definition & Direct Application to Magistrate",
    category: "Domestic Violence",
    categorySlug: "domestic",
    tags: ["domestic violence", "husband beating", "verbal abuse", "emotional abuse", "economic abuse", "dowry harassment", "in-laws abuse", "magistrate petition", "pwdva 12", "pwdva 3"],
    summary: "Recognizes physical, sexual, verbal, emotional, and economic abuse in domestic relationships, enabling direct filing to Magistrate for urgent protective orders.",
    whatIsTheLaw:
      "The PWDVA 2005 is a revolutionary civil protection enactment. Under Section 3, 'Domestic Violence' is broadly defined to include: 1) Physical abuse (bodily harm, slapping, beating); 2) Sexual abuse; 3) Verbal and emotional abuse (insults, humiliation, name-calling, repeated insults for not having a male child); and 4) Economic abuse (denial of food, shelter, clothes, medical funds, or forcing the woman out of the house). Under Section 12, an aggrieved woman, Protection Officer, or Service Provider can directly apply to the Judicial Magistrate seeking immediate interim protection orders, residence orders, and financial maintenance.",
    whyItApplies: {
      purpose: "To provide emergency civil relief to women in shared households without requiring long criminal trials or divorce proceedings.",
      triggeringConditions: [
        "Your husband or his relatives physically assaulted you or threatened physical harm.",
        "Your spouse or in-laws emotionally abuse, humiliate, or insult your character.",
        "You were denied financial support for daily household expenses, medical needs, or child schooling (economic abuse).",
        "Your in-laws are threatening to throw you out of the matrimonial home."
      ],
      whoIsProtected: [
        "Any woman who has lived in a shared household with the respondent (wives, live-in partners, mothers, sisters, daughters-in-law)."
      ],
      guaranteedRights: [
        "Right to secure interim protection orders within 3 days of application (Section 12(4)).",
        "Right to free legal aid through DLSA (Section 9).",
        "Right to safe shelter homes and medical treatment."
      ]
    },
    whereAndHowToApply: {
      forumName: "Judicial Magistrate Court / District Protection Officer (DSWO) / DLSA",
      forumType: "Magistrate Court & Social Welfare Department",
      jurisdictionRules: "Can be filed where the woman temporarily or permanently resides, or where respondent resides, or where violence occurred.",
      helpline: "Women Helpline: 181 (Toll-Free 24/7) / 112 Emergency",
      portalUrl: "https://wcd.nic.in",
      procedureSteps: [
        "Step 1: Contact your District Protection Officer (located in the District Social Welfare Office / Collectorate) or call 181.",
        "Step 2: The Protection Officer prepares a 'Domestic Incident Report' (DIR) in prescribed Form I.",
        "Step 3: File an application under Section 12 before the Judicial Magistrate with the DIR attached. (A free DLSA lawyer can be assigned).",
        "Step 4: The Magistrate holds the first hearing within 3 days and can grant ex-parte emergency orders immediately."
      ],
      requiredDocuments: [
        "Domestic Incident Report (DIR) prepared by Protection Officer",
        "Photographs of injuries / Hospital medical treatment certificates",
        "Proof of residence in shared household (Marriage certificate, Aadhaar, joint bills)",
        "Details of husband's income/salary slips (for maintenance calculations)"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Emergency Protection Orders restraining abuser from entering residence or workplace.",
          "Residence orders preventing eviction from matrimonial home.",
          "Monthly monetary maintenance for food, rent, clothes, and children's education."
        ],
        penaltyOnOppositeParty: "Breach of any protection order is a cognizable criminal offense under Section 31 punishable with 1 year imprisonment and ₹20,000 fine."
      }
    },
    realWorldExample: {
      scenario: "Sunita was subjected to continuous verbal insults and physical slaps by her husband and mother-in-law, who demanded ₹5 Lakhs from her parents and locked her out of the bedroom.",
      howLawHelped: "Sunita contacted the District Protection Officer (DSWO), who prepared a DIR. The Magistrate passed an ex-parte Protection Order under Section 18 forbidding the husband from touching her and granted an interim monthly maintenance of ₹18,000."
    },
    bareActText:
      "Section 3 of PWDVA, 2005: Any act, omission or commission or conduct of the respondent shall constitute domestic violence if it— (a) harms or injures or endangers the health, safety, life, limb or well-being, whether mental or physical, of the aggrieved person... Section 12(1): An aggrieved person or a Protection Officer or any other person on behalf of the aggrieved person may present an application to the Magistrate seeking one or more reliefs under this Act.",
    classification: "Civil Protective Statute with Criminal Enforcement Mechanisms",
    trialCourt: "Judicial Magistrate First Class / Metropolitan Magistrate",
    officialSource: "Ministry of Women and Child Development",
    officialUrl: "https://wcd.nic.in/act/protection-women-domestic-violence-act-2005",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Protection%20of%20Women%20from%20Domestic%20Violence%20Act%202005"
  },
  {
    id: "pwdva-2005-sec-17-19",
    title: "PWDVA 2005 - Section 17 & 19 (Right to Reside in Shared Household)",
    actName: "Protection of Women from Domestic Violence Act, 2005",
    section: "Section 17 & Section 19",
    sectionTitle: "Right to Reside in Shared Household & Injunction Against Forced Eviction",
    category: "Domestic Violence",
    categorySlug: "domestic",
    tags: ["matrimonial home", "shared household", "thrown out of house", "residence order", "husband evicting wife", "alternative accommodation", "pwdva 17", "pwdva 19"],
    summary: "Guarantees every woman the absolute legal right to live in the matrimonial home; husband cannot throw her out or cut electricity/water.",
    whatIsTheLaw:
      "Section 17 guarantees every woman in a domestic relationship the fundamental right to reside in the 'Shared Household', regardless of whether she has any legal ownership or title in the property. The husband or in-laws CANNOT evict, throw out, or lock her out of the home except through due process of law. Under Section 19, the Magistrate can pass a 'Residence Order': 1) Restraining the abuser from dispossessing or evicting the woman; 2) Ordering the abuser to remove himself from the shared household; 3) Restraining respondent from selling or mortgaging the house; or 4) Ordering respondent to pay rent for an equivalent alternative accommodation matching the couple's lifestyle.",
    whyItApplies: {
      purpose: "To prevent women and children from being rendered homeless upon raising their voice against abuse.",
      triggeringConditions: [
        "Your husband or in-laws locked you out of the house, changed locks, or packed your belongings.",
        "They cut off water, electricity, or cooking gas to force you to leave.",
        "The husband is secretly attempting to sell or surrender the rented matrimonial apartment to displace you."
      ],
      whoIsProtected: [
        "Every woman who is or was living in the shared household (Supreme Court Satish Chander Ahuja v. Sneha Ahuja landmark verdict)."
      ],
      guaranteedRights: [
        "Right to stay in the matrimonial house undisturbed.",
        "Right to have local police assist in breaking locks and restoring possession.",
        "Right to alternative rent paid monthly by husband if shared living is unsafe."
      ]
    },
    whereAndHowToApply: {
      forumName: "Judicial Magistrate Court / Protection Officer",
      forumType: "Magistrate Court (Civil Injunction Order)",
      jurisdictionRules: "Filed in local Magistrate Court having territorial jurisdiction over the residence.",
      helpline: "181 / 112",
      portalUrl: "https://wcd.nic.in",
      procedureSteps: [
        "Step 1: If locked out, call 112 immediately and inform the police control room of illegal dispossession.",
        "Step 2: File an urgent interlocutory application under Section 19 of PWDVA 2005 before the Magistrate.",
        "Step 3: Pray for an ex-parte Residence Order directing police to escort you back into the house.",
        "Step 4: The Magistrate directs the local Station House Officer (SHO) to ensure safe re-entry and compliance."
      ],
      requiredDocuments: [
        "Aadhaar card / Voter ID showing matrimonial home address",
        "Utility bills / Gas cylinder receipts / Bank passbook showing residence",
        "Marriage photographs and certificate"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Restoration of possession of the shared household with police assistance.",
          "Injunction restraining respondents from entering the woman's portion of the house.",
          "Mandatory monthly rent allowance if staying in separate rented house."
        ],
        penaltyOnOppositeParty: "Disobedience of Section 19 residence order triggers immediate arrest under Section 31 (1 year jail + non-bailable warrant)."
      }
    },
    realWorldExample: {
      scenario: "While Shalini was at her parent's home for Diwali, her husband changed the flat's door locks, refused her entry with her 3-year-old child, and told her to go to court.",
      howLawHelped: "Shalini filed under Section 19. Within 48 hours, the Magistrate issued an urgent Residence Order directing the local SHO to accompany Shalini, break the new locks if necessary, and restore her full access to the flat."
    },
    bareActText:
      "Section 17(1) of PWDVA, 2005: Notwithstanding anything contained in any other law for the time being in force, every woman in a domestic relationship shall have the right to reside in the shared household, whether or not she has any right, title or beneficial interest in the same. (2) The aggrieved person shall not be evicted or excluded from the shared household or any part of it by the respondent save in accordance with the procedure established by law.",
    classification: "Civil Statutory Injunction with Police Enforcement",
    trialCourt: "Judicial Magistrate First Class",
    officialSource: "Ministry of Women and Child Development",
    officialUrl: "https://wcd.nic.in/act/protection-women-domestic-violence-act-2005",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Protection%20of%20Women%20from%20Domestic%20Violence%20Act%20Section%2017"
  },
  {
    id: "bns-2023-sec-85-86",
    title: "Bharatiya Nyaya Sanhita, 2023 - Sections 85 & 86 (IPC 498A)",
    actName: "Bharatiya Nyaya Sanhita, 2023 (BNS) / IPC",
    section: "BNS Section 85 & 86 / IPC Section 498A",
    sectionTitle: "Cruelty by Husband or Relatives of Husband & Dowry Harassment",
    category: "Domestic Violence",
    categorySlug: "domestic",
    tags: ["cruelty", "dowry", "498a", "bns 85", "bns 86", "harassment by in-laws", "mental torture", "husband cruelty", "unlawful dowry demand"],
    summary: "Punishes cruelty, mental torture, or harassment for dowry by husband or his relatives with up to 3 years rigorous imprisonment.",
    whatIsTheLaw:
      "Sections 85 & 86 of the Bharatiya Nyaya Sanhita, 2023 (formerly Section 498A IPC) penalize cruelty against a married woman. Cruelty is legally defined as: 1) Any willful conduct likely to drive the woman to commit suicide or cause grave injury or danger to her life, limb, or physical or mental health; or 2) Harassment of the woman where such harassment is with a view to coercing her or any person related to her to meet any unlawful demand for any property or valuable security (dowry). The offence is Cognizable and Non-Bailable.",
    whyItApplies: {
      purpose: "To criminally deter torture and harassment of women in their matrimonial homes, particularly coercive dowry demands.",
      triggeringConditions: [
        "Your husband or his parents demand gold, cash, vehicle, or property from your family.",
        "You are subjected to physical assaults, starvation, or locked in rooms.",
        "Persistent verbal insults and mental harassment regarding dowry or financial status."
      ],
      whoIsProtected: ["A lawfully married woman (or woman in a de facto marriage)."],
      guaranteedRights: [
        "Mandatory police investigation.",
        "Protection of Stridhan (all jewelry and gifts given to the woman belong solely to her).",
        "Zero FIR filing right anywhere in India."
      ]
    },
    whereAndHowToApply: {
      forumName: "All-Women Police Station (AWPS) / Judicial Magistrate Court",
      forumType: "Criminal Law Enforcement",
      jurisdictionRules: "Filing permitted where the incident took place or where the woman currently resides with her parents (Rupali Devi v. State of UP Supreme Court ruling).",
      helpline: "112 / 1091 / National Commission for Women (NCW) 7827170170",
      portalUrl: "https://ncw.nic.in",
      procedureSteps: [
        "Step 1: Write a chronological account of marriage, dowry demands made, and specific instances of physical or mental cruelty.",
        "Step 2: Submit the complaint to the nearest All-Women Police Station or Women Protection Cell.",
        "Step 3: Police will conduct mandatory counseling/conciliation. If counseling fails, an FIR under BNS Section 85/86 is registered.",
        "Step 4: File application for recovery of all Stridhan articles (jewelry, clothes, household items)."
      ],
      requiredDocuments: [
        "Marriage registration certificate and wedding photographs",
        "List of Stridhan items (jewelry, electronics, cash transfers) with receipts",
        "Medical wound certificates, doctor prescriptions, or psychiatric evaluation reports",
        "Call recordings, WhatsApp messages, or bank statements proving money transfers"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Complete recovery and handover of Stridhan jewelry and assets.",
          "Criminal prosecution of accused persons.",
          "Victim compensation award."
        ],
        penaltyOnOppositeParty: "Rigorous imprisonment for a term up to 3 years and mandatory fine. Cognizable and Non-Bailable."
      }
    },
    realWorldExample: {
      scenario: "After 6 months of marriage, Vinoth's parents demanded an additional ₹10 Lakhs to buy an SUV and began starving and beating Divya when her parents refused.",
      howLawHelped: "Divya escaped to her parents' home and filed an FIR under BNS Section 85/86. Police investigated, seized the jewelry from the bank locker, returned it to Divya, and filed a chargesheet against the husband and in-laws."
    },
    bareActText:
      "Section 85 of Bharatiya Nyaya Sanhita, 2023: Whoever, being the husband or the relative of the husband of a woman, subjects such woman to cruelty shall be punished with imprisonment for a term which may extend to three years and shall also be liable to fine. Section 86: Cruelty means (a) any wilful conduct which is of such a nature as is likely to drive the woman to commit suicide... or (b) harassment of the woman where such harassment is with a view to coercing her or any person related to her to meet any unlawful demand for any property...",
    classification: "Cognizable | Non-Bailable | Triable by Judicial Magistrate 1st Class",
    punishment: "Imprisonment up to 3 years + Fine",
    trialCourt: "Judicial Magistrate First Class",
    officialSource: "Ministry of Home Affairs",
    officialUrl: "https://www.mha.gov.in/sites/default/files/250883_english_01042024.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=IPC%20Section%20498A%20cruelty"
  },
  {
    id: "bnss-2023-sec-144-maintenance",
    title: "BNSS 2023 Section 144 / CrPC Section 125",
    actName: "Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS) / CrPC",
    section: "BNSS Section 144 / CrPC Section 125",
    sectionTitle: "Mandatory Monthly Maintenance for Wife, Children & Dependent Parents",
    category: "Domestic Violence",
    categorySlug: "domestic",
    tags: ["maintenance", "alimony", "monthly expense", "child support", "deserted wife", "husband not giving money", "interim maintenance", "crpc 125", "bnss 144"],
    summary: "Empowers Magistrates to order husbands to pay monthly maintenance to wives, minor children, and dependent parents unable to support themselves.",
    whatIsTheLaw:
      "Section 144 of the BNSS 2023 (formerly Section 125 of CrPC) provides a fast, summary remedy against starvation and vagrancy. Any husband having sufficient means who neglects or refuses to maintain his wife (unable to maintain herself), or his legitimate or illegitimate minor children, can be ordered by a Magistrate to pay a monthly allowance. The Supreme Court (Rajnesh v. Neha guidelines) mandates that interim maintenance MUST be decided within 60 days of filing based on standard income affidavits. Crucially, if the husband fails to pay, the Magistrate can issue an arrest warrant and send him to prison for 1 month for each month's unpaid arrears.",
    whyItApplies: {
      purpose: "To guarantee that abandoned or abused women and children do not fall into destitution while other divorce or civil litigation is pending.",
      triggeringConditions: [
        "Your husband has deserted you or forced you to leave the matrimonial home.",
        "He does not contribute towards food, rent, medical bills, or children's school fees.",
        "You do not possess independent income sufficient to maintain the standard of living enjoyed during marriage."
      ],
      whoIsProtected: [
        "Wife (even if living separately for just cause, e.g. cruelty or second marriage).",
        "Minor legitimate or illegitimate children (whether married or unmarried).",
        "Aged father or mother unable to maintain themselves."
      ],
      guaranteedRights: [
        "Interim maintenance granted within 60 days.",
        "Maintenance calculated in proportion to husband's actual lifestyle and income (typically 20% to 33% of husband's net salary).",
        "Direct salary attachment order to husband's employer if he defaults."
      ]
    },
    whereAndHowToApply: {
      forumName: "Family Court / Judicial Magistrate First Class",
      forumType: "Family Court / Criminal Court",
      jurisdictionRules: "Can be filed where the wife currently resides, or where husband resides, or where they last resided together.",
      helpline: "DLSA Free Legal Aid: 15100",
      portalUrl: "https://nalsa.gov.in",
      procedureSteps: [
        "Step 1: Draft an application under BNSS Section 144 stating marital facts, grounds of abandonment/cruelty, and monthly expenses.",
        "Step 2: File standard Supreme Court Income & Asset Affidavit (disclosing education, bank accounts, living expenses).",
        "Step 3: The court issues summons to the husband to submit his salary slips, IT returns, and bank statements.",
        "Step 4: The Magistrate awards interim monthly maintenance from the date of application.",
        "Step 5: If husband defaults on payment, file Execution Petition under Section 144(3); court issues arrest warrant and attaches salary."
      ],
      requiredDocuments: [
        "Marriage proof (Certificate / photographs)",
        "Birth certificates of minor children and school fee receipts",
        "Bank statements of wife",
        "Proof of husband's employment / company name / salary / property holdings (if available)"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Fixed monthly payment credited directly to wife's bank account on the 5th of every month.",
          "Payment of child school fees, medical insurance, and litigation expenses."
        ],
        penaltyOnOppositeParty: "Failure to pay maintenance: Imprisonment up to 1 month for every breach, or until payment is made, plus attachment and auction of husband's property."
      }
    },
    realWorldExample: {
      scenario: "Ramesh, earning ₹95,000/month as an IT engineer, deserted his wife Anitha and 4-year-old daughter without giving any money for 8 months.",
      howLawHelped: "Anitha filed under BNSS Section 144. The Family Court ordered Ramesh to pay ₹30,000 monthly maintenance (₹18,000 for Anitha and ₹12,000 for child education). When Ramesh delayed, the court attached his bank account and recovered all arrears."
    },
    bareActText:
      "Section 144(1) of Bharatiya Nagarik Suraksha Sanhita, 2023: If any person having sufficient means neglects or refuses to maintain— (a) his wife, unable to maintain herself, or (b) his legitimate or illegitimate child... a Magistrate of the first class may, upon proof of such neglect or refusal, order such person to make a monthly allowance for the maintenance of his wife or such child...",
    classification: "Summary Statutory Welfare Remedy | Civil-Criminal Hybrid",
    trialCourt: "Family Court / Judicial Magistrate First Class",
    officialSource: "Ministry of Home Affairs",
    officialUrl: "https://www.mha.gov.in/sites/default/files/250882_english_01042024.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=CrPC%20Section%20125%20maintenance"
  },

  // ==========================================
  // 4. LABOUR & EMPLOYMENT (labor)
  // ==========================================
  {
    id: "code-on-wages-sec-5-17",
    title: "Code on Wages, 2019 / Payment of Wages Act, 1936",
    actName: "Code on Wages, 2019 / Payment of Wages Act, 1936",
    section: "Sections 5, 14 & 17",
    sectionTitle: "Timely Wage Payment (7th/10th), Double Overtime & 2-Day F&F Settlement",
    category: "Labour & Employment",
    categorySlug: "labor",
    tags: ["salary delay", "unpaid salary", "overtime", "full and final settlement", "f&f", "illegal salary deduction", "labour court", "wage code", "employer not paying"],
    summary: "Requires salary payment before 7th/10th of every month, double rate for overtime, and complete Full & Final settlement within 2 working days.",
    whatIsTheLaw:
      "Under Section 5 of the Code on Wages 2019, every employer MUST pay wages before the expiry of the 7th day (for establishments with <1,000 workers) or 10th day after the wage period. Under Section 14, if an employee works beyond standard 8/9 hours, the employer MUST pay overtime at DOUBLE the ordinary rate of wages. Crucially, Section 17 establishes that where an employee is removed, dismissed, retrenched, or resigns from service, the employer MUST disburse all Full and Final (F&F) settlement wages within 2 WORKING DAYS of the last working day. Sections 7-14 strictly prohibit unauthorized salary deductions.",
    whyItApplies: {
      purpose: "To eliminate corporate exploitation where companies withhold earned salaries, delay final settlements for months, or force unpaid overtime.",
      triggeringConditions: [
        "Your employer has not credited your salary for 1 or more months.",
        "You resigned and completed notice period, but the company has not released your F&F settlement after 2 working days.",
        "Your company forced you to work 12-14 hours without double overtime pay.",
        "The company deducted salary arbitrarily without statutory authorization."
      ],
      whoIsProtected: [
        "All employees, IT workers, factory laborers, gig workers, clerical staff, and executives."
      ],
      guaranteedRights: [
        "Right to receive salary in bank account by 7th/10th of every month.",
        "Right to 100% F&F settlement within 2 working days.",
        "Right to claim up to 10 times the unpaid amount as compensation from Labour Authority."
      ]
    },
    whereAndHowToApply: {
      forumName: "Labour Commissioner / Authority under Code on Wages / samadhan.labour.gov.in",
      forumType: "Statutory Labour Redressal Authority",
      jurisdictionRules: "Filing in the jurisdiction where the workplace or corporate branch is located.",
      helpline: "National Labour Helpline: 1800-180-1111 / State Labour Commissioner",
      portalUrl: "https://samadhan.labour.gov.in",
      procedureSteps: [
        "Step 1: Send a formal Demand Notice to HR and Managing Director citing Section 17 of Code on Wages, demanding settlement within 7 days.",
        "Step 2: If unpaid, register an industrial grievance on the Central SAMADHAN portal (samadhan.labour.gov.in).",
        "Step 3: File a claim application under Section 45 before the Deputy Labour Commissioner.",
        "Step 4: The Labour Authority summons the employer for conciliation. If unresolved, an order for recovery with up to 10x penalty is passed."
      ],
      requiredDocuments: [
        "Appointment letter / Employment agreement",
        "Salary slips / Bank statement showing salary credits",
        "Resignation email & Relieving letter / Last Working Day (LWD) email",
        "Attendance records / Timesheets proving overtime work"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Full release of all pending salary, incentive, bonus, and leave encashment.",
          "Interest at bank lending rate plus compensation up to 10 times the claim amount."
        ],
        penaltyOnOppositeParty: "Section 54 prescribes fines up to ₹50,000 for first violation, and up to ₹1,00,000 or 3 months imprisonment for repeat offenses."
      }
    },
    realWorldExample: {
      scenario: "Vignesh resigned from a private logistics firm after serving 30 days notice. The company withheld his ₹55,000 final salary and said 'F&F takes 90 days as per company policy.'",
      howLawHelped: "Vignesh cited Section 17 of Code on Wages (statutory 2-day mandate overrides private company policy) and lodged a complaint on the SAMADHAN portal. The Labour Officer summoned the company HR, who released the entire ₹55,000 within 24 hours."
    },
    bareActText:
      "Section 17(2) of Code on Wages, 2019: Where an employee is— (a) removed or dismissed from service; or (b) retrenched or has resigned from service, or became unemployed due to closure of the establishment, the wages payable to him shall be paid within two working days of his removal, dismissal, retrenchment or, as the case may be, his resignation.",
    classification: "Mandatory Statutory Labour Enforcement",
    trialCourt: "Labour Court / Deputy Labour Commissioner",
    officialSource: "Ministry of Labour and Employment, Govt of India",
    officialUrl: "https://labour.gov.in/sites/default/files/TheCodeonWages2019.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Code%20on%20Wages%202019%20Section%2017"
  },
  {
    id: "equal-remuneration-sec-3-5-discrimination",
    title: "Equal Remuneration Act, 1973 (Sec 3, 4 & 5) / Code on Wages, 2019 (Sec 3)",
    actName: "Equal Remuneration Act, 1973 / Code on Wages, 2019",
    section: "Section 3, Section 4 & Section 5",
    sectionTitle: "Prohibition of Gender Discrimination in Recruitment, Conditions of Service & Equal Pay",
    category: "Labour & Employment",
    categorySlug: "labor",
    tags: ["gender discrimination", "women employment", "equal remuneration", "recruitment", "late night working hours", "night shift", "female candidate", "section 5", "section 3", "article 14", "article 15", "article 16"],
    summary: "Strictly prohibits employers from discriminating against women during recruitment, promotion, training, or service conditions on grounds of sex or stereotypical assumptions about working hours.",
    whatIsTheLaw:
      "Section 5 of the Equal Remuneration Act, 1973 explicitly prohibits an employer from discriminating against women while recruiting for the same work or work of a similar nature, or in any condition of service subsequent to recruitment such as promotions, training, or transfers. Under Section 3 of the Code on Wages, 2019, there shall be no discrimination in an establishment or any unit thereof among employees on the ground of gender in matters relating to wages or recruitment for the same work. Furthermore, Indian High Courts and the Supreme Court (under Articles 14, 15, and 16 of the Constitution of India) have repeatedly struck down blanket exclusions of qualified women based on assumptions about late-night working hours, holding that employers must provide safe working environments rather than denying women equal employment opportunities.",
    whyItApplies: {
      purpose: "To enforce constitutional equality (Articles 14, 15, and 16) in workplaces and prevent employers from rejecting qualified female candidates based on gender stereotypes or working-hour assumptions.",
      triggeringConditions: [
        "An employer rejected a qualified female candidate in favour of a male candidate solely because of gender.",
        "The employer cited assumptions about late-night working hours or safety to deny a job or promotion to a woman.",
        "Male and female employees performing identical work are paid unequal wages."
      ],
      whoIsProtected: [
        "All female job applicants and employees across public and private establishments."
      ],
      guaranteedRights: [
        "Right to equal opportunity in recruitment without sex discrimination (Sec 5 ERA / Art. 14, 15, 16).",
        "Right to equal pay for equal work or work of a similar nature (Sec 3 Code on Wages / Art. 39(d)).",
        "Right to work night shifts with mandatory employer-provided transport and safety measures (Factories Act Sec 66 judicial guidelines & State Shops/Establishments notifications)."
      ]
    },
    whereAndHowToApply: {
      forumName: "Labour Commissioner / High Court (Art. 226) / National Commission for Women",
      forumType: "Statutory Labour Authority / Constitutional Writ Court",
      jurisdictionRules: "Complaint may be lodged before the Labour Inspector/Commissioner where the establishment operates, or via writ petition in the High Court for public/statutory bodies.",
      helpline: "SAMADHAN Labour Helpline: 14489 / Women Helpline: 181",
      portalUrl: "https://samadhan.labour.gov.in",
      procedureSteps: [
        "Step 1: Preserve interview emails, job advertisement, rejection communication, and qualification records.",
        "Step 2: File a complaint under Section 10 of the Equal Remuneration Act / Code on Wages before the Labour Inspector or Deputy Labour Commissioner via SAMADHAN.",
        "Step 3: For public sector or state-instrumentality employers, file a Writ Petition under Article 226 before the High Court citing Articles 14, 15(1), and 16(2) of the Constitution.",
        "Step 4: File a simultaneous grievance with the National/State Commission for Women (ncwapps.nic.in)."
      ],
      requiredDocuments: [
        "Job posting / recruitment notification and eligibility criteria",
        "Candidate qualification certificates and interview call letters",
        "Written rejection email or communication citing working hours or gender"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Quashing of discriminatory rejection and direction for fair reconsideration or appointment.",
          "Compensation and back wages if discrimination is established in ongoing employment."
        ],
        penaltyOnOppositeParty: "Section 10 of Equal Remuneration Act prescribes fine up to ₹20,000 and/or imprisonment up to 1 year for recruitment discrimination; Code on Wages Sec 54 prescribes fines up to ₹50,000–₹1,00,000."
      }
    },
    realWorldExample: {
      scenario: "A qualified female engineer cleared technical rounds but was rejected in favour of a male applicant because management assumed women could not stay for late-night shifts.",
      howLawHelped: "Citing Articles 14, 15, 16 of the Constitution and Section 5 of the Equal Remuneration Act, courts have consistently held that protective or stereotypical assumptions about night work cannot be used to deny women equal employment opportunities."
    },
    bareActText:
      "Section 5 of Equal Remuneration Act, 1973: On and from the commencement of this Act, no employer shall, while making recruitment for the same work or work of a similar nature, or in any condition of service subsequent to recruitment such as promotions, training or transfer, make any discrimination against women except where the employment of women in such work is prohibited or restricted by or under any law for the time being in force. Code on Wages, 2019 Section 3(1): There shall be no discrimination in an establishment or any unit thereof among employees on the ground of gender in matters relating to wages by the same employer, in respect of the same work or work of a similar nature done by any employee.",
    classification: "Mandatory Statutory & Constitutional Protection",
    trialCourt: "Judicial Magistrate / Labour Commissioner / High Court (Art. 226)",
    officialSource: "Ministry of Labour and Employment, Govt of India",
    officialUrl: "https://labour.gov.in/sites/default/files/TheCodeonWages2019.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Equal%20Remuneration%20Act%201973%20Section%205"
  },
  {
    id: "industrial-disputes-sec-25f",
    title: "Industrial Disputes Act, 1947 - Section 25F & 33C",
    actName: "Industrial Disputes Act, 1947",
    section: "Section 25F & Section 33C",
    sectionTitle: "Retrenchment Compensation (1 Month Notice + 15 Days Salary/Year) & Money Recovery",
    category: "Labour & Employment",
    categorySlug: "labor",
    tags: ["layoff", "illegal termination", "retrenchment", "severance pay", "fired without notice", "recovery of dues", "section 25f", "section 33c"],
    summary: "Makes it illegal to fire an employee who worked 1+ year without 1 month written notice (or pay) and 15 days severance pay for each completed year.",
    whatIsTheLaw:
      "Section 25F of the Industrial Disputes Act mandates strict conditions before an employer can retrench or terminate any employee who has completed 240 days of continuous service: 1) The employee MUST be given 1 month notice in writing indicating reasons for retrenchment, or paid wages in lieu of notice; 2) The employee MUST be paid retrenchment compensation equal to 15 days average pay for every completed year of continuous service; and 3) Notice must be served on the appropriate Government authority. If these conditions are not fulfilled AT THE TIME OF TERMINATION, the termination is void ab initio. Under Section 33C(2), the employee can recover all unpaid wages through the Labour Court.",
    whyItApplies: {
      purpose: "To prevent sudden arbitrary mass layoffs and terminations without financial security and statutory compensation.",
      triggeringConditions: [
        "You completed 1 year or more in your organization and were fired overnight without severance pay.",
        "The company carried out 'layoffs' or 'restructuring' without paying 15 days salary per year of service.",
        "The employer refused to honor notice period pay."
      ],
      whoIsProtected: [
        "All employees (workmen, technical staff, operations, sales) other than managerial heads."
      ],
      guaranteedRights: [
        "Mandatory 15 days severance salary per completed year.",
        "Right to reinstatement with full back wages if Section 25F is violated.",
        "Fast-track recovery of dues through Labour Court recovery certificate (Section 33C)."
      ]
    },
    whereAndHowToApply: {
      forumName: "Labour Court / Industrial Tribunal / Conciliation Officer",
      forumType: "Labour Court (Judicial)",
      jurisdictionRules: "Filing in Labour Court of the district where company is situated.",
      helpline: "Labour Commissioner Helpline: 1800-180-1111",
      portalUrl: "https://samadhan.labour.gov.in",
      procedureSteps: [
        "Step 1: Send a formal written protest letter challenging the retrenchment as illegal under Section 25F.",
        "Step 2: File an Industrial Dispute before the Assistant Labour Commissioner (ALC) for conciliation.",
        "Step 3: If conciliation fails, the ALC sends a failure report to the Labour Court.",
        "Step 4: File Section 33C(2) recovery petition in Labour Court; court issues recovery certificate executable as land revenue arrears."
      ],
      requiredDocuments: [
        "Appointment letter & Confirmation order",
        "Bank statements proving continuous service > 240 days",
        "Termination / Layoff letter",
        "Calculation sheet of 15 days pay per year of service"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Reinstatement to service with 100% full back wages from termination date.",
          "Full retrenchment severance pay + 1 month notice pay + gratuity."
        ],
        penaltyOnOppositeParty: "Section 25U/31 punishes illegal retrenchment with imprisonment up to 6 months and attachment of company assets."
      }
    },
    realWorldExample: {
      scenario: "Manohar worked as a QA engineer in a company for 4 years. Management called him into a room at 4 PM and handed him an immediate termination letter with zero severance pay.",
      howLawHelped: "Manohar challenged the termination under Section 25F. The Labour Court declared the termination illegal for non-payment of retrenchment compensation, ordering the company to pay 4 months back wages plus 60 days severance compensation (15 days x 4 years)."
    },
    bareActText:
      "Section 25F of Industrial Disputes Act, 1947: No workman employed in any industry who has been in continuous service for not less than one year under an employer shall be retrenched by that employer until— (a) the workman has been given one month's notice in writing... (b) the workman has been paid, at the time of retrenchment, compensation which shall be equivalent to fifteen days' average pay for every completed year of continuous service...",
    classification: "Statutory Industrial Protection | Mandatory Condition Precedent",
    trialCourt: "Labour Court / Industrial Tribunal",
    officialSource: "Ministry of Labour and Employment",
    officialUrl: "https://labour.gov.in/sites/default/files/TheIndustrialDisputesAct1947.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Industrial%20Disputes%20Act%20Section%2025F"
  },
  {
    id: "payment-of-gratuity-act-1972",
    title: "Payment of Gratuity Act, 1972 - Section 4",
    actName: "Payment of Gratuity Act, 1972",
    section: "Section 4 & Section 7",
    sectionTitle: "Mandatory Gratuity (15 Days Salary Per Year) After 5 Years Service",
    category: "Labour & Employment",
    categorySlug: "labor",
    tags: ["gratuity", "5 years service", "retirement", "resignation", "gratuity formula", "unpaid gratuity", "controlling authority", "gratuity interest"],
    summary: "Guarantees mandatory tax-free gratuity up to ₹20 Lakhs for any employee completing 5 continuous years, payable within 30 days.",
    whatIsTheLaw:
      "Under Section 4 of the Payment of Gratuity Act 1972, gratuity is a statutory terminal benefit payable to an employee on: a) resignation, b) retirement, c) superannuation, or d) death/disablement (where the 5-year requirement is waived). The employee must have rendered continuous service for not less than 5 years (calculated as 4 years and 240 days under judicial precedent). Gratuity is calculated as: (15 × Last Drawn Basic Salary + DA × Number of Completed Years) ÷ 26. Under Section 7(3), the employer MUST disburse gratuity within 30 days. If delayed, Section 7(3A) mandates compound interest at 10% per annum.",
    whyItApplies: {
      purpose: "To reward employees for long service and ensure lump-sum financial security upon leaving employment.",
      triggeringConditions: [
        "You resigned or retired after completing 5 years of continuous service.",
        "Your employer refused gratuity claiming 'company made losses' or 'you left without full clearance'.",
        "Employer delayed payment beyond 30 days without interest."
      ],
      whoIsProtected: [
        "All employees in any establishment employing 10 or more persons."
      ],
      guaranteedRights: [
        "Statutory right to gratuity cannot be waived by any employment contract.",
        "Cannot be forfeited except for proven moral turpitude or willful damage (Section 4(6)).",
        "Mandatory 10% interest for delayed payment."
      ]
    },
    whereAndHowToApply: {
      forumName: "Controlling Authority under Payment of Gratuity Act / Labour Court",
      forumType: "Statutory Gratuity Authority (Deputy Labour Commissioner)",
      jurisdictionRules: "Jurisdiction where the establishment is located.",
      helpline: "1800-180-1111",
      portalUrl: "https://samadhan.labour.gov.in",
      procedureSteps: [
        "Step 1: Submit Form I (Application for Gratuity) to your employer within 30 days of resignation/retirement.",
        "Step 2: If employer fails to pay within 30 days, file Form N before the Controlling Authority (Deputy Labour Commissioner).",
        "Step 3: The Controlling Authority summons employer, verifies service records, and passes a recovery order.",
        "Step 4: The Collector issues revenue recovery certificate and attaches employer's bank accounts."
      ],
      requiredDocuments: [
        "Copy of Form I submitted to employer with postal/email acknowledgment",
        "Service certificate / Appointment and Relieving letters proving 5+ years",
        "Last drawn salary slip showing Basic Salary and DA"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Full payment of statutory gratuity amount.",
          "Simple/compound interest at 10% p.a. from the 31st day until actual payment."
        ],
        penaltyOnOppositeParty: "Section 9 prescribes imprisonment for a term up to 6 months to 2 years for employer failing to pay gratuity."
      }
    },
    realWorldExample: {
      scenario: "Ravi worked in an educational institution for 6 years. Upon his resignation, the management refused gratuity claiming 'our school trust does not pay gratuity.'",
      howLawHelped: "Ravi filed Form N before the Controlling Authority. The Authority held that educational institutions are governed by the Act, calculated Ravi's gratuity as ₹2,10,000, and ordered the school to pay with 10% interest within 30 days."
    },
    bareActText:
      "Section 4(1) of Payment of Gratuity Act, 1972: Gratuity shall be payable to an employee on the termination of his employment after he has rendered continuous service for not less than five years— (a) on his superannuation, or (b) on his retirement or resignation, or (c) on his death or disablement due to accident or disease: Provided that the completion of continuous service of five years shall not be necessary where the termination of the employment of any employee is due to death or disablement...",
    classification: "Statutory Terminal Benefit | Non-Waivable Social Security",
    trialCourt: "Controlling Authority / Labour Court",
    officialSource: "Ministry of Labour and Employment",
    officialUrl: "https://labour.gov.in/sites/default/files/ThePaymentofGratuityAct1972.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Payment%20of%20Gratuity%20Act%201972%20Section%204"
  },

  // ==========================================
  // 5. CYBER CRIME & DIGITAL RIGHTS (cyber)
  // ==========================================
  {
    id: "it-act-2000-sec-66d",
    title: "Information Technology Act, 2000 - Section 66D",
    actName: "Information Technology Act, 2000",
    section: "Section 66D",
    sectionTitle: "Cheating by Personation Using Computer Resource (Online Fraud & Scams)",
    category: "Cyber Crime",
    categorySlug: "cyber",
    tags: ["cyber crime", "online fraud", "upi scam", "fake caller", "kyc fraud", "part time job scam", "phishing", "impersonation", "bank fraud", "1930 helpline", "it act 66d"],
    summary: "Punishes online financial frauds, fake KYC calls, job scams, and UPI phishing with up to 3 years imprisonment and ₹1 Lakh fine.",
    whatIsTheLaw:
      "Section 66D of the Information Technology Act, 2000 makes it a severe cognizable offense to cheat by personation using any computer resource, communication device, or mobile phone. This covers cyber fraudsters posing as bank managers, police officers, electricity board officials, or customer care agents who dupe citizens into transferring money, scanning fake QR codes, clicking phishing links, or sharing OTPs. It also penalizes online investment scams, part-time job fraud, and fake loan apps.",
    whyItApplies: {
      purpose: "To protect citizens from sophisticated digital impersonation and financial draining through electronic channels.",
      triggeringConditions: [
        "You were duped into sending money via UPI, NetBanking, or card payment to a scammer posing as a bank/service official.",
        "Someone used a fake website or phishing link mimicking your bank or an e-commerce platform.",
        "You fell victim to a 'FedEx parcel scam', 'digital arrest threat', or 'part-time Telegram task scam'."
      ],
      whoIsProtected: ["Every internet and smartphone user in India."],
      guaranteedRights: [
        "Right to Golden Hour fund freeze through the 1930 National Cyber Fraud Helpline.",
        "Zero liability for unauthorized banking transactions under RBI Ombudsman norms if reported within 3 days.",
        "Mandatory FIR registration by Cyber Crime Police."
      ]
    },
    whereAndHowToApply: {
      forumName: "National Cyber Crime Reporting Portal & 1930 Helpline / District Cyber Cell",
      forumType: "Cyber Crime Police & Ministry of Home Affairs",
      jurisdictionRules: "Can be filed online nationwide from any device 24/7.",
      helpline: "National Cyber Fraud Helpline: 1930 (Immediate Golden Hour Freeze)",
      portalUrl: "https://cybercrime.gov.in",
      procedureSteps: [
        "Step 1: Within the first 2 hours ('Golden Hour'), dial 1930 immediately. Provide transaction UTR, debiting bank account, and beneficiary account/UPI ID.",
        "Step 2: The 1930 system triggers the Citizen Financial Cyber Fraud Reporting and Management System (CFCFRMS), freezing the funds at the recipient bank/wallet level before withdrawal.",
        "Step 3: Go to cybercrime.gov.in and complete your formal complaint registration.",
        "Step 4: Contact your bank branch with the Cyber Crime acknowledgement slip to request permanent reversal of frozen funds under court/Magistrate order."
      ],
      requiredDocuments: [
        "Bank account statement highlighting the fraudulent transactions",
        "UPI transaction reference numbers (UTR 12-digit IDs)",
        "Screenshots of WhatsApp/Telegram chats, caller phone numbers, and phishing links"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Lien and freeze on defrauded funds across intermediate mule accounts.",
          "Court release order restoring money back to victim's bank account."
        ],
        penaltyOnOppositeParty: "Imprisonment of either description for a term which may extend to 3 years and fine up to ₹1,00,000. Cognizable and Non-Bailable under BNS 318."
      }
    },
    realWorldExample: {
      scenario: "Suresh received a call from someone claiming his electricity would be disconnected in 2 hours for unpaid bills. Panicking, he clicked a link sent by the caller and lost ₹85,000 from his bank account.",
      howLawHelped: "Suresh dialed 1930 within 40 minutes. The 1930 desk placed an immediate digital hold on the scammer's destination wallet. The entire ₹85,000 was frozen before ATM cash withdrawal and restored to Suresh's account within 3 weeks."
    },
    bareActText:
      "Section 66D of Information Technology Act, 2000: Whoever, by means of any computer resource or communication device cheats by personating, shall be punished with imprisonment of either description for a term which may extend to three years and shall also be liable to fine which may extend to one lakh rupees.",
    classification: "Cognizable | Non-Bailable | Triable by Judicial Magistrate 1st Class",
    punishment: "Imprisonment up to 3 years + Fine up to ₹1,00,000",
    trialCourt: "Judicial Magistrate / Chief Judicial Magistrate",
    officialSource: "Ministry of Electronics and Information Technology (MeitY)",
    officialUrl: "https://www.meity.gov.in/writereaddata/files/itbill2000.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Information%20Technology%20Act%20Section%2066D"
  },
  {
    id: "it-act-2000-sec-66e-67a",
    title: "IT Act, 2000 - Section 66E & 67A",
    actName: "Information Technology Act, 2000",
    section: "Section 66E & Section 67A",
    sectionTitle: "Violation of Privacy (Camera Voyeurism) & Non-Consensual Explicit Images",
    category: "Cyber Crime",
    categorySlug: "cyber",
    tags: ["privacy violation", "hidden camera", "changing room", "leaked photos", "morphed photos", "revenge porn", "sexually explicit content", "it act 66e", "it act 67a"],
    summary: "Mandates up to 3 to 5 years rigorous imprisonment for capturing private photos without consent, hidden camera voyeurism, or transmitting explicit media.",
    whatIsTheLaw:
      "Section 66E of the IT Act punishes violation of bodily privacy: intentionally capturing, publishing, or transmitting images of private area of any person without consent (punishable up to 3 years imprisonment and ₹2 Lakhs fine). Section 67A punishes publishing or transmitting sexually explicit acts or pornographic material in electronic form (including deepfake morphed photos or non-consensual sharing of intimate images), punishable with rigorous imprisonment up to 5 years and ₹10 Lakhs fine on first conviction, and up to 7 years for repeat conviction. Social media platforms must take down such content within 24 hours of notification under IT Rules 2021.",
    whyItApplies: {
      purpose: "To safeguard personal bodily privacy and eliminate non-consensual sharing of intimate images, deepfake morphing, and voyeuristic exploitation.",
      triggeringConditions: [
        "Someone installed a hidden camera in a trial room, hotel room, or restroom.",
        "An ex-partner or blackmailer threatens to circulate private photos or videos.",
        "Your face was morphed into pornographic pictures and uploaded on Telegram, Twitter/X, or adult websites."
      ],
      whoIsProtected: ["Every individual whose bodily privacy or intimate images were violated."],
      guaranteedRights: [
        "Right to immediate emergency takedown of photos within 24 hours (Rule 3(2)(b) IT Rules 2021).",
        "Non-Bailable arrest of perpetrators.",
        "Right to anonymous trial and sealing of records."
      ]
    },
    whereAndHowToApply: {
      forumName: "Cyber Crime Cell / cybercrime.gov.in / StopNCII.org",
      forumType: "Cyber Crime Investigation Wing",
      jurisdictionRules: "National online reporting; fast-track women division.",
      helpline: "National Cyber Helpline: 1930 / Women Helpline: 1091",
      portalUrl: "https://cybercrime.gov.in",
      procedureSteps: [
        "Step 1: Create a hash of intimate images on StopNCII.org (Stop Non-Consensual Intimate Image Abuse) to prevent upload across Meta, TikTok, and participating platforms.",
        "Step 2: Lodge an urgent report on cybercrime.gov.in under 'Report Women/Child Related Crime'. Check the box for emergency takedown.",
        "Step 3: Submit URL links to the Cyber Cell, which issues notices under Section 79(3)(b) IT Act directing intermediaries to delete the content within 24 hours.",
        "Step 4: Police track the uploader via IP logs and register non-bailable FIR under Section 67A."
      ],
      requiredDocuments: [
        "URLs/web links where the media is hosted",
        "Screenshots of blackmail messages, threats, or account handles",
        "Original unedited photo (to prove morphing if deepfake)"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Global removal of content within 24 hours by social media platforms.",
          "Arrest and seizure of perpetrator's mobile phones, hard drives, and cloud storage."
        ],
        penaltyOnOppositeParty: "Section 67A: Rigorous imprisonment up to 5 years + fine up to ₹10 Lakhs (Non-Bailable). Section 66E: Up to 3 years imprisonment + ₹2 Lakhs fine."
      }
    },
    realWorldExample: {
      scenario: "A woman discovered that an acquaintance had secretly recorded her in a trial room and was demanding money on Telegram to delete the video.",
      howLawHelped: "She filed a complaint under Section 66E and 67A on cybercrime.gov.in. The Cyber Police raided the suspect's residence within 12 hours, confiscated his phone and backup drives, and arrested him under non-bailable charges."
    },
    bareActText:
      "Section 66E of Information Technology Act, 2000: Whoever, intentionally or knowingly captures, publishes or transmits the image of a private area of any person without his or her consent, under circumstances violating the privacy of that person, shall be punished with imprisonment which may extend to three years or with fine not exceeding two lakh rupees, or with both... Section 67A: Whoever publishes or transmits or causes to be published or transmitted in the electronic form any material which contains sexually explicit act or conduct shall be punished on first conviction with imprisonment of either description for a term which may extend to five years and with fine which may extend to ten lakh rupees...",
    classification: "Cognizable | Non-Bailable (Sec 67A) | Triable by Court of Session",
    punishment: "Up to 5 years imprisonment + ₹10,000,00 fine (1st conviction)",
    trialCourt: "Sessions Court / Judicial Magistrate First Class",
    officialSource: "Ministry of Electronics and Information Technology",
    officialUrl: "https://www.meity.gov.in/writereaddata/files/itbill2000.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Information%20Technology%20Act%20Section%2067A"
  },

  // ==========================================
  // 6. PROPERTY RIGHTS (property)
  // ==========================================
  {
    id: "hindu-succession-sec-6",
    title: "Hindu Succession Act, 1956 - Section 6 (2005 Amendment)",
    actName: "Hindu Succession Act, 1956",
    section: "Section 6",
    sectionTitle: "Equal Coparcenary Rights for Daughters in Ancestral Property by Birth",
    category: "Property Rights",
    categorySlug: "property",
    tags: ["property", "ancestral property", "daughters right", "equal share", "coparcener", "hindu succession", "land partition", "patta transfer"],
    summary: "Guarantees daughters the exact same coparcenary rights by birth in ancestral property as sons, regardless of when the father died (Vineeta Sharma Supreme Court verdict).",
    whatIsTheLaw:
      "Following the landmark 2005 Amendment to Section 6 of the Hindu Succession Act and the historic Supreme Court three-judge bench ruling in Vineeta Sharma v. Rakesh Sharma (2020), a daughter becomes a coparcener by birth in her own right in the same manner as a son. A daughter has the exact same rights and liabilities in the ancestral coparcenary property as a son. The right is by birth; therefore, it does not matter whether the father was alive or deceased on September 9, 2005. Daughters can demand a formal partition of ancestral agricultural land, residential plots, or ancestral houses and receive an equal share.",
    whyItApplies: {
      purpose: "To end centuries of gender discrimination in inheritance and establish full constitutional equality for daughters.",
      triggeringConditions: [
        "Brothers or relatives partitioned ancestral property and excluded the daughters or sisters.",
        "Your family refuses to give your legal share in grandfather's or father's ancestral land.",
        "Relatives claim that because you are married or received wedding gifts, you have no claim on ancestral property."
      ],
      whoIsProtected: [
        "Every Hindu, Buddhist, Jain, or Sikh daughter (married, unmarried, or widowed)."
      ],
      guaranteedRights: [
        "Equal 1/Nth coparcenary share alongside brothers in ancestral property.",
        "Right to file a Partition Suit in Civil Court.",
        "Right to equal share in agricultural lands without state ceiling exemptions."
      ]
    },
    whereAndHowToApply: {
      forumName: "Civil Court / Sub-Court having jurisdiction over the property",
      forumType: "Civil Judicial Court",
      jurisdictionRules: "Filing in the Civil Court within whose local limits the property is situated.",
      helpline: "DLSA Free Legal Aid: 15100",
      portalUrl: "https://districts.ecourts.gov.in",
      procedureSteps: [
        "Step 1: Obtain certified copies of the Encumbrance Certificate (EC), Patta/Chitta, and family genealogical tree (Legal Heir Certificate) from the Sub-Registrar Office (SRO) / Revenue Taluk Office.",
        "Step 2: Issue a formal Legal Notice for Partition through an advocate (or DLSA free lawyer) to brothers and co-sharers demanding amicable division.",
        "Step 3: If relatives refuse within 15 days, file an Original Suit (OS) for Partition and Separate Possession before the Civil Court.",
        "Step 4: Pray for an interim injunction restraining co-sharers from selling, transferring, or building upon the land during the pendency of the suit."
      ],
      requiredDocuments: [
        "Parent's Death Certificate & Legal Heir Certificate from Tahsildar",
        "Sale deed / Title deeds / Patta documents of the ancestral property",
        "Encumbrance Certificate (EC) for the last 30 years from SRO",
        "Genealogical family tree"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Preliminary decree declaring plaintiff daughter entitled to equal 1/Nth share.",
          "Appointment of Court Advocate Commissioner to measure land and effect physical metes-and-bounds division.",
          "Final decree and separate Patta issuance."
        ],
        penaltyOnOppositeParty: "Any sale or transfer made by brothers without daughter's signature is declared null, void, and non-binding on her share."
      }
    },
    realWorldExample: {
      scenario: "Revathi's father owned 6 acres of ancestral agricultural land in Salem. After his death, her two brothers divided the land among themselves and told Revathi that married daughters get no land.",
      howLawHelped: "Revathi filed a Partition Suit citing Section 6 and the Vineeta Sharma Supreme Court judgment. The Civil Court passed a decree awarding Revathi an equal 2-acre share (1/3rd) and prohibited the brothers from selling any portion."
    },
    bareActText:
      "Section 6(1) of Hindu Succession Act, 1956: On and from the commencement of the Hindu Succession (Amendment) Act, 2005, in a Joint Hindu family governed by the Mitakshara law, the daughter of a coparcener shall— (a) by birth become a coparcener in her own right the same manner as the son; (b) have the same rights in the coparcenary property as she would have had if she had been a son...",
    classification: "Substantive Civil Inheritance Right | Inalienable Coparcenary Status",
    trialCourt: "Civil Court / Sub-Court / District Court",
    officialSource: "Ministry of Law and Justice",
    officialUrl: "https://www.indiacode.nic.in",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Hindu%20Succession%20Act%20Section%206%20Vineeta%20Sharma"
  },
  {
    id: "rera-act-2016-sec-18",
    title: "Real Estate (Regulation and Development) Act, 2016 (RERA) - Section 18",
    actName: "Real Estate (Regulation and Development) Act, 2016 (RERA)",
    section: "Section 18",
    sectionTitle: "Full Refund with Interest or Monthly Delay Penalty for Delayed Flat Possession",
    category: "Property Rights",
    categorySlug: "property",
    tags: ["rera", "flat delay", "builder delay", "property possession", "full refund", "rera interest", "homebuyer rights", "tnrera"],
    summary: "Forces builders who fail to deliver possession on the promised date to refund all money with interest or pay monthly delay compensation.",
    whatIsTheLaw:
      "Under Section 18 of RERA 2016, if a real estate developer/builder fails to complete or give possession of an apartment, plot, or building in accordance with the terms of the agreement for sale by the promised date, the homebuyer has an absolute legal right to: 1) Withdraw from the project and demand a FULL 100% refund of all amounts paid, along with interest at the prescribed rate (SBI highest MCLR + 2%, currently ~10.75% p.a.) from the date of each payment until actual refund; or 2) If the homebuyer does not wish to withdraw, the builder MUST pay monthly interest for every month of delay until possession is handed over.",
    whyItApplies: {
      purpose: "To protect homebuyers from unscrupulous builders who take life savings and delay handover for years without accountability.",
      triggeringConditions: [
        "The handover date in your Builder-Buyer Agreement has passed and the building is unfinished.",
        "The builder demands extra money without delivering occupancy certificate.",
        "The builder unilaterally altered the building layout or flat dimensions."
      ],
      whoIsProtected: [
        "All homebuyers, allottees, and commercial unit buyers in registered real estate projects."
      ],
      guaranteedRights: [
        "Unconditional right to exit the project with full refund + interest.",
        "Right to monthly interest for delays without losing flat ownership.",
        "Immunity from arbitrary builder cancellation."
      ]
    },
    whereAndHowToApply: {
      forumName: "State Real Estate Regulatory Authority (e.g. TNRERA in Tamil Nadu / MahaRERA)",
      forumType: "Statutory Real Estate Regulatory Authority & Adjudicating Officer",
      jurisdictionRules: "Filed online on the respective State RERA portal.",
      helpline: "TNRERA Helpline: 044-28887900",
      portalUrl: "https://www.rera.tn.gov.in",
      procedureSteps: [
        "Step 1: Check the project's RERA Registration Number on the state RERA portal.",
        "Step 2: File Form M (Complaint before RERA) online detailing the agreement date, payments made, and months of delay.",
        "Step 3: Pay nominal statutory filing fee (₹1,000 in Tamil Nadu).",
        "Step 4: RERA issues summons to the promoter, conducts summary hearings within 60 days, and passes a recovery order.",
        "Step 5: If the builder fails to pay, the District Collector recovers the amount as arrears of land revenue."
      ],
      requiredDocuments: [
        "Allotment letter & Agreement for Sale",
        "Payment receipts and bank loan disbursement statements",
        "Brochure and possession commitment letters"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Complete refund of principal amount paid + ~10.75% annual interest.",
          "Monthly delay compensation credited directly to bank account.",
          "Compensation for mental distress awarded by Adjudicating Officer."
        ],
        penaltyOnOppositeParty: "Section 59 prescribes penalty up to 10% of the total estimated cost of the real estate project, and up to 3 years imprisonment for promoter non-compliance."
      }
    },
    realWorldExample: {
      scenario: "Karthik booked an apartment in Chennai paying ₹48 Lakhs, with promised handover by December 2023. By June 2025, the tower was still half-built.",
      howLawHelped: "Karthik filed a Section 18 petition before TNRERA. The Authority ordered the builder to refund the entire ₹48 Lakhs along with 10.75% interest from the dates of respective payments, plus ₹50,000 litigation costs."
    },
    bareActText:
      "Section 18(1) of Real Estate (Regulation and Development) Act, 2016: If the promoter fails to complete or is unable to give possession of an apartment, plot or building— (a) in accordance with the terms of the agreement for sale... he shall be liable on demand to the allottees, in case the allottee wishes to withdraw from the project, without prejudice to any other remedy available, to return the amount received by him in respect of that apartment, plot, building, as the case may be, with interest at such rate as may be prescribed in this behalf including compensation...",
    classification: "Special Statutory Regulatory Protection | Summary Recovery Order",
    trialCourt: "State RERA Authority / Real Estate Appellate Tribunal (REAT)",
    officialSource: "Ministry of Housing and Urban Affairs",
    officialUrl: "https://mohua.gov.in/upload/uploadfiles/files/Real_Estate_Act_2016.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=RERA%20Section%2018%20refund"
  },

  // ==========================================
  // 7. FREE LEGAL AID (legalaid)
  // ==========================================
  {
    id: "nalsa-act-1987-art-39a",
    title: "Constitution of India Art. 39A & Legal Services Authorities Act, 1987",
    actName: "Legal Services Authorities Act, 1987 & Constitution Art. 39A",
    section: "Section 12 & Article 39A",
    sectionTitle: "Free Legal Aid, Free Government Advocate & Court Fee Exemption",
    category: "Free Legal Aid",
    categorySlug: "legalaid",
    tags: ["free lawyer", "legal aid", "dlsa", "nalsa", "article 39a", "court fee exemption", "poor citizen", "women free legal aid", "15100 helpline"],
    summary: "Guarantees free lawyers, zero court fees, and free legal defense for all women, children, SC/ST citizens, and low-income earners.",
    whatIsTheLaw:
      "Article 39A of the Constitution of India mandates that the State shall provide free legal aid to ensure justice is not denied to any citizen by reason of economic or other disabilities. Under Section 12 of the Legal Services Authorities Act 1987, the following persons are entitled to completely FREE legal services (free advocate, zero drafting fees, exemption from court fees, and free certified copies): 1) Every woman and child (regardless of income); 2) Members of Scheduled Castes and Scheduled Tribes; 3) Victims of human trafficking or beggar; 4) Persons with disability; 5) Persons in police custody; and 6) Low-income citizens (annual income below ₹3 Lakhs).",
    whyItApplies: {
      purpose: "To guarantee that poverty or gender is never an obstacle to obtaining top-tier legal defense and justice in Indian courts.",
      triggeringConditions: [
        "You need to file a case (divorce, maintenance, domestic violence, consumer claim, wage recovery) but cannot afford an advocate.",
        "You have been arrested or your relative is in jail and you need a bail lawyer without paying fees.",
        "You need legal advice regarding property disputes or government welfare denials."
      ],
      whoIsProtected: [
        "ALL women (regardless of income).",
        "ALL children.",
        "ALL SC/ST citizens.",
        "Anyone earning below state income thresholds (~₹3 Lakhs/year)."
      ],
      guaranteedRights: [
        "Free assigned advocate paid by the Government.",
        "Full exemption from court fees and process fees.",
        "Free certified copies of orders and judgments."
      ]
    },
    whereAndHowToApply: {
      forumName: "District Legal Services Authority (DLSA) / Taluk Legal Services Committee (TLSC)",
      forumType: "Statutory Legal Aid Desk",
      jurisdictionRules: "Present in EVERY District Court and Taluk Court across all 700+ districts in India.",
      helpline: "National Legal Aid Toll-Free Helpline: 15100 (24x7)",
      portalUrl: "https://nalsa.gov.in",
      procedureSteps: [
        "Step 1: Walk into the DLSA office inside your local District Court Complex or dial 15100.",
        "Step 2: Fill a simple 1-page Free Legal Aid Application Form stating your grievance.",
        "Step 3: The DLSA Member Secretary assigns a qualified panel advocate to your case within 48 to 72 hours.",
        "Step 4: The assigned advocate prepares and files your petition in court with zero fees charged to you."
      ],
      requiredDocuments: [
        "Aadhaar Card / Identity proof",
        "Income Certificate or Ration Card (waived for women and SC/ST applicants)",
        "Summary of legal issue and available papers"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Complete free representation from filing through trial and appeals.",
          "Payment of witness expenses and drafting charges by DLSA."
        ],
        penaltyOnOppositeParty: "If an assigned panel advocate demands any money from the legal aid beneficiary, their panel membership is immediately canceled and they face Bar Council disciplinary action."
      }
    },
    realWorldExample: {
      scenario: "Kala, a domestic worker abandoned by her husband, wanted to claim maintenance for her two school-going children but private lawyers quoted ₹25,000 upfront fees.",
      howLawHelped: "Kala visited the DLSA office at the District Court. Under Section 12, as a woman, she was immediately assigned a senior family court advocate for free. The lawyer filed a maintenance petition and secured ₹12,000 monthly maintenance."
    },
    bareActText:
      "Section 12 of Legal Services Authorities Act, 1987: Every person who has to file or defend a case shall be entitled to legal services under this Act if that person, is— (a) a member of a Scheduled Caste or Scheduled Tribe; (b) a victim of trafficking in human beings or begar... (c) a woman or a child; (d) a person with disability... (h) in receipt of annual income less than rupees nine thousand or such other higher amount as may be prescribed by the State Government...",
    classification: "Constitutional Mandate & Statutory Welfare Right",
    trialCourt: "All Civil, Criminal, Family, Labour & High Courts",
    officialSource: "National Legal Services Authority (NALSA)",
    officialUrl: "https://nalsa.gov.in/acts-rules/the-legal-services-authorities-act-1987",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Legal%20Services%20Authorities%20Act%20Section%2012"
  },

  // ==========================================
  // 8. SC/ST RIGHTS (scst)
  // ==========================================
  {
    id: "sc-st-poa-act-1989",
    title: "SC/ST (Prevention of Atrocities) Act, 1989 - Section 3",
    actName: "Scheduled Castes and Scheduled Tribes (Prevention of Atrocities) Act, 1989",
    section: "Section 3 & Section 14",
    sectionTitle: "Non-Bailable Protection Against Caste Atrocities & Mandatory Govt Relief",
    category: "SC/ST Rights",
    categorySlug: "scst",
    tags: ["sc/st act", "caste atrocity", "discrimination", "caste abuse", "dsp investigation", "special court", "victim compensation", "poa act", "non-bailable"],
    summary: "Mandates non-bailable criminal prosecution for caste-based abuses, boycott, or violence, investigated by a DSP with mandatory state compensation.",
    whatIsTheLaw:
      "The SC/ST (Prevention of Atrocities) Act 1989 protects members of Scheduled Castes and Scheduled Tribes from social discrimination, violence, and indignity by non-SC/ST persons. Under Section 3, offences include: dumping waste on premises, forcibly disrobing, wrongful dispossession of land, corrupting water sources, social/economic boycott, or intentionally insulting or intimidating with intent to humiliate in any place within public view. The Act prescribes mandatory investigation by an officer not below the rank of Deputy Superintendent of Police (DSP) within 30 days and trial by a Designated Special Sessions Court. The State Government MUST provide immediate monetary relief (₹85,000 to ₹8,25,000) under the PoA Rules regardless of conviction.",
    whyItApplies: {
      purpose: "To eradicate caste discrimination and provide swift criminal justice, rehabilitation, and financial compensation to victims.",
      triggeringConditions: [
        "A non-SC/ST person hurled casteist slurs at you in public view.",
        "You or your family were assaulted, boycotted, or denied entry to public places, water sources, or temples.",
        "Someone illegally grabbed or encroached upon your assigned land."
      ],
      whoIsProtected: ["Every member of a Scheduled Caste or Scheduled Tribe."],
      guaranteedRights: [
        "Mandatory registration of FIR without preliminary inquiry.",
        "No anticipatory bail under Section 18 / 18A.",
        "Immediate monetary compensation paid by District Collectorate within 7 days of FIR."
      ]
    },
    whereAndHowToApply: {
      forumName: "Nearest Police Station (Investigated by DSP) / Special Designated SC/ST Court",
      forumType: "Special Criminal Court",
      jurisdictionRules: "Police must register FIR immediately and assign investigation to DSP.",
      helpline: "National Helpline Against Atrocities: 14566 (24x7 Toll-Free)",
      portalUrl: "https://socialjustice.gov.in",
      procedureSteps: [
        "Step 1: Submit written complaint stating caste identity of victim and non-SC/ST identity of accused, with details of words/acts in public view.",
        "Step 2: Police register FIR under Section 3 of PoA Act. Free copy of FIR must be handed over.",
        "Step 3: The DSP visits the scene of crime and submits charge sheet within 60 days.",
        "Step 4: The District Social Welfare Officer / Tahsildar initiates immediate release of 25% compensation stage within 7 days."
      ],
      requiredDocuments: [
        "Community Certificate of victim",
        "FIR copy",
        "Medical certificate / photographs (if physical violence occurred)"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Mandatory Government compensation (₹85,000 up to ₹8,25,000 as per Annexure I of PoA Rules).",
          "Police protection and government job/pension in severe atrocity cases."
        ],
        penaltyOnOppositeParty: "Rigorous imprisonment from 6 months up to 5 years (or Life Imprisonment for grievous offences) + mandatory fine."
      }
    },
    realWorldExample: {
      scenario: "Murugan was verbally humiliated using his caste name and threatened with assault by a local landlord in front of village residents at a bus shelter.",
      howLawHelped: "Murugan registered a complaint under Section 3(1)(r) & 3(1)(s) of the PoA Act. The DSP took over investigation, arrested the landlord without anticipatory bail, and the District Collector credited ₹1,00,000 immediate relief into Murugan's account."
    },
    bareActText:
      "Section 3(1) of SC/ST (PoA) Act, 1989: Whoever, not being a member of a Scheduled Caste or a Scheduled Tribe— (r) intentionally insults or intimidates with intent to humiliate a member of a Scheduled Caste or a Scheduled Tribe in any place within public view; (s) abuses any member of a Scheduled Caste or a Scheduled Tribe by caste name in any place within public view... shall be punishable with imprisonment for a term which shall not be less than six months but which may extend to five years and with fine.",
    classification: "Cognizable | Non-Bailable | Special Court Trial",
    punishment: "6 months to 5 years (up to Life) + Fine",
    trialCourt: "Special Designated SC/ST Sessions Court",
    officialSource: "Ministry of Social Justice and Empowerment",
    officialUrl: "https://socialjustice.gov.in/writereaddata/UploadFile/PoAact.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=SC%20ST%20Prevention%20of%20Atrocities%20Act%20Section%203"
  },

  // ==========================================
  // 9. SENIOR CITIZENS RIGHTS (senior)
  // ==========================================
  {
    id: "senior-citizens-act-2007",
    title: "Maintenance and Welfare of Parents and Senior Citizens Act, 2007",
    actName: "Maintenance and Welfare of Parents and Senior Citizens Act, 2007",
    section: "Section 4 & Section 23",
    sectionTitle: "Revocation of Property Gift Deeds if Children Neglect Parents & Maintenance",
    category: "Senior Citizens",
    categorySlug: "senior",
    tags: ["senior citizens", "elder abuse", "gift deed cancellation", "parents maintenance", "sub-divisional magistrate", "tribunal", "property recovery from children"],
    summary: "Allows elderly parents to cancel property gift deeds if children fail to care for them, and mandates up to ₹10,000 monthly maintenance.",
    whatIsTheLaw:
      "The Maintenance and Welfare of Parents and Senior Citizens Act 2007 protects citizens aged 60 and above. Under Section 4, children or legal heirs who inherit or stand to inherit property are legally bound to maintain their elderly parents. Crucially, Section 23 empowers the Maintenance Tribunal (headed by the Sub-Divisional Magistrate / RDO) to declare any transfer of property (gift deed or settlement deed) made by a senior citizen as VOID if the transfer was conditional on the children providing basic amenities and physical needs, and the children subsequently neglect or refuse to care for the parent.",
    whyItApplies: {
      purpose: "To protect elderly parents who transfer their houses to children out of love and are subsequently neglected, ill-treated, or driven out of their homes.",
      triggeringConditions: [
        "You gifted your house/land to your son/daughter and they now neglect, starve, or insult you.",
        "Your children are attempting to evict you from your own home.",
        "Your children with sufficient income refuse to provide medical and living expenses."
      ],
      whoIsProtected: ["Any senior citizen aged 60+ or biological/adoptive parents of any age."],
      guaranteedRights: [
        "Right to cancel gift deeds and regain 100% property ownership.",
        "Right to monthly maintenance decided within 90 days by Tribunal.",
        "No lawyers allowed in tribunal (Section 17) to prevent delay."
      ]
    },
    whereAndHowToApply: {
      forumName: "Maintenance Tribunal (Sub-Divisional Magistrate / Revenue Divisional Officer - RDO)",
      forumType: "Statutory Administrative Tribunal",
      jurisdictionRules: "Tribunal located in your local Sub-Collectorate / RDO Office.",
      helpline: "National Senior Citizen Helpline: 14567 (Elder Line)",
      portalUrl: "https://socialjustice.gov.in",
      procedureSteps: [
        "Step 1: File an application under Section 4 and Section 23 before the Sub-Divisional Magistrate (RDO).",
        "Step 2: Attach copy of the registered gift deed/settlement deed and medical/maintenance bills.",
        "Step 3: The Tribunal summons children within 15 days for a summary inquiry.",
        "Step 4: If children fail to care for parents, the SDM passes an order declaring the property transfer void ab initio and orders police to restore possession."
      ],
      requiredDocuments: [
        "Age proof of senior citizen (Aadhaar / Voter ID / Pension card)",
        "Registered gift deed or settlement deed copy",
        "Medical bills and proof of living expenses"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Complete cancellation of gift deed and re-registration of property in parent's name.",
          "Eviction of abusive children from the house by police.",
          "Monthly maintenance credited to parent's account."
        ],
        penaltyOnOppositeParty: "Section 24 prescribes imprisonment up to 3 months or fine for anyone having care of a senior citizen who abandons them."
      }
    },
    realWorldExample: {
      scenario: "Subramanian (72) gifted his residential house in Madurai to his elder son on the condition of lifetime care. Six months later, the son moved in with his family and relegated Subramanian to a dilapidated shed without food.",
      howLawHelped: "Subramanian petitioned the RDO Tribunal under Section 23. The Tribunal declared the gift deed void for failure of basic care, directed the Sub-Registrar to cancel the title deed, and police evicted the son from the property."
    },
    bareActText:
      "Section 23(1) of Senior Citizens Act, 2007: Where any senior citizen who, after the commencement of this Act, has transferred by way of gift or otherwise, his property, subject to the condition that the transferee shall provide the basic amenities and basic physical needs to the transferor and such transferee refuses or fails to provide such amenities and physical needs, the said transfer of property shall be deemed to have been made by fraud or coercion or under undue influence and shall at the option of the transferor be declared void by the Tribunal.",
    classification: "Special Statutory Protective Remedy | Summary Tribunal Order",
    trialCourt: "Maintenance Tribunal (Sub-Divisional Magistrate / RDO)",
    officialSource: "Ministry of Social Justice and Empowerment",
    officialUrl: "https://socialjustice.gov.in/writereaddata/UploadFile/Annexure-X635996105039234032.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=Senior%20Citizens%20Act%20Section%2023%20gift%20deed"
  },

  // ==========================================
  // 10. CHILD PROTECTION & POCSO (child)
  // ==========================================
  {
    id: "pocso-act-2012-sec-19-42a",
    title: "Protection of Children from Sexual Offences (POCSO) Act, 2012",
    actName: "Protection of Children from Sexual Offences (POCSO) Act, 2012",
    section: "Sections 3 to 12 & Section 19",
    sectionTitle: "Protection of Children, Mandatory Reporting & Child-Friendly Fast Track Trial",
    category: "Child Rights & Safety",
    categorySlug: "child",
    tags: ["pocso", "child abuse", "child safety", "minor assault", "mandatory reporting", "fast track court", "special pocso court", "child helpline 1098"],
    summary: "Gender-neutral protection for anyone under 18 against sexual offenses, with mandatory reporting by institutions and fast-track special trials.",
    whatIsTheLaw:
      "The POCSO Act 2012 is a stringent, child-centric legislation protecting every person below 18 years of age. It defines penetrative sexual assault, aggravated sexual assault, sexual harassment, and child pornography with severe mandatory minimum punishments (up to 20 years or Life Imprisonment / Death Penalty for aggravated offences). Under Section 19, ANY PERSON (including teachers, doctors, neighbors, and family) who has knowledge or suspicion of an offense MUST report it to the Special Juvenile Police Unit (SJPU) or local police; failure to report is a criminal offense. Trials must be completed within 1 year by Designated Special Courts in a child-friendly atmosphere where the child never faces the accused directly.",
    whyItApplies: {
      purpose: "To guarantee comprehensive legal protection, safety, and rehabilitation to children from sexual exploitation and abuse.",
      triggeringConditions: [
        "A minor child has been subjected to inappropriate touching, sexual remarks, or assault by any person.",
        "A school, tuition center, or hostel authority is attempting to cover up an incident of child harassment.",
        "Pornographic material featuring a minor is being circulated."
      ],
      whoIsProtected: ["Any person below 18 years of age (regardless of gender)."],
      guaranteedRights: [
        "Right to absolute anonymity — publishing child's name or identity is punishable with 1 year jail (Section 23).",
        "Examination conducted in child's home or place of choice in civil clothes without police uniform.",
        "Right to emergency interim financial relief from State Victim Compensation Fund."
      ]
    },
    whereAndHowToApply: {
      forumName: "Special Juvenile Police Unit (SJPU) / Child Welfare Committee (CWC) / Special POCSO Court",
      forumType: "Special Designated POCSO Court",
      jurisdictionRules: "Every district has a designated Special POCSO Court and SJPU.",
      helpline: "National Childline: 1098 (24x7 Emergency) / Police 112",
      portalUrl: "https://wcd.nic.in",
      procedureSteps: [
        "Step 1: Call 1098 or 112 immediately. Childline mobilizes immediate medical and psychological support.",
        "Step 2: Statement is recorded by a female police officer at the child's residence or hospital in plain clothes.",
        "Step 3: Immediate medical examination conducted within 24 hours in the presence of a parent/guardian.",
        "Step 4: Special Court records statement in camera (behind screens) without any contact with the accused.",
        "Step 5: Immediate interim compensation is disbursed by the District Legal Services Authority (DLSA)."
      ],
      requiredDocuments: [
        "Birth certificate / school mark sheet proving age under 18",
        "Medical examination report",
        "Written statement of child / parent"
      ],
      remediesAndPenalties: {
        reliefForComplainant: [
          "Free counseling, legal aid, and rehabilitation support.",
          "Immediate interim monetary compensation (₹1 Lakh to ₹10 Lakhs) under POCSO rules."
        ],
        penaltyOnOppositeParty: "Rigorous imprisonment from 10 to 20 years extending up to Life Imprisonment or Death Penalty for aggravated offences. Strictly Non-Bailable."
      }
    },
    realWorldExample: {
      scenario: "A 12-year-old school student confided in her mother that a tuition teacher was touching her inappropriately and showing explicit videos on his phone.",
      howLawHelped: "The mother called Childline 1098. The SJPU registered an FIR under POCSO Section 8 & 12 within 2 hours, arrested the teacher without bail, and DLSA sanctioned ₹1.5 Lakhs immediate interim compensation."
    },
    bareActText:
      "Section 19(1) of POCSO Act, 2012: Notwithstanding anything contained in the Code of Criminal Procedure, 1973, any person (including the child), who has apprehension that an offence under this Act is likely to be committed or has knowledge that such an offence has been committed, he shall provide such information to— (a) the Special Juvenile Police Unit; or (b) the local police.",
    classification: "Cognizable | Non-Bailable | Special POCSO Court Fast-Track Trial",
    punishment: "Rigorous imprisonment 3 to 20 years up to Life Imprisonment / Death",
    trialCourt: "Designated Special POCSO Court",
    officialSource: "Ministry of Women and Child Development",
    officialUrl: "https://wcd.nic.in/sites/default/files/ThePOCSOAct2012.pdf",
    sectionUrl: "https://indiankanoon.org/search/?formInput=POCSO%20Act%20Section%2019"
  }
];

// ==========================================
// HYBRID KEYWORD & SEMANTIC SEARCH ENGINE
// ==========================================

export interface SearchMatchResult {
  statute: IndianLawStatute;
  score: number;
  matchType: "exact_section" | "keyword" | "semantic";
  matchedReason: string;
}

/**
 * Common semantic intent clusters mapping everyday human problems to legal concepts
 */
const SEMANTIC_INTENT_MAP: Record<string, { terms: string[]; boostCategories: string[] }> = {
  unpaid_salary: {
    terms: ["salary", "wage", "boss", "employer", "unpaid", "deduction", "delayed", "ff", "settlement", "resignation", "notice period", "overtime", "layoff", "fired"],
    boostCategories: ["labor"],
  },
  domestic_abuse: {
    terms: ["husband", "beating", "slap", "torture", "in laws", "inlaws", "dowry", "stridhan", "matrimonial", "thrown out", "locked out", "starving", "abuse", "cruelty", "maintenance", "alimony"],
    boostCategories: ["domestic", "women"],
  },
  women_molestation: {
    terms: ["touching", "groping", "assault", "modesty", "bus", "stalking", "stalker", "following", "lewd", "rape", "posh", "office", "appraisal", "night arrest", "police arrest woman"],
    boostCategories: ["women"],
  },
  consumer_fraud: {
    terms: ["defective", "broken", "phone", "flipkart", "amazon", "refund", "return", "warranty", "mrp", "overcharging", "bill", "delivery", "fake", "bad service", "hotel", "airline", "builder", "flat delay"],
    boostCategories: ["consumer", "property"],
  },
  cyber_fraud: {
    terms: ["cyber", "scam", "upi", "qr code", "phishing", "hacked", "1930", "fake job", "morphed", "blackmail", "nude", "photos leaked", "privacy", "bank fraud"],
    boostCategories: ["cyber"],
  },
  property_dispute: {
    terms: ["ancestral", "daughter share", "father land", "property", "patta", "partition", "gift deed", "builder delay", "possession", "rera", "land registration"],
    boostCategories: ["property", "senior"],
  },
  free_legal_aid: {
    terms: ["free lawyer", "no money", "poor", "court fee", "dlsa", "nalsa", "legal aid", "cannot afford advocate"],
    boostCategories: ["legalaid"],
  },
  caste_abuse: {
    terms: ["caste", "dalit", "sc st", "atrocity", "slur", "boycott", "poa act", "dsp"],
    boostCategories: ["scst"],
  },
  senior_parents: {
    terms: ["parents", "father", "mother", "old age", "senior citizen", "son evicted", "gift deed cancel", "elder abuse"],
    boostCategories: ["senior"],
  },
  child_safety: {
    terms: ["child", "minor", "pocso", "school abuse", "tuition", "childline", "1098"],
    boostCategories: ["child"],
  },
};

/**
 * Searches laws using both keyword matching and semantic concept expansion
 */
export function searchIndianLaws(query: string = "", category: string = "all"): SearchMatchResult[] {
  const cleanQ = query.trim().toLowerCase();
  const cleanCat = category.trim().toLowerCase();

  return INDIAN_LAWS_DATABASE.map((statute): SearchMatchResult => {
    let score = 0;
    let matchType: "exact_section" | "keyword" | "semantic" = "keyword";
    let matchedReason = "Category listing";

    // Category filter check
    const categoryMatches =
      cleanCat === "all" ||
      cleanCat === "" ||
      statute.categorySlug === cleanCat ||
      (cleanCat === "women" && (statute.categorySlug === "women" || statute.categorySlug === "domestic")) ||
      (cleanCat === "domestic" && statute.categorySlug === "domestic") ||
      (cleanCat === "labor" && statute.categorySlug === "labor") ||
      (cleanCat === "employee" && statute.categorySlug === "labor") ||
      (cleanCat === "cyber" && statute.categorySlug === "cyber") ||
      (cleanCat === "consumer" && statute.categorySlug === "consumer") ||
      (cleanCat === "property" && statute.categorySlug === "property") ||
      (cleanCat === "legalaid" && statute.categorySlug === "legalaid") ||
      (cleanCat === "scst" && statute.categorySlug === "scst") ||
      (cleanCat === "senior" && statute.categorySlug === "senior") ||
      (cleanCat === "child" && statute.categorySlug === "child");

    if (!categoryMatches) {
      return { statute, score: -1, matchType, matchedReason: "Category mismatch" };
    }

    if (!cleanQ) {
      return {
        statute,
        score: 10,
        matchType: "keyword",
        matchedReason: `Official statute in ${statute.category}`,
      };
    }

    // Check title/actName/summary/tags/whatIsTheLaw only for actual query matches

    // 1. Exact Section / Act Name Matching (Highest Priority)
    const exactSectionRegex = new RegExp(`\\b${escapeRegExp(cleanQ)}\\b`, "i");
    if (exactSectionRegex.test(statute.section) || cleanQ === statute.section.toLowerCase()) {
      score += 100;
      matchType = "exact_section";
      matchedReason = `Exact statutory match on ${statute.section}`;
    } else if (statute.title.toLowerCase().includes(cleanQ)) {
      score += 70;
      matchType = "exact_section";
      matchedReason = `Matches Act Title: ${statute.title}`;
    } else if (statute.sectionTitle.toLowerCase().includes(cleanQ)) {
      score += 60;
      matchType = "keyword";
      matchedReason = `Matches Section Subject: ${statute.sectionTitle}`;
    }

    // 2. Keyword & Tag Matching
    const queryTokens = cleanQ.split(/\s+/).filter((t) => t.length > 2);
    let tokenMatches = 0;

    for (const token of queryTokens) {
      if (statute.tags.some((tag) => tag.toLowerCase().includes(token))) {
        tokenMatches++;
        score += 25;
      }
      if (statute.summary.toLowerCase().includes(token)) {
        tokenMatches++;
        score += 15;
      }
      if (statute.whatIsTheLaw.toLowerCase().includes(token)) {
        tokenMatches++;
        score += 10;
      }
    }

    if (tokenMatches > 0 && matchType !== "exact_section") {
      matchType = "keyword";
      matchedReason = `Matched ${tokenMatches} search term(s) in statutory breakdown`;
    }

    // 3. Semantic Concept Analysis
    for (const [_intentKey, intentData] of Object.entries(SEMANTIC_INTENT_MAP)) {
      const intentHit = intentData.terms.some((term) => cleanQ.includes(term));
      if (intentHit) {
        if (intentData.boostCategories.includes(statute.categorySlug)) {
          score += 45;
          matchType = matchType === "exact_section" ? "exact_section" : "semantic";
          matchedReason = `Semantic match: Relevant to "${cleanQ}"`;
        }
      }
    }

    return {
      statute,
      score,
      matchType,
      matchedReason,
    };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
}

/**
 * Retrieves a single statute by its ID
 */
export function getIndianLawById(id: string): IndianLawStatute | undefined {
  if (!id) return undefined;
  const cleanId = id.trim().toLowerCase();
  return INDIAN_LAWS_DATABASE.find((law) => law.id.toLowerCase() === cleanId);
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
