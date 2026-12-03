import json
from pathlib import Path

# Load existing rights_data.json
with open("backend/data/rights_data.json", "r", encoding="utf-8") as f:
    rights_data = json.load(f)

# Load category articles mapping
with open("backend/data/category_articles_mapping.json", "r", encoding="utf-8") as f:
    mappings = json.load(f)

# Load metadata and significance
from build_constitution_database import CATEGORIES, SIGNIFICANCE

category_grouped = {}
for m in mappings:
    cat = m["Category"]
    category_grouped.setdefault(cat, []).append(m)

# Standard definitions for categories if missing
DEFAULT_CATEGORY_TEMPLATES = {
    "civil": {
        "slug": "civil",
        "title": "Civil Matters & Constitutional Writs",
        "subtitle": "Supreme Court & High Court writ jurisdictions (Art. 32 & 226), property safeguards, equality before law, and civil dispute adjudication.",
        "overview": "Civil matters encompass dispute resolution regarding contracts, property, fundamental rights enforcement, torts, and civil procedures. Under Articles 32 and 226 of the Constitution of India, citizens have direct recourse to the Supreme Court and High Courts to enforce rights against illegal state actions.",
        "schemes": [
            {
                "title": "National Legal Services Authority (NALSA) Free Counsel",
                "badge": "Central Statutory Scheme",
                "description": "Free advocate assignment, drafting assistance, and court fee waiver for civil litigation for eligible citizens under Article 39A.",
                "benefits": ["Zero court fee for legal aid applicants", "Free Senior/Junior advocate representation across District and High Courts"],
                "eligibility": ["Women and children", "Persons with annual income below ₹3 Lakhs", "SC/ST members", "Industrial workmen"],
                "howToApply": "Apply online at nalsa.gov.in or visit the District Legal Services Authority (DLSA) office located in your District Court building.",
                "portalUrl": "https://nalsa.gov.in/",
                "helpline": "NALSA National Legal Aid Helpline: 15100",
                "documentsNeeded": ["Aadhaar / ID Proof", "Income Certificate / Self-Declaration", "Case Documents / Notice Received"]
            }
        ],
        "authorities": [
            {
                "name": "District Legal Services Authority (DLSA)",
                "type": "Free Legal Aid & Lok Adalat",
                "addressSummary": "District Court Complex in every District Headquarters across Tamil Nadu.",
                "helpline": "15100 (24x7 Toll-Free)",
                "whatTheyDo": "Provides free legal aid counsel, conducts Lok Adalats for amicable settlements, and assists in civil petitions."
            },
            {
                "name": "High Court Legal Services Committee (HCLSC)",
                "type": "Appellate Court Legal Aid",
                "addressSummary": "Madras High Court Campus, Chennai & Madurai Bench.",
                "helpline": "044-25342834",
                "whatTheyDo": "Handles civil writ petitions, appeals, and revision applications in the High Court."
            }
        ],
        "complaintSteps": [
            "1. Gather all agreements, transaction receipts, notices, or communication records.",
            "2. Send a formal Legal Notice through a registered advocate with 15 or 30 days compliance period.",
            "3. If unresolved, file a Civil Suit in the Jurisdictional Munsif Court / Sub Court or a Writ Petition under Article 226 before the High Court.",
            "4. For pre-litigation settlement, submit an application to DLSA for pre-litigation Lok Adalat mediation."
        ],
        "documentsRequired": ["Valid Identity Proof", "Written Chronology of Events", "Agreements / Invoices / Title Deeds", "Legal Notice & Postal Tracking Acknowledgements"],
        "faqs": [
            {
                "question": "Can I approach the High Court directly for civil rights violations?",
                "answer": "Yes. Under Article 226 of the Constitution of India, High Courts have wide powers to issue writs of Habeas Corpus, Mandamus, Certiorari, and Prohibition against arbitrary state action."
            },
            {
                "question": "How do I get free civil legal counsel in Tamil Nadu?",
                "answer": "Dial 15100 or visit your local District Court DLSA front office. Legal counsel is completely free for women, SC/ST, and individuals earning below threshold income."
            }
        ]
    },
    "criminal": {
        "slug": "criminal",
        "title": "Criminal Law & Constitutional Protections",
        "subtitle": "Fundamental rights against arbitrary arrest (Art. 22), self-incrimination (Art. 20), fair trial (Art. 21), and Bharatiya Nyaya Sanhita (BNS 2023) provisions.",
        "overview": "Criminal jurisprudence in India is grounded in constitutional safeguards ensuring that no person is convicted except under existing law (Art. 20), subjected to torture or detention without magistrate oversight (Art. 22), or denied personal liberty without due process (Art. 21).",
        "schemes": [
            {
                "title": "Victim Compensation Scheme (Tamil Nadu)",
                "badge": "State Statutory Relief",
                "description": "Financial compensation for victims or dependents of violent criminal offences, acid attacks, sexual assault, and fatal incidents.",
                "benefits": ["Financial grant from ₹2 Lakhs up to ₹10 Lakhs depending on injury severity", "Immediate interim emergency medical relief"],
                "eligibility": ["Victim of cognizable offence or their legal dependents", "Case reported to police or DLSA"],
                "howToApply": "Submit an application along with FIR copy to the Secretary, District Legal Services Authority (DLSA).",
                "portalUrl": "https://nalsa.gov.in/victim-compensation",
                "helpline": "Emergency Police: 112 / DLSA: 15100",
                "documentsNeeded": ["FIR Copy", "Medical / Post-Mortem Report", "Aadhaar Card", "Bank Account Passbook"]
            }
        ],
        "authorities": [
            {
                "name": "Station House Officer (SHO) - Nearest Police Station",
                "type": "Mandatory FIR Registration",
                "addressSummary": "Nearest Jurisdictional or All Women Police Station.",
                "helpline": "112 (Emergency)",
                "whatTheyDo": "Registers Zero FIR / Regular FIR for cognizable offences under Section 173 BNSS 2023."
            },
            {
                "name": "Judicial Magistrate Court",
                "type": "Magisterial Oversight",
                "addressSummary": "Jurisdictional Combined Court Buildings.",
                "helpline": "15100",
                "whatTheyDo": "Hears Section 175(3) BNSS applications when police refuse FIR, grants bail, and oversees investigations."
            }
        ],
        "complaintSteps": [
            "1. In case of emergency or violent threat, immediately dial 112 for GPS-dispatched police vehicle.",
            "2. Visit the nearest police station to lodge written complaint under Section 173 BNSS (Zero FIR can be filed at any station).",
            "3. If police refuse FIR, send complaint by registered post to Superintendent of Police (SP) / Commissioner of Police.",
            "4. Approach Judicial Magistrate under Section 175(3) BNSS with advocate or free DLSA legal aid."
        ],
        "documentsRequired": ["Written complaint signed with date and contact", "Photographs/video/medical evidence", "Witness names and statements", "Original copies of any threats or messages"],
        "faqs": [
            {
                "question": "Can police arrest without warrant in all cases?",
                "answer": "No. Under Article 22 of the Constitution and Section 35 BNSS, police can only arrest without warrant for cognizable offences meeting statutory criteria, and grounds must be given in writing."
            },
            {
                "question": "What is the constitutional time limit for police detention?",
                "answer": "Article 22(2) strictly mandates that every arrested person must be produced before the nearest Judicial Magistrate within 24 hours of arrest."
            }
        ]
    },
    "domestic": {
        "slug": "domestic",
        "title": "Domestic Violence Safeguards & Gender Rights",
        "subtitle": "Protection of Women from Domestic Violence Act (PWDVA 2005), BNS 2023 Sec 85/86 (IPC 498A), maintenance, and constitutional dignity (Art. 15 & 21).",
        "overview": "Domestic violence is recognized as a grave human rights and constitutional violation under Articles 15 and 21. Women are entitled to emergency protection orders, residence rights in shared household, monetary maintenance, and temporary child custody.",
        "schemes": [
            {
                "title": "One Stop Centre (Sakhi) Scheme",
                "badge": "Central & State Emergency Shelter",
                "description": "Integrated 24/7 emergency support offering shelter, police assistance, medical treatment, legal counsel, and psychological counseling under one roof.",
                "benefits": ["Emergency temporary shelter for up to 5 days", "Free medical treatment and forensic documentation", "Immediate legal counsel & Protection Officer support"],
                "eligibility": ["Any woman facing domestic violence, physical, emotional, or economic abuse"],
                "howToApply": "Call Women Helpline 181 or walk in to the One Stop Centre located in every District Government Hospital / Collectorate.",
                "portalUrl": "https://wcd.nic.in/schemes/one-stop-centre-scheme",
                "helpline": "National Women Helpline: 181 (Toll-Free 24x7)",
                "documentsNeeded": ["No documents required for emergency shelter and police rescue"]
            }
        ],
        "authorities": [
            {
                "name": "Protection Officer / District Social Welfare Officer (DSWO)",
                "type": "PWDVA Statutory Authority",
                "addressSummary": "District Social Welfare Office, District Collectorate in every District HQ.",
                "helpline": "181",
                "whatTheyDo": "Prepares Domestic Incident Report (DIR) and files Form I applications before Magistrate."
            },
            {
                "name": "All Women Police Station (AWPS)",
                "type": "Specialized Police Unit",
                "addressSummary": "Present in every Police Sub-Division across Tamil Nadu.",
                "helpline": "1091 / 112",
                "whatTheyDo": "Conducts marital counseling, registers FIR under BNS Section 85/86, and executes protection orders."
            }
        ],
        "complaintSteps": [
            "1. For immediate danger, dial 112 or Women Helpline 181 for emergency rescue to a One Stop Centre.",
            "2. Contact the Protection Officer at your District Social Welfare Office (Collectorate) to file a Domestic Incident Report (DIR).",
            "3. Protection Officer submits DIR to Judicial Magistrate under Section 12 PWDVA for interim Protection & Residence orders.",
            "4. File FIR under Section 85/86 BNS 2023 at the nearest All Women Police Station if physical violence or dowry harassment occurred."
        ],
        "documentsRequired": ["Marriage certificate or proof of cohabitation", "Medical injury certificates if assaulted", "Proof of address / shared household photos", "Bank details for maintenance orders"],
        "faqs": [
            {
                "question": "Can my husband evict me from the marital home?",
                "answer": "No. Section 17 of PWDVA guarantees every woman in a domestic relationship the absolute right to reside in the shared household, regardless of whether she has any title or ownership."
            }
        ]
    },
    "traffic": {
        "slug": "traffic",
        "title": "Traffic Rules, Road Safety & Transport Laws",
        "subtitle": "Motor Vehicles Act 1988/2019, citizen rights against arbitrary challans, right to safe roads (Art. 21), and environmental standards (Art. 48A).",
        "overview": "Road safety, vehicular regulations, and transport laws operate under the constitutional framework of Article 21 (Right to life and safe infrastructure) and Article 48A (environmental protection). Citizens have defined statutory rights regarding electronic challans, vehicle seizure limits, and Good Samaritan legal protections.",
        "schemes": [
            {
                "title": "Good Samaritan Legal Protection & Cash Award",
                "badge": "Central Road Safety Scheme",
                "description": "Statutory protection under MV Act Section 134A ensuring citizens who help road accident victims face zero police harassment, with ₹5,000 cash award.",
                "benefits": ["Immunity from civil and criminal liability", "No mandatory police interrogation or court appearance", "₹5,000 cash award per golden hour rescue"],
                "eligibility": ["Any citizen rendering emergency assistance to road accident victims"],
                "howToApply": "Hospital casualty desk forwards Good Samaritan details to the District Road Safety Committee.",
                "portalUrl": "https://morth.nic.in/good-samaritan",
                "helpline": "Ambulance: 108 / Emergency: 112",
                "documentsNeeded": ["No documents required to provide emergency assistance"]
            }
        ],
        "authorities": [
            {
                "name": "Traffic Police Department / Traffic Investigation Wing",
                "type": "Enforcement & Accident Investigation",
                "addressSummary": "Traffic Police Stations in all Commissionerates and Districts.",
                "helpline": "103 / 112",
                "whatTheyDo": "Issues e-challans, enforces helmet/seatbelt regulations, and files accident FIRs."
            },
            {
                "name": "Regional Transport Office (RTO) - Transport Dept",
                "type": "Licensing & Fitness Authority",
                "addressSummary": "RTO Offices in every Taluk / Division across Tamil Nadu.",
                "helpline": "044-24794700",
                "whatTheyDo": "Conducts driving tests, issues Smart DL, RC cards, vehicle fitness, and permits."
            }
        ],
        "complaintSteps": [
            "1. For road accidents, immediately dial 108 for ambulance and 112 for traffic police.",
            "2. If issued an erroneous e-challan, dispute it online on the Parivahan e-Challan portal (echallan.parivahan.gov.in).",
            "3. If police unlawfully seize driving licence or vehicle without issuing statutory receipt (Form MVT), report to the Deputy Commissioner of Police (Traffic).",
            "4. File motor accident compensation claims before the Motor Accidents Claims Tribunal (MACT) within 6 months."
        ],
        "documentsRequired": ["Driving Licence (or DigiLocker/mParivahan digital copy)", "RC Smart Card / Certificate", "Insurance Certificate", "PUC (Pollution Under Control) Certificate"],
        "faqs": [
            {
                "question": "Can traffic police take away my vehicle key or seize original documents?",
                "answer": "No. Under the Motor Vehicles Amendment Act, police cannot arbitrarily snatch keys. Original documents need not be carried physically if presented via DigiLocker or mParivahan."
            }
        ]
    },
    "general": {
        "slug": "general",
        "title": "General Constitutional Awareness & Citizen Rights",
        "subtitle": "Preamble, Fundamental Rights (Part III), Fundamental Duties (Art. 51A), Parliament, Judiciary, and Election Commission of India.",
        "overview": "The Constitution of India is the supreme law of the land, establishing a sovereign, socialist, secular, democratic republic. It guarantees fundamental rights against arbitrary state power, outlines fundamental duties of citizens, and provides the architecture of democratic governance.",
        "schemes": [
            {
                "title": "Tele-Law Citizens Free Legal Consultation",
                "badge": "Digital India & Ministry of Law",
                "description": "Connects citizens in rural and semi-urban areas with panel advocates via video conferencing at Common Service Centers (CSC / e-Sevai).",
                "benefits": ["Free legal advice for all eligible citizens", "Video consultation from local e-Sevai center"],
                "eligibility": ["Women, children, SC/ST, senior citizens, and general citizens"],
                "howToApply": "Visit nearest e-Sevai center or book through the Tele-Law Mobile App (tele-law.in).",
                "portalUrl": "https://www.tele-law.in/",
                "helpline": "National Legal Aid: 15100",
                "documentsNeeded": ["Aadhaar Card", "Brief description of legal issue"]
            }
        ],
        "authorities": [
            {
                "name": "Election Commission of India (ECI) / Chief Electoral Officer TN",
                "type": "Democratic Franchise Authority",
                "addressSummary": "Public (Elections) Department, Secretariat, Chennai - 600009.",
                "helpline": "1950 (Voter Helpline)",
                "whatTheyDo": "Conducts free and fair elections, manages voter ID (EPIC), and enforces Model Code of Conduct."
            },
            {
                "name": "State Human Rights Commission (SHRC), Tamil Nadu",
                "type": "Human Rights Oversight",
                "addressSummary": "143, P.S. Kumarasamy Raja Salai, Greenways Road, Chennai - 600028.",
                "helpline": "044-24951448",
                "whatTheyDo": "Inquires into human rights violations, police excesses, and state authority abuses."
            }
        ],
        "complaintSteps": [
            "1. For fundamental rights violations by state authorities, file a Writ Petition under Article 226 in the High Court or Article 32 in the Supreme Court.",
            "2. For human rights violations or custodial abuse, file a direct complaint to SHRC Tamil Nadu or NHRC online at hrcnet.nic.in.",
            "3. For voter registration grievances, use the Voter Helpline App or portal at voters.eci.gov.in."
        ],
        "documentsRequired": ["Aadhaar or Voter ID Card", "Written affidavit of rights violation", "Documentary evidence of state action"],
        "faqs": [
            {
                "question": "What is the Basic Structure doctrine of the Constitution?",
                "answer": "Established in the historic Kesavananda Bharati case (1973), Parliament cannot amend the basic features of the Constitution, such as democracy, secularism, rule of law, and judicial review."
            }
        ]
    }
}

