// src/lib/data/emergency-helplines.ts
/**
 * Verified Indian & Tamil Nadu Emergency Helplines, Situation Guidance,
 * and Official Government / NGO Support Directories.
 *
 * Accuracy Policy:
 * - Only verified government and real NGO contacts are listed.
 * - Official Government bodies are clearly distinguished from Verified NGOs.
 * - Availability is stated accurately (never assumes 24/7 unless confirmed).
 * - Every record carries a `lastVerified` date and source attribution.
 */

export type HelplineCategoryId =
  | "personal_safety"
  | "medical"
  | "accidents_public_safety"
  | "cybercrime_fraud"
  | "legal_assistance"
  | "animal_pet";

export type NearbyServiceType =
  | "police"
  | "hospital"
  | "ambulance"
  | "fire"
  | "veterinary"
  | "animal_rescue"
  | "women_protection"
  | "legal_aid"
  | "blood_bank";

export type SourceClassification = "official_govt" | "verified_ngo" | "osm_mapped";

export interface VerifiedHelpline {
  id: string;
  category: HelplineCategoryId;
  name: string;
  number: string;
  shortPurpose: string;
  whenToCall: string;
  availability: string;
  is24x7Confirmed: boolean;
  sourceType: SourceClassification;
  sourceName: string;
  portalUrl?: string;
  scope: "National" | "Tamil Nadu" | "Chennai" | "Coimbatore";
  coverageNote?: string;
  lastVerified: string;
}

export interface EmergencySituationOption {
  id: string;
  label: string;
  shortHint: string;
  iconName:
    | "ShieldAlert"
    | "HeartPulse"
    | "Car"
    | "Users"
    | "Globe"
    | "Scale"
    | "PawPrint"
    | "HelpCircle";
  tone: "emergency" | "warning" | "primary" | "success";
  helplineIds: string[];
  nearbyTypes: NearbyServiceType[];
  recommendedSteps: string[];
}

export interface VerifiedLocalCenter {
  id: string;
  name: string;
  serviceType: NearbyServiceType;
  sourceType: "official_govt" | "verified_ngo";
  sourceLabel: string;
  city: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  address: string;
  phone: string;
  alternatePhone?: string;
  availability: string;
  is24x7Confirmed: boolean;
  purpose: string;
  portalUrl?: string;
  lastVerified: string;
}

export const HELPLINE_CATEGORIES: Array<{
  id: HelplineCategoryId;
  code: string;
  title: string;
  subtitle: string;
}> = [
  {
    id: "personal_safety",
    code: "A",
    title: "Personal Safety",
    subtitle: "Immediate threat, domestic violence, child abuse & senior citizen support",
  },
  {
    id: "medical",
    code: "B",
    title: "Medical Emergencies",
    subtitle: "Ambulances, trauma response, govt medical advice & blood bank assistance",
  },
  {
    id: "accidents_public_safety",
    code: "C",
    title: "Accidents & Public Safety",
    subtitle: "Road & highway accidents, fire services, disaster control & railway help",
  },
  {
    id: "cybercrime_fraud",
    code: "D",
    title: "Cybercrime & Financial Fraud",
    subtitle: "UPI/bank fraud freeze, cyber harassment, identity theft & online scams",
  },
  {
    id: "legal_assistance",
    code: "E",
    title: "Legal Assistance",
    subtitle: "NALSA free legal aid, DLSA/TNSLSA lawyers, women legal aid & victim support",
  },
  {
    id: "animal_pet",
    code: "F",
    title: "Animal & Pet Emergencies",
    subtitle: "Injured street animals, pet accidents, animal cruelty, snake rescue & veterinary clinics",
  },
];