# Ensure all 10 categories exist in rights_data
for cat_name, cat_info in CATEGORIES.items():
    slug = cat_info["ui_slug"]
    if slug not in rights_data:
        template = DEFAULT_CATEGORY_TEMPLATES.get(slug)
        if template:
            rights_data[slug] = {
                "slug": slug,
                "title": template["title"],
                "subtitle": template["subtitle"],
                "overview": template["overview"],
                "laws": [],
                "schemes": template["schemes"],
                "authorities": template["authorities"],
                "complaintSteps": template["complaintSteps"],
                "documentsRequired": template["documentsRequired"],
                "faqs": template["faqs"]
            }

# Now enrich each category with its mapped Constitution of India articles!
for cat_name, cat_info in CATEGORIES.items():
    slug = cat_info["ui_slug"]
    if slug not in rights_data:
        continue
    
    cat_items = category_grouped.get(cat_name, [])
    category_detail = rights_data[slug]
    
    # Prepend or merge constitutional articles
    for it in cat_items:
        art_no = it["Article No"]
        sig = SIGNIFICANCE.get(art_no, f"Constitutional mandate concerning {it['Article Title']} in {it['Part Title']}.")
        
        law_id = f"constitution-art-{art_no.lower()}"
        existing_idx = next((i for i, l in enumerate(category_detail["laws"]) if l.get("id") == law_id or (l.get("actName") == "Constitution of India" and f"Article {art_no}" in l.get("section", ""))), -1)
        
        law_obj = {
            "id": law_id,
            "actName": "Constitution of India (Supreme Law)",
            "section": f"Article {art_no}: {it['Article Title']}",
            "description": f"{sig} Enacted under {it['Part Title']} of the Constitution of India.",
            "bareActText": f"Article {art_no}. {it['Article Title']} — {sig}",
            "classification": "Constitutional Right / Supreme Law of India",
            "trialCourt": "Supreme Court of India (Art. 32) / High Courts (Art. 226)",
            "officialSource": "Constitution of India (Ministry of Law and Justice)",
            "officialUrl": "https://www.india.gov.in/my-government/constitution-india",
            "sectionUrl": f"https://indiankanoon.org/search/?formInput=Article%20{art_no}%20Constitution%20of%20India"
        }
        
        if existing_idx >= 0:
            category_detail["laws"][existing_idx] = law_obj
        else:
            # Insert constitutional articles at the top of laws
            category_detail["laws"].insert(0, law_obj)

with open("backend/data/rights_data.json", "w", encoding="utf-8") as f:
    json.dump(rights_data, f, indent=2, ensure_ascii=False)

print(f"SUCCESS: Enriched backend/data/rights_data.json with all 10 categories and constitutional articles!")
print(f"Total categories in rights_data.json: {len(rights_data)}")
for k in rights_data:
    print(f"  {k}: {len(rights_data[k].get('laws', []))} laws, {len(rights_data[k].get('schemes', []))} schemes")