export const VERIFIED_HELPLINES: VerifiedHelpline[] = [
  // A. Personal Safety
  {
    id: "erss-112",
    category: "personal_safety",
    name: "Police & Unified Emergency (ERSS)",
    number: "112",
    shortPurpose: "Single pan-India emergency response for Police, Fire, and Medical dispatch.",
    whenToCall: "When facing immediate danger, violence, threats, or requiring urgent police assistance.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "Ministry of Home Affairs (ERSS)",
    portalUrl: "https://112.gov.in",
    scope: "National",
    lastVerified: "2026-12-03",
  },
  {
    id: "women-181",
    category: "personal_safety",
    name: "Women Helpline (State / National)",
    number: "181",
    shortPurpose: "24x7 crisis support, police coordination, and referral to One Stop Centres (Sakhi).",
    whenToCall: "For women experiencing domestic violence, stalking, harassment, or urgent distress.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "Ministry of Women & Child Development / TN Social Welfare",
    portalUrl: "https://wcd.nic.in",
    scope: "National",
    lastVerified: "2026-12-03",
  },
  {
    id: "women-police-1091",
    category: "personal_safety",
    name: "Women Police Helpline",
    number: "1091",
    shortPurpose: "Direct women police control room line (where operational locally).",
    whenToCall: "When a woman faces street harassment, abuse, or needs immediate police intervention.",
    availability: "Confirmed 24/7 where operational (falls back to 112)",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "State Police Departments",
    scope: "National",
    coverageNote: "Operational in major cities & Tamil Nadu districts; dial 112 if unavailable.",
    lastVerified: "2026-12-03",
  },
  {
    id: "childline-1098",
    category: "personal_safety",
    name: "Childline Emergency Helpline",
    number: "1098",
    shortPurpose: "Toll-free emergency rescue and protection service for children in distress.",
    whenToCall: "When a child is in danger, abandoned, missing, abused, or subjected to child labour.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "Ministry of Women & Child Development (Childline)",
    portalUrl: "https://www.childlineindia.org",
    scope: "National",
    lastVerified: "2026-12-03",
  },
  {
    id: "elderline-14567",
    category: "personal_safety",
    name: "Elderline Senior Citizen Helpline",
    number: "14567",
    shortPurpose: "Rescue, abuse prevention, maintenance guidance, and field intervention for elders.",
    whenToCall: "When a senior citizen faces abuse, abandonment, eviction, or needs urgent care.",
    availability: "Daily 8:00 AM – 8:00 PM (Not 24/7; use 112 overnight)",
    is24x7Confirmed: false,
    sourceType: "official_govt",
    sourceName: "Ministry of Social Justice & Empowerment / TN Social Welfare",
    portalUrl: "https://socialjustice.gov.in",
    scope: "National",
    lastVerified: "2026-12-03",
  },

  // B. Medical Emergencies
  {
    id: "ambulance-108",
    category: "medical",
    name: "Emergency Ambulance Service",
    number: "108",
    shortPurpose: "Free emergency medical ambulance dispatch and trauma transport (where operational).",
    whenToCall: "For urgent medical emergencies, heart attacks, strokes, severe bleeding, or trauma.",
    availability: "Confirmed 24/7 across Tamil Nadu & participating states",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "National Health Mission / TN EMRI 108",
    portalUrl: "https://nhm.gov.in",
    scope: "National",
    coverageNote: "Operational across Tamil Nadu and most Indian states; dial 112 as universal fallback.",
    lastVerified: "2026-12-03",
  },
  {
    id: "medical-112",
    category: "medical",
    name: "Unified Medical & Trauma Response",
    number: "112",
    shortPurpose: "Pan-India emergency dispatch connecting police, ambulance, and nearest trauma hospital.",
    whenToCall: "When 108 is busy/unavailable or when both police and medical help are needed.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "Govt of India ERSS",
    portalUrl: "https://112.gov.in",
    scope: "National",
    lastVerified: "2026-12-03",
  },
  {
    id: "tn-health-104",
    category: "medical",
    name: "Health Advice & Blood Bank Directory (104)",
    number: "104",
    shortPurpose: "24x7 tele-health triage, govt hospital emergency guidance, and blood bank availability info.",
    whenToCall: "To locate nearby government hospital emergency units, blood banks, or medical advice.",
    availability: "Confirmed 24/7 (Tamil Nadu & select states)",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "Tamil Nadu Health & Family Welfare Department",
    portalUrl: "https://www.tnhealth.tn.gov.in",
    scope: "Tamil Nadu",
    coverageNote: "For live national blood stock lookup, also check e-RaktKosh (eraktkosh.in).",
    lastVerified: "2026-12-03",
  },

  // C. Accidents & Public Safety
  {
    id: "nhai-1033",
    category: "accidents_public_safety",
    name: "Highway Road Accident Helpline (NHAI)",
    number: "1033",
    shortPurpose: "24x7 National Highway patrol, ambulance dispatch, and towing for highway accidents.",
    whenToCall: "For road accidents, injuries, or vehicle breakdowns on National Highways.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "National Highways Authority of India (MoRTH)",
    portalUrl: "https://nhai.gov.in",
    scope: "National",
    lastVerified: "2026-12-03",
  },
  {
    id: "fire-101",
    category: "accidents_public_safety",
    name: "Fire & Rescue Services",
    number: "101",
    shortPurpose: "Direct emergency dispatch for fires, gas leaks, trapped persons, and building collapses.",
    whenToCall: "For fires, building fires, electrical short-circuit fires, or rescue emergencies.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "State Fire & Rescue Services",
    scope: "National",
    lastVerified: "2026-12-03",
  },
  {
    id: "disaster-1070",
    category: "accidents_public_safety",
    name: "State Disaster Management Control Room",
    number: "1070",
    shortPurpose: "State-level emergency operations center for cyclones, floods, and major disasters.",
    whenToCall: "During severe flooding, cyclone rescue, fallen power lines, or structural disaster.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "Tamil Nadu State Disaster Management Authority (TNSDMA)",
    scope: "Tamil Nadu",
    lastVerified: "2026-12-03",
  },
  {
    id: "disaster-district-1077",
    category: "accidents_public_safety",
    name: "District Collectorate Disaster Control (1077)",
    number: "1077",
    shortPurpose: "Toll-free emergency room routed to your local District Collectorate.",
    whenToCall: "For localized flood rescue, tree falls, relief camps, or urgent district help.",
    availability: "Confirmed 24/7 across Tamil Nadu districts",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "District Disaster Management Authority (DDMA)",
    scope: "Tamil Nadu",
    lastVerified: "2026-12-03",
  },
  {
    id: "railway-139",
    category: "accidents_public_safety",
    name: "Indian Railways Emergency & Security (RailMadad)",
    number: "139",
    shortPurpose: "Unified railway helpline for train accidents, onboard medical help, theft & safety.",
    whenToCall: "For any emergency, harassment, medical need, or accident on trains or railway stations.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "Ministry of Railways, Govt of India",
    portalUrl: "https://railmadad.indianrailways.gov.in",
    scope: "National",
    lastVerified: "2026-12-03",
  },

  // D. Cybercrime & Financial Fraud
  {
    id: "cyber-1930",
    category: "cybercrime_fraud",
    name: "National Cyber Crime Financial Fraud Helpline",
    number: "1930",
    shortPurpose: "Immediate Golden-Hour bank account freeze/lien for unauthorized UPI/card/netbanking fraud.",
    whenToCall: "Immediately when experiencing online financial fraud, OTP scams, or unauthorized transactions.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "Indian Cyber Crime Coordination Centre (I4C, MHA)",
    portalUrl: "https://cybercrime.gov.in",
    scope: "National",
    coverageNote: "Also lodge a detailed complaint online at cybercrime.gov.in for harassment, sextortion & identity theft.",
    lastVerified: "2026-12-03",
  },

  // E. Legal Assistance
  {
    id: "nalsa-15100",
    category: "legal_assistance",
    name: "NALSA Free Legal Aid Helpline",
    number: "15100",
    shortPurpose: "Connects citizens with free advocates via State & District Legal Services Authorities (DLSA).",
    whenToCall: "When someone needs free legal guidance, arrest/bail representation, or victim support.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "National Legal Services Authority (NALSA)",
    portalUrl: "https://nalsa.gov.in",
    scope: "National",
    lastVerified: "2026-12-03",
  },
  {
    id: "tnslsa-18004252441",
    category: "legal_assistance",
    name: "Tamil Nadu State Legal Services Authority (TNSLSA)",
    number: "18004252441",
    shortPurpose: "State legal aid, Lok Adalat mediation, and district DLSA referrals in Tamil Nadu.",
    whenToCall: "For free advocates, court fee exemption, and victim compensation petitions in Tamil Nadu.",
    availability: "Monday – Saturday, 10:00 AM – 6:00 PM (Use 15100 outside hours)",
    is24x7Confirmed: false,
    sourceType: "official_govt",
    sourceName: "Tamil Nadu State Legal Services Authority",
    portalUrl: "https://www.tnlegalservices.tn.gov.in",
    scope: "Tamil Nadu",
    lastVerified: "2026-12-03",
  },
  {
    id: "ncw-7827170170",
    category: "legal_assistance",
    name: "National Commission for Women (24x7 Legal & Distress)",
    number: "7827170170",
    shortPurpose: "24x7 legal assistance & police intervention for women facing domestic violence or workplace abuse.",
    whenToCall: "When a woman needs statutory intervention, FIR follow-up, or legal support.",
    availability: "Confirmed 24/7",
    is24x7Confirmed: true,
    sourceType: "official_govt",
    sourceName: "National Commission for Women (NCW)",
    portalUrl: "https://ncw.nic.in",
    scope: "National",
    lastVerified: "2026-12-03",
  },

  // F. Animal & Pet Emergencies
  {
    id: "vet-amma-1962",
    category: "animal_pet",
    name: "Animal Medical Mobile Ambulance (AMMA / Veterinary 1962)",
    number: "1962",
    shortPurpose: "Govt doorstep mobile veterinary ambulance for injured street animals, pets & livestock.",
    whenToCall: "When a pet or street animal is injured, hit by a vehicle, sick, or needs urgent vet care.",
    availability: "24/7 Call Center; mobile vet ambulance dispatch depends on district unit hours",
    is24x7Confirmed: false,
    sourceType: "official_govt",
    sourceName: "Dept. of Animal Husbandry & Veterinary Services (TN / Govt of India)",
    portalUrl: "https://www.tn.gov.in/department/3",
    scope: "Tamil Nadu",
    coverageNote: "Operational across Tamil Nadu and states running Mobile Veterinary Units (1962). Check local NGO/vet hospitals below if outside coverage.",
    lastVerified: "2026-12-03",
  },
  {
    id: "tn-wildlife-18004254409",
    category: "animal_pet",
    name: "Tamil Nadu Forest Dept — Snake & Wildlife Rescue",
    number: "18004254409",
    shortPurpose: "Official wildlife rescue for snakes, injured wild birds/mammals, and wildlife crime reporting.",
    whenToCall: "When a snake enters a home/premises, or a wild animal/bird is injured or trapped.",
    availability: "Verify hours locally (use 112 in urgent life-threatening wildlife/snake danger)",
    is24x7Confirmed: false,
    sourceType: "official_govt",
    sourceName: "Tamil Nadu Forest & Wildlife Crime Control Bureau",
    scope: "Tamil Nadu",
    coverageNote: "Alternate TN Forest toll-free: 1800-599-7699; never attempt to catch venomous snakes yourself.",
    lastVerified: "2026-12-03",
  },
  {
    id: "tn-awb-04424575701",
    category: "animal_pet",
    name: "Tamil Nadu Animal Welfare Board (Cruelty & Abandonment)",
    number: "04424575701",
    shortPurpose: "Report animal abuse, pet abandonment, illegal breeding, or cruelty under PCA Act 1960.",
    whenToCall: "When witnessing animal cruelty, poisoning, or abandonment of pets; use 112 if violent.",
    availability: "Government Office Hours (Mon–Fri, 10 AM – 5:45 PM)",
    is24x7Confirmed: false,
    sourceType: "official_govt",
    sourceName: "Tamil Nadu Animal Welfare Board",
    scope: "Tamil Nadu",
    lastVerified: "2026-12-03",
  },
  {
    id: "awbi-01292555700",
    category: "animal_pet",
    name: "Animal Welfare Board of India (AWBI) — National",
    number: "01292555700",
    shortPurpose: "Statutory national body for Prevention of Cruelty to Animals Act 1960 complaints.",
    whenToCall: "For animal cruelty, illegal animal transport, or welfare violations anywhere in India.",
    availability: "Central Govt Office Hours (Mon–Fri)",
    is24x7Confirmed: false,
    sourceType: "official_govt",
    sourceName: "Animal Welfare Board of India (Ministry of Fisheries, Animal Husbandry & Dairying)",
    portalUrl: "https://awbi.gov.in",
    scope: "National",
    lastVerified: "2026-12-03",
  },
  {
    id: "mvc-chennai-vet",
    category: "animal_pet",
    name: "Madras Veterinary College Hospital (TANUVAS), Vepery",
    number: "04425304000",
    shortPurpose: "Government Veterinary Teaching Hospital & Critical Care Unit in Chennai.",
    whenToCall: "For severe pet or street animal trauma, fractures, poisoning, or surgery in Chennai.",
    availability: "Hospital / Clinics Office Hours (Call 044-25304000 or 044-25381366 to confirm emergency ward)",
    is24x7Confirmed: false,
    sourceType: "official_govt",
    sourceName: "Tamil Nadu Veterinary and Animal Sciences University (TANUVAS)",
    portalUrl: "https://tanuvas.ac.in",
    scope: "Chennai",
    lastVerified: "2026-12-03",
  },
  {
    id: "bluecross-chennai",
    category: "animal_pet",
    name: "Blue Cross of India (Chennai Rescue & Hospital)",
    number: "04422354959",
    shortPurpose: "Animal rescue, street dog/cat medical care, shelter & ambulance in Chennai.",
    whenToCall: "For injured street animals, abandoned pets, or animal rescue in Chennai.",
    availability: "Verify rescue dispatch hours by phone (Alternate: 044-22300666 / 044-22300655)",
    is24x7Confirmed: false,
    sourceType: "verified_ngo",
    sourceName: "Blue Cross of India (Guindy, Chennai)",
    portalUrl: "https://bluecrossofindia.org",
    scope: "Chennai",
    lastVerified: "2026-12-03",
  },
  {
    id: "has-coimbatore",
    category: "animal_pet",
    name: "Humane Animal Society (HAS), Coimbatore",
    number: "9366127215",
    shortPurpose: "Coimbatore street animal rescue, medical treatment & rabies advisory (+91 98437 89491).",
    whenToCall: "For injured street dogs/cats, animal medical rescue, or rabies queries in Coimbatore.",
    availability: "Check operational shelter hours by phone",
    is24x7Confirmed: false,
    sourceType: "verified_ngo",
    sourceName: "Humane Animal Society (Coimbatore)",
    portalUrl: "https://www.hasindia.org",
    scope: "Coimbatore",
    lastVerified: "2026-12-03",
  },
];

export const VERIFIED_LOCAL_CENTERS: VerifiedLocalCenter[] = [
  {
    id: "center-tnslsa-chennai",
    name: "Tamil Nadu State Legal Services Authority (TNSLSA)",
    serviceType: "legal_aid",
    sourceType: "official_govt",
    sourceLabel: "Official Govt Statutory Body",
    city: "Chennai",
    district: "Chennai",
    state: "Tamil Nadu",
    latitude: 13.0872,
    longitude: 80.2869,
    address: "North Fort Road, High Court Campus, Chennai - 600104, Tamil Nadu",
    phone: "18004252441",
    alternatePhone: "04425342441",
    availability: "Mon–Sat, 10:00 AM – 6:00 PM (24/7 Fallback: 15100)",
    is24x7Confirmed: false,
    purpose: "Free legal aid counsel, Lok Adalat mediation, and victim compensation applications.",
    portalUrl: "https://www.tnlegalservices.tn.gov.in",
    lastVerified: "2026-12-03",
  },
  {
    id: "center-mvc-chennai",
    name: "Madras Veterinary College Teaching Hospital (TANUVAS)",
    serviceType: "veterinary",
    sourceType: "official_govt",
    sourceLabel: "Official Govt Veterinary Hospital",
    city: "Chennai",
    district: "Chennai",
    state: "Tamil Nadu",
    latitude: 13.0853,
    longitude: 80.2587,
    address: "Vepery High Road, Vepery, Chennai - 600007, Tamil Nadu",
    phone: "04425304000",
    alternatePhone: "04425381366",
    availability: "Call hospital desk to confirm current emergency clinic intake",
    is24x7Confirmed: false,
    purpose: "Government veterinary emergency care, trauma surgery, and critical treatment.",
    portalUrl: "https://tanuvas.ac.in",
    lastVerified: "2026-12-03",
  },
  {
    id: "center-bluecross-chennai",
    name: "Blue Cross of India — Guindy Animal Hospital & Shelter",
    serviceType: "animal_rescue",
    sourceType: "verified_ngo",
    sourceLabel: "Verified Animal Welfare NGO",
    city: "Chennai",
    district: "Chennai",
    state: "Tamil Nadu",
    latitude: 13.0012,
    longitude: 80.2192,
    address: "Blue Cross Avenue, Velachery Road, Guindy, Chennai - 600032, Tamil Nadu",
    phone: "04422354959",
    alternatePhone: "04422300666",
    availability: "Call rescue lines directly for ambulance & shelter intake",
    is24x7Confirmed: false,
    purpose: "Street animal rescue, injury treatment, shelter, and cruelty reporting assistance.",
    portalUrl: "https://bluecrossofindia.org",
    lastVerified: "2026-12-03",
  },
  {
    id: "center-has-coimbatore",
    name: "Humane Animal Society (HAS) Rescue Centre",
    serviceType: "animal_rescue",
    sourceType: "verified_ngo",
    sourceLabel: "Verified Animal Welfare NGO",
    city: "Coimbatore",
    district: "Coimbatore",
    state: "Tamil Nadu",
    latitude: 10.9998,
    longitude: 76.9242,
    address: "Opposite No. 22 Bus Stand, Sugarcane Institute Road, Seeranaickenpalayam, Coimbatore - 641007",
    phone: "9366127215",
    alternatePhone: "9843789491",
    availability: "Check operational rescue hours by phone",
    is24x7Confirmed: false,
    purpose: "Street dog/cat emergency medical treatment, rescue, and rabies advisory.",
    portalUrl: "https://www.hasindia.org",
    lastVerified: "2026-12-03",
  },
];

export const WHAT_HAPPENED_SITUATIONS: EmergencySituationOption[] = [
  {
    id: "danger",
    label: "I am in danger.",
    shortHint: "Physical threat, assault, stalking, or break-in",
    iconName: "ShieldAlert",
    tone: "emergency",
    helplineIds: ["erss-112", "women-police-1091", "women-181"],
    nearbyTypes: ["police", "women_protection"],
    recommendedSteps: [
      "Move to a safe, well-lit, populated area or lock yourself in a secure room.",
      "Tap 'Call 112' immediately and state your exact location and danger.",
      "Use 'Confirm Emergency & Share Location' below to send your live map link to trusted contacts.",
    ],
  },
  {
    id: "medical",
    label: "I need medical assistance.",
    shortHint: "Sudden illness, chest pain, injury, or blood need",
    iconName: "HeartPulse",
    tone: "emergency",
    helplineIds: ["ambulance-108", "medical-112", "tn-health-104"],
    nearbyTypes: ["hospital", "ambulance", "blood_bank"],
    recommendedSteps: [
      "Call 108 (or 112) immediately for an emergency ambulance.",
      "Call 104 for blood bank stock/location guidance or immediate doctor advice.",
      "Navigate to the nearest hospital or trauma emergency clinic shown below.",
    ],
  },
  {
    id: "accident",
    label: "I witnessed an accident.",
    shortHint: "Road crash, fire hazard, or railway incident",
    iconName: "Car",
    tone: "warning",
    helplineIds: ["erss-112", "ambulance-108", "nhai-1033", "fire-101", "railway-139"],
    nearbyTypes: ["ambulance", "hospital", "police", "fire"],
    recommendedSteps: [
      "Call 108 / 112 (or 1033 on National Highways) and 101 if there is fire or trapped persons.",
      "Keep yourself safe from oncoming traffic; do not move suspected spinal-injury victims unnecessarily.",
      "Good Samaritan Law (MV Act Sec 134A) protects you from police harassment when helping victims.",
    ],
  },
  {
    id: "woman_child",
    label: "I need help for a woman or child.",
    shortHint: "Domestic violence, child danger, abuse, or missing child",
    iconName: "Users",
    tone: "emergency",
    helplineIds: ["women-181", "women-police-1091", "childline-1098", "erss-112", "ncw-7827170170"],
    nearbyTypes: ["women_protection", "police", "legal_aid"],
    recommendedSteps: [
      "For immediate physical danger, dial 112. For women crisis & shelter support, dial 181.",
      "For any child in danger, abandoned, or abused, call Childline 1098 immediately.",
      "Save photos/messages in a safe place; free legal aid and One Stop Centres (Sakhi) can assist immediately.",
    ],
  },
  {
    id: "cyber",
    label: "I am experiencing cyber fraud.",
    shortHint: "Unauthorized UPI/bank debit, OTP scam, or blackmail",
    iconName: "Globe",
    tone: "primary",
    helplineIds: ["cyber-1930", "nalsa-15100", "erss-112"],
    nearbyTypes: ["police", "legal_aid"],
    recommendedSteps: [
      "Dial 1930 IMMEDIATELY (within the first 1–2 hours) to freeze the fraudster's bank account.",
      "Call your bank's fraud desk to block compromised cards/UPI and preserve UTR transaction IDs.",
      "File the full online complaint at cybercrime.gov.in with screenshots.",
    ],
  },
  {
    id: "legal",
    label: "I need legal assistance.",
    shortHint: "Arrest, police notice, free lawyer, or victim rights",
    iconName: "Scale",
    tone: "primary",
    helplineIds: ["nalsa-15100", "tnslsa-18004252441", "ncw-7827170170", "elderline-14567"],
    nearbyTypes: ["legal_aid", "police"],
    recommendedSteps: [
      "Call NALSA 15100 (24/7 toll-free) to request a free legal aid advocate.",
      "If arrested or detained, remember Article 22 guarantees knowing the grounds and magistrate production within 24 hours.",
      "Visit your District Legal Services Authority (DLSA) inside the District Court complex.",
    ],
  },
  {
    id: "animal",
    label: "An animal needs help.",
    shortHint: "Injured street dog/cat, pet accident, cruelty, or snake",
    iconName: "PawPrint",
    tone: "success",
    helplineIds: [
      "vet-amma-1962",
      "tn-wildlife-18004254409",
      "bluecross-chennai",
      "mvc-chennai-vet",
      "has-coimbatore",
      "tn-awb-04424575701",
      "awbi-01292555700",
    ],
    nearbyTypes: ["veterinary", "animal_rescue"],
    recommendedSteps: [
      "For an injured pet or street animal, call 1962 (Govt Mobile Veterinary Ambulance) or your nearest veterinary hospital/animal NGO below.",
      "For snake or wild animal rescue, keep a safe distance and call Forest Helpline 1800-425-4409 (or 112 in immediate danger).",
      "For animal cruelty or abandoned pets, document photos/location and report to local police (112) & Animal Welfare Board (PCA Act 1960 / BNS Sec 325).",
    ],
  },
  {
    id: "other",
    label: "I need help with something else.",
    shortHint: "Disaster relief, senior citizens, or other emergencies",
    iconName: "HelpCircle",
    tone: "primary",
    helplineIds: ["erss-112", "disaster-district-1077", "disaster-1070", "elderline-14567", "nalsa-15100"],
    nearbyTypes: ["police", "hospital", "fire", "legal_aid"],
    recommendedSteps: [
      "Dial 112 for any urgent life, fire, crime, or medical emergency.",
      "Dial 1077 (District Control Room) or 1070 (State Control Room) for floods, disasters, or civic emergencies.",
      "Dial 14567 (8 AM – 8 PM) for senior citizen care and protection.",
    ],
  },
];

export const NEARBY_SERVICE_META: Record<
  NearbyServiceType,
  { label: string; shortLabel: string; fallbackHelpline: string; colorClass: string }
> = {
  police: {
    label: "Police Stations",
    shortLabel: "Police",
    fallbackHelpline: "112",
    colorClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  },
  hospital: {
    label: "Hospitals & Emergency Clinics",
    shortLabel: "Hospitals",
    fallbackHelpline: "108",
    colorClass: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
  },
  ambulance: {
    label: "Ambulance Services",
    shortLabel: "Ambulance",
    fallbackHelpline: "108",
    colorClass: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  },
  fire: {
    label: "Fire Stations",
    shortLabel: "Fire",
    fallbackHelpline: "101",
    colorClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
  },
  veterinary: {
    label: "Veterinary Hospitals",
    shortLabel: "Veterinary",
    fallbackHelpline: "1962",
    colorClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
  },
  animal_rescue: {
    label: "Animal Rescue & NGOs",
    shortLabel: "Animal Rescue",
    fallbackHelpline: "1962",
    colorClass: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20",
  },
  women_protection: {
    label: "Women Protection Centres",
    shortLabel: "Women Centres",
    fallbackHelpline: "181",
    colorClass: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20",
  },
  legal_aid: {
    label: "Legal Aid Centres",
    shortLabel: "Legal Aid",
    fallbackHelpline: "15100",
    colorClass: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
  },
  blood_bank: {
    label: "Blood Banks",
    shortLabel: "Blood Banks",
    fallbackHelpline: "104",
    colorClass: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
  },
};
