// src/lib/data/constitution-data.ts
/**
 * Source Laws of Meyyurai: Constitution of India
 * Master Constitutional Database and Category-Mapped Articles
 */
import { RIGHTS_DATA, getLawOfficialUrl, getLawSectionUrl } from "./rights-data";
import { INDIAN_LAWS_DATABASE } from "./legal-statutes";

export interface ConstitutionArticle {
  articleNo: string;
  part: string;
  partTitle: string;
  articleTitle: string;
  categories: string;
  numberOfCategories: number;
}

export interface CategoryConstitutionLaw {
  category: string;
  categorySlug: string;
  uiSlug?: string;
  articleNo: string;
  partTitle: string;
  articleTitle: string;
  legalSignificance: string;
  officialSource: string;
  officialUrl: string;
}

export const CONSTITUTION_CATEGORY_META = {
  "Civil Matters": {
    "slug": "civil_matters",
    "table": "law_civil_matters",
    "ui_slug": "civil",
    "icon": "Scale",
    "description": "Supreme Court & High Court writ jurisdiction, property rights, equality before law, and civil dispute adjudication under the Constitution."
  },
  "Consumer Rights": {
    "slug": "consumer_rights",
    "table": "law_consumer_rights",
    "ui_slug": "consumer",
    "icon": "ShoppingBag",
    "description": "Constitutional safeguards against unfair exploitation, protection of health and standard of living (Art. 47), and right to life & livelihood (Art. 21)."
  },
  "Criminal Law": {
    "slug": "criminal_law",
    "table": "law_criminal_law",
    "ui_slug": "criminal",
    "icon": "Gavel",
    "description": "Protection against self-incrimination, double jeopardy (Art. 20), arbitrary arrest & detention (Art. 22), right to fair trial (Art. 21), and writ remedies (Art. 32 & 226)."
  },
  "Cyber Crime": {
    "slug": "cyber_crime",
    "table": "law_cyber_crime",
    "ui_slug": "cyber",
    "icon": "Globe",
    "description": "Digital privacy and personal liberty (Art. 21 - Puttaswamy ruling), freedom of speech & digital expression (Art. 19(1)(a)), and protection against electronic evidence misuse."
  },
  "Domestic Violence": {
    "slug": "domestic_violence",
    "table": "law_domestic_violence",
    "ui_slug": "domestic",
    "icon": "ShieldAlert",
    "description": "Fundamental protection against gender discrimination (Art. 15), right to dignity and violence-free life (Art. 21), state welfare mandates (Art. 39), and duty to renounce practices derogatory to women (Art. 51A(e))."
  },
  "General Awareness": {
    "slug": "general_awareness",
    "table": "law_general_awareness",
    "ui_slug": "general",
    "icon": "BookOpen",
    "description": "Fundamental Rights, Fundamental Duties, Election Commission democratic franchise, Constitutional amendments, and union/state governance foundations."
  },
  "Labour & Employment": {
    "slug": "labour_employment",
    "table": "law_labour_employment",
    "ui_slug": "employee",
    "icon": "Briefcase",
    "description": "Prohibition of forced labour (Art. 23) and child labour (Art. 24), equal opportunity in public employment (Art. 16), living wage & humane conditions (Art. 42 & 43), and worker management participation (Art. 43A)."
  },
  "Property & Rental": {
    "slug": "property_rental",
    "table": "law_property_rental",
    "ui_slug": "property",
    "icon": "Home",
    "description": "Constitutional right to property (Art. 300A), protection against unlawful taxation (Art. 265), religious property management (Art. 26), and government acquisition principles."
  },
  "Traffic Rules": {
    "slug": "traffic_rules",
    "table": "law_traffic_rules",
    "ui_slug": "traffic",
    "icon": "Car",
    "description": "Right to safe public infrastructure and life protection (Art. 21), environmental protection against vehicle pollution (Art. 48A), citizen civic duties (Art. 51A), and legislative powers for motor vehicles (Art. 246)."
  },
  "Women & Child Safety": {
    "slug": "women_child_safety",
    "table": "law_women_child_safety",
    "ui_slug": "women",
    "icon": "HandHeart",
    "description": "Special affirmative state provisions for women & children (Art. 15(3)), right to free compulsory education (Art. 21A), maternity relief (Art. 42), early childhood care (Art. 45), and protection against trafficking & exploitation (Art. 23 & 24)."
  }
} as const;

export const CATEGORY_CONSTITUTION_LAWS: Record<string, CategoryConstitutionLaw[]> = {
  "civil_matters": [
    {
      "category": "Civil Matters",
      "categorySlug": "civil_matters",
      "uiSlug": "civil",
      "articleNo": "14",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Equality before law",
      "legalSignificance": "Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art14"
    },
    {
      "category": "Civil Matters",
      "categorySlug": "civil_matters",
      "uiSlug": "civil",
      "articleNo": "19",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of certain rights regarding freedom of speech, etc",
      "legalSignificance": "Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art19"
    },
    {
      "category": "Civil Matters",
      "categorySlug": "civil_matters",
      "uiSlug": "civil",
      "articleNo": "32",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Remedies for enforcement of rights conferred by this Part",
      "legalSignificance": "Heart and soul of the Constitution (Dr. B.R. Ambedkar): Direct right to move the Supreme Court for enforcement of fundamental rights through writs of Habeas Corpus, Mandamus, Prohibition, Quo Warranto, and Certiorari.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art32"
    },
    {
      "category": "Civil Matters",
      "categorySlug": "civil_matters",
      "uiSlug": "civil",
      "articleNo": "124",
      "partTitle": "The Union",
      "articleTitle": "Establishment and constitution of the Supreme Court",
      "legalSignificance": "Establishes the Supreme Court of India, defining its appointment of judges, tenure, independence, and highest judicial authority.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art124"
    },
    {
      "category": "Civil Matters",
      "categorySlug": "civil_matters",
      "uiSlug": "civil",
      "articleNo": "131",
      "partTitle": "The Union",
      "articleTitle": "Original jurisdiction of the Supreme Court",
      "legalSignificance": "Confers original and exclusive jurisdiction on the Supreme Court in federal disputes between Government of India and States, or between States.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art131"
    },
    {
      "category": "Civil Matters",
      "categorySlug": "civil_matters",
      "uiSlug": "civil",
      "articleNo": "136",
      "partTitle": "The Union",
      "articleTitle": "Special leave to appeal by the Supreme Court",
      "legalSignificance": "Empowers the Supreme Court to grant Special Leave to Appeal (SLP) against any judgment, decree, sentence or order from any court or tribunal in India.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art136"
    },
    {
      "category": "Civil Matters",
      "categorySlug": "civil_matters",
      "uiSlug": "civil",
      "articleNo": "226",
      "partTitle": "The States",
      "articleTitle": "Power of High Courts to issue certain writs",
      "legalSignificance": "Empowers High Courts to issue prerogative writs (Habeas Corpus, Mandamus, Certiorari, etc.) for enforcement of fundamental rights and for any other legal purpose.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art226"
    },
    {
      "category": "Civil Matters",
      "categorySlug": "civil_matters",
      "uiSlug": "civil",
      "articleNo": "227",
      "partTitle": "The States",
      "articleTitle": "Power of superintendence over all courts by the High Court",
      "legalSignificance": "Grants High Courts the power of superintendence over all subordinate courts and tribunals within their territorial jurisdiction.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art227"
    },
    {
      "category": "Civil Matters",
      "categorySlug": "civil_matters",
      "uiSlug": "civil",
      "articleNo": "300A",
      "partTitle": "Finance, Property, Contracts and Suits",
      "articleTitle": "Persons not to be deprived of property save by authority of law",
      "legalSignificance": "No person shall be deprived of his property save by authority of law, establishing property as an inalienable constitutional human right.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art300A"
    }
  ],
  "consumer_rights": [
    {
      "category": "Consumer Rights",
      "categorySlug": "consumer_rights",
      "uiSlug": "consumer",
      "articleNo": "14",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Equality before law",
      "legalSignificance": "Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art14"
    },
    {
      "category": "Consumer Rights",
      "categorySlug": "consumer_rights",
      "uiSlug": "consumer",
      "articleNo": "19",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of certain rights regarding freedom of speech, etc",
      "legalSignificance": "Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art19"
    },
    {
      "category": "Consumer Rights",
      "categorySlug": "consumer_rights",
      "uiSlug": "consumer",
      "articleNo": "21",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of life and personal liberty",
      "legalSignificance": "Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art21"
    },
    {
      "category": "Consumer Rights",
      "categorySlug": "consumer_rights",
      "uiSlug": "consumer",
      "articleNo": "38",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "State to secure a social order for the promotion of welfare of the people",
      "legalSignificance": "Directs the State to secure a social order promoting welfare of the people and minimizing inequalities in income, status, and opportunity.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art38"
    },
    {
      "category": "Consumer Rights",
      "categorySlug": "consumer_rights",
      "uiSlug": "consumer",
      "articleNo": "39",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Certain principles of policy to be followed by the State",
      "legalSignificance": "Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art39"
    },
    {
      "category": "Consumer Rights",
      "categorySlug": "consumer_rights",
      "uiSlug": "consumer",
      "articleNo": "47",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Duty of the State to raise the level of nutrition and the standard of living and to improve public health",
      "legalSignificance": "Primary duty of the State to raise the level of nutrition and standard of living of its people, improve public health, and prohibit intoxicating drinks and injurious drugs.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art47"
    },
    {
      "category": "Consumer Rights",
      "categorySlug": "consumer_rights",
      "uiSlug": "consumer",
      "articleNo": "300A",
      "partTitle": "Finance, Property, Contracts and Suits",
      "articleTitle": "Persons not to be deprived of property save by authority of law",
      "legalSignificance": "No person shall be deprived of his property save by authority of law, establishing property as an inalienable constitutional human right.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art300A"
    }
  ],
  "criminal_law": [
    {
      "category": "Criminal Law",
      "categorySlug": "criminal_law",
      "uiSlug": "criminal",
      "articleNo": "14",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Equality before law",
      "legalSignificance": "Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art14"
    },
    {
      "category": "Criminal Law",
      "categorySlug": "criminal_law",
      "uiSlug": "criminal",
      "articleNo": "20",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection in respect of conviction for offences",
      "legalSignificance": "Provides essential safeguards against retroactive criminal laws (ex-post facto), double jeopardy, and self-incrimination (right to remain silent).",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art20"
    },
    {
      "category": "Criminal Law",
      "categorySlug": "criminal_law",
      "uiSlug": "criminal",
      "articleNo": "21",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of life and personal liberty",
      "legalSignificance": "Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art21"
    },
    {
      "category": "Criminal Law",
      "categorySlug": "criminal_law",
      "uiSlug": "criminal",
      "articleNo": "22",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection against arrest and detention in certain cases",
      "legalSignificance": "Guarantees protection against arbitrary arrest and detention, mandatory right to know grounds of arrest, right to consult an advocate, and mandatory production before a magistrate within 24 hours.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art22"
    },
    {
      "category": "Criminal Law",
      "categorySlug": "criminal_law",
      "uiSlug": "criminal",
      "articleNo": "23",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Prohibition of traffic in human beings and forced labour",
      "legalSignificance": "Strictly prohibits traffic in human beings, begar (forced labour), and other similar forms of exploitation as punishable criminal offences.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art23"
    },
    {
      "category": "Criminal Law",
      "categorySlug": "criminal_law",
      "uiSlug": "criminal",
      "articleNo": "32",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Remedies for enforcement of rights conferred by this Part",
      "legalSignificance": "Heart and soul of the Constitution (Dr. B.R. Ambedkar): Direct right to move the Supreme Court for enforcement of fundamental rights through writs of Habeas Corpus, Mandamus, Prohibition, Quo Warranto, and Certiorari.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art32"
    },
    {
      "category": "Criminal Law",
      "categorySlug": "criminal_law",
      "uiSlug": "criminal",
      "articleNo": "226",
      "partTitle": "The States",
      "articleTitle": "Power of High Courts to issue certain writs",
      "legalSignificance": "Empowers High Courts to issue prerogative writs (Habeas Corpus, Mandamus, Certiorari, etc.) for enforcement of fundamental rights and for any other legal purpose.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art226"
    },
    {
      "category": "Criminal Law",
      "categorySlug": "criminal_law",
      "uiSlug": "criminal",
      "articleNo": "227",
      "partTitle": "The States",
      "articleTitle": "Power of superintendence over all courts by the High Court",
      "legalSignificance": "Grants High Courts the power of superintendence over all subordinate courts and tribunals within their territorial jurisdiction.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art227"
    },
    {
      "category": "Criminal Law",
      "categorySlug": "criminal_law",
      "uiSlug": "criminal",
      "articleNo": "311",
      "partTitle": "Services under the Union and the States",
      "articleTitle": "Dismissal, removal or reduction in rank of persons employed in civil capacities under the Union or a State",
      "legalSignificance": "Constitutional protection for civil servants against arbitrary dismissal, removal, or reduction in rank without inquiry and reasonable opportunity to be heard.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art311"
    }
  ],
  "cyber_crime": [
    {
      "category": "Cyber Crime",
      "categorySlug": "cyber_crime",
      "uiSlug": "cyber",
      "articleNo": "19",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of certain rights regarding freedom of speech, etc",
      "legalSignificance": "Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art19"
    },
    {
      "category": "Cyber Crime",
      "categorySlug": "cyber_crime",
      "uiSlug": "cyber",
      "articleNo": "20",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection in respect of conviction for offences",
      "legalSignificance": "Provides essential safeguards against retroactive criminal laws (ex-post facto), double jeopardy, and self-incrimination (right to remain silent).",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art20"
    },
    {
      "category": "Cyber Crime",
      "categorySlug": "cyber_crime",
      "uiSlug": "cyber",
      "articleNo": "21",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of life and personal liberty",
      "legalSignificance": "Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art21"
    },
    {
      "category": "Cyber Crime",
      "categorySlug": "cyber_crime",
      "uiSlug": "cyber",
      "articleNo": "32",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Remedies for enforcement of rights conferred by this Part",
      "legalSignificance": "Heart and soul of the Constitution (Dr. B.R. Ambedkar): Direct right to move the Supreme Court for enforcement of fundamental rights through writs of Habeas Corpus, Mandamus, Prohibition, Quo Warranto, and Certiorari.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art32"
    }
  ],
  "domestic_violence": [
    {
      "category": "Domestic Violence",
      "categorySlug": "domestic_violence",
      "uiSlug": "domestic",
      "articleNo": "14",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Equality before law",
      "legalSignificance": "Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art14"
    },
    {
      "category": "Domestic Violence",
      "categorySlug": "domestic_violence",
      "uiSlug": "domestic",
      "articleNo": "15",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Prohibition of discrimination on grounds of religion, race, caste, sex or place of birth",
      "legalSignificance": "Prohibits discrimination on grounds of religion, race, caste, sex or place of birth, and empowers the State to make special provisions for women and children.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art15"
    },
    {
      "category": "Domestic Violence",
      "categorySlug": "domestic_violence",
      "uiSlug": "domestic",
      "articleNo": "21",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of life and personal liberty",
      "legalSignificance": "Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art21"
    },
    {
      "category": "Domestic Violence",
      "categorySlug": "domestic_violence",
      "uiSlug": "domestic",
      "articleNo": "23",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Prohibition of traffic in human beings and forced labour",
      "legalSignificance": "Strictly prohibits traffic in human beings, begar (forced labour), and other similar forms of exploitation as punishable criminal offences.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art23"
    },
    {
      "category": "Domestic Violence",
      "categorySlug": "domestic_violence",
      "uiSlug": "domestic",
      "articleNo": "38",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "State to secure a social order for the promotion of welfare of the people",
      "legalSignificance": "Directs the State to secure a social order promoting welfare of the people and minimizing inequalities in income, status, and opportunity.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art38"
    },
    {
      "category": "Domestic Violence",
      "categorySlug": "domestic_violence",
      "uiSlug": "domestic",
      "articleNo": "39",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Certain principles of policy to be followed by the State",
      "legalSignificance": "Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art39"
    },
    {
      "category": "Domestic Violence",
      "categorySlug": "domestic_violence",
      "uiSlug": "domestic",
      "articleNo": "51A",
      "partTitle": "Fundamental Duties",
      "articleTitle": "Fundamental duties",
      "legalSignificance": "Enshrines Fundamental Duties of every citizen, including upholding sovereignty, renouncing practices derogatory to women, protecting the natural environment, and striving for excellence.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art51A"
    }
  ],
  "general_awareness": [
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "1",
      "partTitle": "The Union and its Territory",
      "articleTitle": "Name and territory of the Union",
      "legalSignificance": "Defines the territorial sovereignty of India as a Union of States, guaranteeing jurisdiction of law across all states and union territories.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art1"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "12",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Definition",
      "legalSignificance": "Defines 'the State' against which fundamental rights can be claimed, including Government, Parliament, State Legislatures, and local authorities.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art12"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "13",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Laws inconsistent with or in derogation of the fundamental rights",
      "legalSignificance": "Declares that any law inconsistent with or in derogation of Fundamental Rights is void, establishing constitutional supremacy and judicial review.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art13"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "14",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Equality before law",
      "legalSignificance": "Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art14"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "19",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of certain rights regarding freedom of speech, etc",
      "legalSignificance": "Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art19"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "21",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of life and personal liberty",
      "legalSignificance": "Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art21"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "32",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Remedies for enforcement of rights conferred by this Part",
      "legalSignificance": "Heart and soul of the Constitution (Dr. B.R. Ambedkar): Direct right to move the Supreme Court for enforcement of fundamental rights through writs of Habeas Corpus, Mandamus, Prohibition, Quo Warranto, and Certiorari.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art32"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "51A",
      "partTitle": "Fundamental Duties",
      "articleTitle": "Fundamental duties",
      "legalSignificance": "Enshrines Fundamental Duties of every citizen, including upholding sovereignty, renouncing practices derogatory to women, protecting the natural environment, and striving for excellence.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art51A"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "74",
      "partTitle": "The Union",
      "articleTitle": "Council of Ministers to aid and advise President",
      "legalSignificance": "Constitutional mandate establishing Council of Ministers headed by the Prime Minister to aid and advise the President of India.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art74"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "79",
      "partTitle": "The Union",
      "articleTitle": "Constitution of Parliament",
      "legalSignificance": "Establishes the Parliament of India, consisting of the President and two Houses (Council of States / Rajya Sabha and House of the People / Lok Sabha).",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art79"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "124",
      "partTitle": "The Union",
      "articleTitle": "Establishment and constitution of the Supreme Court",
      "legalSignificance": "Establishes the Supreme Court of India, defining its appointment of judges, tenure, independence, and highest judicial authority.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art124"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "324",
      "partTitle": "Elections",
      "articleTitle": "Superintendence, direction and control of elections to be vested in an Election Commission",
      "legalSignificance": "Vests the superintendence, direction, and control of all elections to Parliament and State Legislatures in an independent Election Commission of India.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art324"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "368",
      "partTitle": "Amendment of the Constitution",
      "articleTitle": "Power of Parliament to amend the Constitution and procedure therefor",
      "legalSignificance": "Defines the constituent power and procedure of Parliament to amend the Constitution, subject to the inviolable Basic Structure doctrine.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art368"
    },
    {
      "category": "General Awareness",
      "categorySlug": "general_awareness",
      "uiSlug": "general",
      "articleNo": "370",
      "partTitle": "Temporary, Transitional and Special Provisions",
      "articleTitle": "Temporary provisions with respect to the State of Jammu and Kashmir",
      "legalSignificance": "Historic temporary provisions governing the special status and constitutional relationship of the State of Jammu and Kashmir.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art370"
    }
  ],
  "labour_employment": [
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "16",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Equality of opportunity in matters of public employment",
      "legalSignificance": "Guarantees equality of opportunity for all citizens in matters of public employment and prohibits discrimination in state jobs.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art16"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "19",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of certain rights regarding freedom of speech, etc",
      "legalSignificance": "Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art19"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "21",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of life and personal liberty",
      "legalSignificance": "Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art21"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "23",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Prohibition of traffic in human beings and forced labour",
      "legalSignificance": "Strictly prohibits traffic in human beings, begar (forced labour), and other similar forms of exploitation as punishable criminal offences.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art23"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "24",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Prohibition of employment of children in factories, etc",
      "legalSignificance": "Prohibits employment of children below the age of 14 years in any factory, mine, or other hazardous employment.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art24"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "38",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "State to secure a social order for the promotion of welfare of the people",
      "legalSignificance": "Directs the State to secure a social order promoting welfare of the people and minimizing inequalities in income, status, and opportunity.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art38"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "39",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Certain principles of policy to be followed by the State",
      "legalSignificance": "Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art39"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "41",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Right to work, to education and to public assistance in certain cases",
      "legalSignificance": "Directs the State to make effective provision for securing right to work, education, and public assistance in cases of unemployment, old age, sickness, and disablement.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art41"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "42",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Provision for just and humane conditions of work and maternity relief",
      "legalSignificance": "Mandates the State to make provisions for securing just and humane conditions of work and for maternity relief for women.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art42"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "43",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Living wage, etc., for workers",
      "legalSignificance": "Directs the State to secure living wages, decent standard of life, and social and cultural opportunities for all agricultural and industrial workers.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art43"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "43A",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Participation of workers in management of industries",
      "legalSignificance": "Directs the State to take steps to secure the participation of workers in the management of undertakings and establishments.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art43A"
    },
    {
      "category": "Labour & Employment",
      "categorySlug": "labour_employment",
      "uiSlug": "employee",
      "articleNo": "43B",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Promotion of co-operative societies",
      "legalSignificance": "Promotes voluntary formation, autonomous functioning, and professional management of co-operative societies.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art43B"
    }
  ],
  "property_rental": [
    {
      "category": "Property & Rental",
      "categorySlug": "property_rental",
      "uiSlug": "property",
      "articleNo": "19",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of certain rights regarding freedom of speech, etc",
      "legalSignificance": "Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art19"
    },
    {
      "category": "Property & Rental",
      "categorySlug": "property_rental",
      "uiSlug": "property",
      "articleNo": "21",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of life and personal liberty",
      "legalSignificance": "Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art21"
    },
    {
      "category": "Property & Rental",
      "categorySlug": "property_rental",
      "uiSlug": "property",
      "articleNo": "26",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Freedom to manage religious affairs",
      "legalSignificance": "Provides freedom to manage religious affairs, establish institutions, and own and acquire movable and immovable property.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art26"
    },
    {
      "category": "Property & Rental",
      "categorySlug": "property_rental",
      "uiSlug": "property",
      "articleNo": "31A",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Saving of laws providing for acquisition of estates, etc",
      "legalSignificance": "Saves specific laws providing for state acquisition of estates and agrarian reforms from being challenged under fundamental rights.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art31A"
    },
    {
      "category": "Property & Rental",
      "categorySlug": "property_rental",
      "uiSlug": "property",
      "articleNo": "39",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Certain principles of policy to be followed by the State",
      "legalSignificance": "Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art39"
    },
    {
      "category": "Property & Rental",
      "categorySlug": "property_rental",
      "uiSlug": "property",
      "articleNo": "265",
      "partTitle": "Finance, Property, Contracts and Suits",
      "articleTitle": "Taxes not to be imposed save by authority of law",
      "legalSignificance": "Fundamental financial protection: No tax shall be levied or collected except by authority of law enacted by competent legislature.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art265"
    },
    {
      "category": "Property & Rental",
      "categorySlug": "property_rental",
      "uiSlug": "property",
      "articleNo": "300",
      "partTitle": "Finance, Property, Contracts and Suits",
      "articleTitle": "Suits and proceedings",
      "legalSignificance": "Provides constitutional authority for suits and legal proceedings by or against the Government of India and the Government of a State.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art300"
    },
    {
      "category": "Property & Rental",
      "categorySlug": "property_rental",
      "uiSlug": "property",
      "articleNo": "300A",
      "partTitle": "Finance, Property, Contracts and Suits",
      "articleTitle": "Persons not to be deprived of property save by authority of law",
      "legalSignificance": "No person shall be deprived of his property save by authority of law, establishing property as an inalienable constitutional human right.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art300A"
    }
  ],
  "traffic_rules": [
    {
      "category": "Traffic Rules",
      "categorySlug": "traffic_rules",
      "uiSlug": "traffic",
      "articleNo": "19",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of certain rights regarding freedom of speech, etc",
      "legalSignificance": "Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art19"
    },
    {
      "category": "Traffic Rules",
      "categorySlug": "traffic_rules",
      "uiSlug": "traffic",
      "articleNo": "21",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of life and personal liberty",
      "legalSignificance": "Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art21"
    },
    {
      "category": "Traffic Rules",
      "categorySlug": "traffic_rules",
      "uiSlug": "traffic",
      "articleNo": "48A",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Protection and improvement of environment and safeguarding of forests and wild life",
      "legalSignificance": "Mandates the State to protect and improve the environment, and to safeguard forests and wildlife of the country.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art48A"
    },
    {
      "category": "Traffic Rules",
      "categorySlug": "traffic_rules",
      "uiSlug": "traffic",
      "articleNo": "51A",
      "partTitle": "Fundamental Duties",
      "articleTitle": "Fundamental duties",
      "legalSignificance": "Enshrines Fundamental Duties of every citizen, including upholding sovereignty, renouncing practices derogatory to women, protecting the natural environment, and striving for excellence.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art51A"
    },
    {
      "category": "Traffic Rules",
      "categorySlug": "traffic_rules",
      "uiSlug": "traffic",
      "articleNo": "246",
      "partTitle": "Relations between the Union and the States",
      "articleTitle": "Subject-matter of laws made by Parliament and by the Legislatures of States",
      "legalSignificance": "Delineates legislative competence between Parliament (Union List) and State Legislatures (State & Concurrent Lists), governing motor vehicles, traffic, and police.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art246"
    }
  ],
  "women_child_safety": [
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "14",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Equality before law",
      "legalSignificance": "Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art14"
    },
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "15",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Prohibition of discrimination on grounds of religion, race, caste, sex or place of birth",
      "legalSignificance": "Prohibits discrimination on grounds of religion, race, caste, sex or place of birth, and empowers the State to make special provisions for women and children.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art15"
    },
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "21",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Protection of life and personal liberty",
      "legalSignificance": "Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art21"
    },
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "21A",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Right to education",
      "legalSignificance": "Direct constitutional guarantee mandating the State to provide free and compulsory education to all children aged 6 to 14 years.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art21A"
    },
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "23",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Prohibition of traffic in human beings and forced labour",
      "legalSignificance": "Strictly prohibits traffic in human beings, begar (forced labour), and other similar forms of exploitation as punishable criminal offences.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art23"
    },
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "24",
      "partTitle": "Fundamental Rights",
      "articleTitle": "Prohibition of employment of children in factories, etc",
      "legalSignificance": "Prohibits employment of children below the age of 14 years in any factory, mine, or other hazardous employment.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art24"
    },
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "39",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Certain principles of policy to be followed by the State",
      "legalSignificance": "Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art39"
    },
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "42",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Provision for just and humane conditions of work and maternity relief",
      "legalSignificance": "Mandates the State to make provisions for securing just and humane conditions of work and for maternity relief for women.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art42"
    },
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "45",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Provision for early childhood care and education to children below the age of six years",
      "legalSignificance": "Directs the State to provide early childhood care and education for all children until they complete the age of six years.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art45"
    },
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "46",
      "partTitle": "Directive Principles of State Policy",
      "articleTitle": "Promotion of educational and economic interests of Scheduled Castes, Scheduled Tribes and other weaker sections",
      "legalSignificance": "Directs the State to promote with special care the educational and economic interests of Scheduled Castes, Scheduled Tribes, and weaker sections, and protect them from social injustice.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art46"
    },
    {
      "category": "Women & Child Safety",
      "categorySlug": "women_child_safety",
      "uiSlug": "women",
      "articleNo": "51A",
      "partTitle": "Fundamental Duties",
      "articleTitle": "Fundamental duties",
      "legalSignificance": "Enshrines Fundamental Duties of every citizen, including upholding sovereignty, renouncing practices derogatory to women, protecting the natural environment, and striving for excellence.",
      "officialSource": "Constitution of India (Ministry of Law and Justice)",
      "officialUrl": "https://www.india.gov.in/my-government/constitution-india#art51A"
    }
  ]
};

// Normalize category slug to lookup key
export function normalizeCategorySlug(slug: string): string {
  const s = slug.toLowerCase().replace(/[- ]/g, "_");
  if (s === "civil" || s.includes("civil")) return "civil_matters";
  if (s === "consumer") return "consumer_rights";
  if (s === "criminal") return "criminal_law";
  if (s === "cyber") return "cyber_crime";
  if (s === "domestic") return "domestic_violence";
  if (s === "general") return "general_awareness";
  if (s === "employee" || s === "labour" || s === "labor") return "labour_employment";
  if (s === "property") return "property_rental";
  if (s === "traffic") return "traffic_rules";
  if (s === "women" || s === "child") return "women_child_safety";
  return s;
}

export function normalizeUiCategorySlug(slug: string): string {
  const s = slug.toLowerCase().replace(/[- ]/g, "_");
  if (s === "civil_matters") return "civil";
  if (s === "consumer_rights") return "consumer";
  if (s === "criminal_law") return "criminal";
  if (s === "cyber_crime") return "cyber";
  if (s === "domestic_violence") return "domestic";
  if (s === "general_awareness") return "general";
  if (s === "labour_employment" || s === "labor" || s === "labour") return "employee";
  if (s === "property_rental") return "property";
  if (s === "traffic_rules") return "traffic";
  if (s === "women_child_safety") return "women";
  return s;
}

export function getCanonicalCategoryName(slug: string): string | null {
  const norm = normalizeCategorySlug(slug);
  for (const [name, meta] of Object.entries(CONSTITUTION_CATEGORY_META)) {
    if (meta.slug === norm) return name;
  }
  return null;
}

export interface CategorySectionOption {
  key: string;
  type: "constitutional" | "statutory";
  sectionCode: string;
  title: string;
  label: string;
  groupLabel: string;
  subtitle?: string;
}

export interface CategorySectionLawItem {
  key: string;
  type: "constitutional" | "statutory";
  id?: string;
  category: string;
  actName: string;
  section: string;
  title: string;
  part?: string;
  partTitle?: string;
  description: string;
  bareActText?: string;
  classification?: string;
  punishment?: string;
  trialCourt?: string;
  officialSource: string;
  officialUrl: string;
  sectionUrl?: string;
}

function getCategoryStatutoryLaws(categorySlug: string) {
  const uiSlug = normalizeUiCategorySlug(categorySlug);
  const rightsDetail = RIGHTS_DATA[uiSlug];
  const fromRights = (rightsDetail?.laws || []).filter(
    (l) => !l.actName.toLowerCase().includes("constitution of india"),
  );

  // Also include matching entries from INDIAN_LAWS_DATABASE for this specific category if not already present
  const statuteCatMap: Record<string, string[]> = {
    employee: ["labor"],
    labor: ["labor"],
    consumer: ["consumer"],
    cyber: ["cyber"],
    women: ["women"],
    domestic: ["domestic"],
    property: ["property"],
    legalaid: ["legalaid"],
    scst: ["scst"],
    senior: ["senior"],
    child: ["child"],
  };
  const targetStatSlugs = statuteCatMap[uiSlug] || [];
  const fromStatutes = INDIAN_LAWS_DATABASE.filter(
    (st) =>
      targetStatSlugs.includes(st.categorySlug) &&
      !fromRights.some(
        (r) =>
          r.id === st.id ||
          (r.actName.toLowerCase() === st.actName.toLowerCase() &&
            r.section.toLowerCase() === st.section.toLowerCase()),
      ),
  );

  return { rightsDetail, fromRights, fromStatutes };
}

export function getLocalSectionsForCategory(categorySlug: string): CategorySectionOption[] {
  const norm = normalizeCategorySlug(categorySlug);
  const constArticles = CATEGORY_CONSTITUTION_LAWS[norm] || [];
  const options: CategorySectionOption[] = constArticles.map((art) => ({
    key: `art:${art.articleNo}`,
    type: "constitutional",
    sectionCode: `Article ${art.articleNo}`,
    title: art.articleTitle,
    label: `Article ${art.articleNo} — ${art.articleTitle}`,
    groupLabel: "Constitution of India (Articles)",
    subtitle: art.partTitle,
  }));

  const { fromRights, fromStatutes } = getCategoryStatutoryLaws(categorySlug);
  fromRights.forEach((law, idx) => {
    options.push({
      key: `stat:${idx}`,
      type: "statutory",
      sectionCode: law.section,
      title: law.actName,
      label: `${law.section} — ${law.actName}`,
      groupLabel: "Statutory Acts & Sections",
      subtitle: law.actName,
    });
  });

  fromStatutes.forEach((st) => {
    options.push({
      key: `statid:${st.id}`,
      type: "statutory",
      sectionCode: st.section,
      title: `${st.actName} (${st.sectionTitle})`,
      label: `${st.section} — ${st.actName}`,
      groupLabel: "Statutory Acts & Sections",
      subtitle: st.sectionTitle,
    });
  });

  return options;
}

export function getLocalSectionLaws(
  categorySlug: string,
  sectionKey: string,
): CategorySectionLawItem[] {
  const norm = normalizeCategorySlug(categorySlug);
  const canonicalName = getCanonicalCategoryName(categorySlug) || categorySlug;

  if (sectionKey.startsWith("art:")) {
    const artNo = sectionKey.slice(4).trim().toLowerCase();
    const matched = (CATEGORY_CONSTITUTION_LAWS[norm] || []).filter(
      (a) => a.articleNo.toLowerCase() === artNo,
    );
    return matched.map((a) => ({
      key: `art:${a.articleNo}`,
      type: "constitutional",
      category: a.category || canonicalName,
      actName: "Constitution of India",
      section: `Article ${a.articleNo}`,
      title: a.articleTitle,
      partTitle: a.partTitle,
      description: a.legalSignificance,
      bareActText: a.legalSignificance,
      classification: "Constitutional Provision",
      trialCourt: "Supreme Court (Art. 32) / High Court (Art. 226)",
      officialSource: a.officialSource,
      officialUrl: a.officialUrl,
      sectionUrl: `https://indiankanoon.org/search/?formInput=Article%20${encodeURIComponent(a.articleNo)}%20Constitution%20of%20India`,
    }));
  }

  const { rightsDetail, fromRights, fromStatutes } = getCategoryStatutoryLaws(categorySlug);

  if (sectionKey.startsWith("stat:")) {
    const idx = Number(sectionKey.slice(5));
    const law = Number.isInteger(idx) ? fromRights[idx] : undefined;
    if (!law) return [];
    return [
      {
        key: sectionKey,
        type: "statutory",
        id: law.id,
        category: rightsDetail?.title || canonicalName,
        actName: law.actName,
        section: law.section,
        title: `${law.actName} — ${law.section}`,
        description: law.description,
        bareActText: law.bareActText,
        classification: law.classification,
        punishment: law.punishment,
        trialCourt: law.trialCourt,
        officialSource: law.officialSource,
        officialUrl: getLawOfficialUrl(law),
        sectionUrl: getLawSectionUrl(law),
      },
    ];
  }

  if (sectionKey.startsWith("statid:")) {
    const statId = sectionKey.slice(7);
    const st = fromStatutes.find((s) => s.id === statId);
    if (!st) return [];
    return [
      {
        key: sectionKey,
        type: "statutory",
        id: st.id,
        category: st.category,
        actName: st.actName,
        section: st.section,
        title: st.sectionTitle,
        description: st.summary,
        bareActText: st.bareActText || st.whatIsTheLaw,
        classification: st.classification,
        punishment: st.punishment,
        trialCourt: st.trialCourt,
        officialSource: st.officialSource,
        officialUrl: st.officialUrl,
        sectionUrl: st.sectionUrl,
      },
    ];
  }

  return [];
}

export function getConstitutionLawsForCategory(categorySlug: string): CategoryConstitutionLaw[] {
  const norm = normalizeCategorySlug(categorySlug);
  return CATEGORY_CONSTITUTION_LAWS[norm] || [];
}

/**
 * Fetch ONLY the dropdown sections/articles belonging to a single specific category.
 */
export async function fetchCategorySections(categorySlug: string): Promise<{
  source: "supabase" | "backend_db" | "local_cache";
  sections: CategorySectionOption[];
}> {
  const norm = normalizeCategorySlug(categorySlug);
  const localSections = getLocalSectionsForCategory(categorySlug);

  // 1. Try Nitro same-origin /api/laws/category/:slug/sections first (no CORS overhead)
  try {
    const res = await fetch(`/api/laws/category/${norm}/sections`);
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.sections) && json.sections.length > 0) {
        return { source: "backend_db", sections: json.sections };
      }
    }
  } catch {
    // Fallback to Supabase
  }

  // 2. Try Supabase constitution_articles filtered strictly to this category
  const canonicalName = getCanonicalCategoryName(categorySlug);
  if (canonicalName) {
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      if (supabase) {
        const { data, error } = await supabase
          .from("constitution_articles" as any)
          .select("article_no, part_title, article_title")
          .ilike("categories", `%${canonicalName}%`);
        if (!error && data && data.length > 0) {
          const sorted = [...data].sort(
            (a: any, b: any) =>
              (parseInt(a.article_no, 10) || 0) - (parseInt(b.article_no, 10) || 0) ||
              String(a.article_no).localeCompare(String(b.article_no)),
          );
          const sbOptions: CategorySectionOption[] = sorted.map((d: any) => ({
            key: `art:${d.article_no}`,
            type: "constitutional",
            sectionCode: `Article ${d.article_no}`,
            title: d.article_title,
            label: `Article ${d.article_no} — ${d.article_title}`,
            groupLabel: "Constitution of India (Articles)",
            subtitle: d.part_title,
          }));
          const statutoryOnly = localSections.filter((s) => s.type === "statutory");
          return { source: "supabase", sections: [...sbOptions, ...statutoryOnly] };
        }
      }
    } catch {
      // Fallback to local cache
    }
  }

  return { source: "local_cache", sections: localSections };
}

/**
 * Fetch ONLY the respective law(s) for a specific category + selected section/article.
 */
export async function fetchCategorySectionLaws(
  categorySlug: string,
  sectionKey: string,
): Promise<{
  source: "supabase" | "backend_db" | "local_cache";
  laws: CategorySectionLawItem[];
}> {
  if (!sectionKey) return { source: "local_cache", laws: [] };
  const norm = normalizeCategorySlug(categorySlug);
  const canonicalName = getCanonicalCategoryName(categorySlug) || categorySlug;

  // Handle statid:* directly from local structured statute record
  if (sectionKey.startsWith("statid:")) {
    return { source: "local_cache", laws: getLocalSectionLaws(categorySlug, sectionKey) };
  }

  // 1. Try Nitro same-origin /api/laws/category/:slug?section=... (no CORS overhead)
  try {
    const res = await fetch(
      `/api/laws/category/${norm}?section=${encodeURIComponent(sectionKey)}`,
    );
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.laws) && json.laws.length > 0) {
        return { source: "backend_db", laws: json.laws };
      }
    }
  } catch {
    // Fallback to Supabase
  }

  // 2. If constitutional article, try Supabase constitution_articles filtered by category + article_no
  if (sectionKey.startsWith("art:") && canonicalName) {
    const artNo = sectionKey.slice(4).trim();
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      if (supabase) {
        const { data, error } = await supabase
          .from("constitution_articles" as any)
          .select("*")
          .eq("article_no", artNo)
          .ilike("categories", `%${canonicalName}%`);
        if (!error && data && data.length > 0) {
          const localMatch = (CATEGORY_CONSTITUTION_LAWS[norm] || []).find(
            (a) => a.articleNo.toLowerCase() === artNo.toLowerCase(),
          );
          const laws: CategorySectionLawItem[] = data.map((d: any) => {
            const sig =
              localMatch?.legalSignificance ||
              `Constitutional provision under ${d.part_title}: ${d.article_title}.`;
            return {
              key: `art:${d.article_no}`,
              type: "constitutional",
              category: canonicalName,
              actName: "Constitution of India",
              section: `Article ${d.article_no}`,
              title: d.article_title,
              part: d.part,
              partTitle: d.part_title,
              description: sig,
              bareActText: sig,
              classification: "Constitutional Provision",
              trialCourt: "Supreme Court (Art. 32) / High Court (Art. 226)",
              officialSource: d.official_source || "Constitution of India (Ministry of Law and Justice)",
              officialUrl:
                d.official_url ||
                `https://www.india.gov.in/my-government/constitution-india#art${d.article_no}`,
              sectionUrl: `https://indiankanoon.org/search/?formInput=Article%20${encodeURIComponent(d.article_no)}%20Constitution%20of%20India`,
            };
          });
          return { source: "supabase", laws };
        }
      }
    } catch {
      // Fallback to local cache
    }
  }

  // 4. Local category+section fallback
  return { source: "local_cache", laws: getLocalSectionLaws(categorySlug, sectionKey) };
}

export interface CommonLegalIssue {
  id: string;
  label: string;
  keyword: string;
  category: string;
  group: string;
}

export const COMMON_LEGAL_ISSUES: CommonLegalIssue[] = [
  // Workplace & Salary
  { id: "unpaid_salary", label: "Unpaid Salary / Wage Delay / Illegal Deduction", keyword: "salary delay", category: "employee", group: "Workplace & Salary" },
  { id: "wrongful_termination", label: "Wrongful Termination / Layoff / Retrenchment", keyword: "retrenchment", category: "employee", group: "Workplace & Salary" },
  { id: "gratuity_denial", label: "Gratuity Refusal After 5 Years Service", keyword: "gratuity", category: "employee", group: "Workplace & Salary" },
  { id: "forced_child_labour", label: "Forced Labour / Bonded Labour / Child Employment", keyword: "forced labour", category: "employee", group: "Workplace & Salary" },

  // Consumer & Cyber Fraud
  { id: "defective_product_refund", label: "Defective Product / Broken Phone / Refund Denied", keyword: "broken phone refund", category: "consumer", group: "Consumer & Cyber Fraud" },
  { id: "ecommerce_return", label: "Online Shopping / Amazon / Flipkart Return Refusal", keyword: "flipkart refund", category: "consumer", group: "Consumer & Cyber Fraud" },
  { id: "overcharging_mrp", label: "Overcharging Above MRP / Fake Weights / No Bill", keyword: "mrp overcharging", category: "consumer", group: "Consumer & Cyber Fraud" },
  { id: "upi_cyber_scam", label: "UPI / Bank Fraud / OTP & Phishing Scam (1930)", keyword: "upi cyber scam", category: "cyber", group: "Consumer & Cyber Fraud" },
  { id: "private_photo_leak", label: "Online Blackmail / Morphed or Private Photos Leaked", keyword: "photos leaked", category: "cyber", group: "Consumer & Cyber Fraud" },

  // Women, Family & Domestic
  { id: "domestic_violence", label: "Domestic Violence / Husband or In-Laws Abuse", keyword: "husband beating", category: "domestic", group: "Women, Family & Domestic" },
  { id: "dowry_harassment", label: "Dowry Demand / Cruelty / Stridhan Withheld", keyword: "dowry", category: "domestic", group: "Women, Family & Domestic" },
  { id: "maintenance_alimony", label: "Spouse / Child Monthly Maintenance & Alimony", keyword: "maintenance", category: "domestic", group: "Women, Family & Domestic" },
  { id: "workplace_posh", label: "Workplace Sexual Harassment (POSH / ICC Complaint)", keyword: "posh", category: "women", group: "Women, Family & Domestic" },
  { id: "stalking_modesty", label: "Physical or Cyber Stalking / Outraging Modesty", keyword: "stalking", category: "women", group: "Women, Family & Domestic" },
  { id: "maternity_leave", label: "Maternity Leave Denial / Pregnancy Dismissal", keyword: "maternity", category: "women", group: "Women, Family & Domestic" },
  { id: "child_abuse_pocso", label: "Child Sexual Abuse / Mandatory POCSO Reporting (1098)", keyword: "pocso", category: "child", group: "Women, Family & Domestic" },

  // Property & Senior Citizens
  { id: "builder_delay_rera", label: "Builder Flat Handover Delay / RERA Refund", keyword: "builder delay", category: "property", group: "Property & Senior Citizens" },
  { id: "ancestral_property", label: "Daughter Equal Share in Ancestral Property", keyword: "ancestral", category: "property", group: "Property & Senior Citizens" },
  { id: "property_deprivation", label: "Illegal Property Deprivation / Eviction Without Law (Art. 300A)", keyword: "deprived of property", category: "property", group: "Property & Senior Citizens" },
  { id: "senior_maintenance", label: "Senior Citizen Maintenance / Cancel Property Gift Deed", keyword: "senior citizen", category: "senior", group: "Property & Senior Citizens" },

  // Police, Courts, Traffic & Fundamental Rights
  { id: "arrest_rights", label: "Arbitrary Police Arrest / 24-Hr Magistrate Rule (Art. 22)", keyword: "arrest and detention", category: "criminal", group: "Police, Courts & Fundamental Rights" },
  { id: "night_arrest_women", label: "Women Arrest Rules / No Sunset-to-Sunrise Arrest", keyword: "police arrest woman", category: "women", group: "Police, Courts & Fundamental Rights" },
  { id: "free_legal_aid", label: "Free Lawyer / Cannot Afford Advocate (DLSA 15100)", keyword: "free lawyer", category: "legalaid", group: "Police, Courts & Fundamental Rights" },
  { id: "scst_atrocity", label: "Caste Abuse / SC-ST Atrocity / Mandatory FIR", keyword: "atrocity", category: "scst", group: "Police, Courts & Fundamental Rights" },
  { id: "writ_fundamental_rights", label: "Supreme Court / High Court Writ for Fundamental Rights", keyword: "writs", category: "civil", group: "Police, Courts & Fundamental Rights" },
  { id: "traffic_road_safety", label: "Traffic Rules, Motor Vehicles & Pollution Control (Art. 48A & 246)", keyword: "motor vehicles environment", category: "traffic", group: "Police, Courts & Fundamental Rights" },
];

export function searchConstitutionLawsByKeyword(
  query: string,
  category: string = "all",
): (CategorySectionLawItem & { matchScore?: number })[] {
  const cleanQ = query.trim().toLowerCase();
  if (!cleanQ) return [];

  const tokens = cleanQ.split(/\s+/).filter((t) => t.length > 2);
  const normCat = category && category !== "all" ? normalizeCategorySlug(category) : "all";
  const entries =
    normCat === "all"
      ? Object.entries(CATEGORY_CONSTITUTION_LAWS)
      : [[normCat, CATEGORY_CONSTITUTION_LAWS[normCat] || []] as const];

  const seen = new Set<string>();
  const scored: { item: CategorySectionLawItem & { matchScore?: number }; score: number }[] = [];

  for (const [, list] of entries) {
    for (const a of list) {
      const hayTitle = `${a.articleNo} article ${a.articleNo} ${a.articleTitle}`.toLowerCase();
      const hayBody = `${a.partTitle} ${a.legalSignificance} ${a.category}`.toLowerCase();
      let score = 0;
      if (hayTitle.includes(cleanQ)) score += 60;
      else if (hayBody.includes(cleanQ)) score += 30;
      let tokenHits = 0;
      for (const tok of tokens) {
        if (hayTitle.includes(tok)) {
          score += 20;
          tokenHits++;
        } else if (hayBody.includes(tok)) {
          score += 10;
          tokenHits++;
        }
      }
      if (cleanQ === `article ${a.articleNo}`.toLowerCase() || cleanQ === a.articleNo.toLowerCase()) {
        score += 100;
      }
      // Require strong match if multi-word query: either full phrase or at least half the tokens
      const minRequiredHits = tokens.length <= 1 ? 1 : Math.ceil(tokens.length / 2);
      if (score > 0 && (hayTitle.includes(cleanQ) || hayBody.includes(cleanQ) || tokenHits >= minRequiredHits)) {
        const dedupKey = `${a.articleNo}::${normCat === "all" ? "all" : a.categorySlug}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);
        scored.push({
          score,
          item: {
            key: `art:${a.articleNo}`,
            type: "constitutional",
            category: a.category,
            actName: "Constitution of India",
            section: `Article ${a.articleNo}`,
            title: a.articleTitle,
            partTitle: a.partTitle,
            description: a.legalSignificance,
            bareActText: a.legalSignificance,
            classification: "Constitutional Provision",
            trialCourt: "Supreme Court (Art. 32) / High Court (Art. 226)",
            officialSource: a.officialSource,
            officialUrl: a.officialUrl,
            sectionUrl: `https://indiankanoon.org/search/?formInput=Article%20${encodeURIComponent(a.articleNo)}%20Constitution%20of%20India`,
            matchScore: score,
          },
        });
      }
    }
  }

  return scored.sort((x, y) => y.score - x.score).map((x) => x.item);
}

/**
 * Live Fetcher: Attempts to fetch constitutional source laws from Supabase or Backend DB,
 * seamlessly falling back to high-fidelity offline cache.
 */
export async function fetchCategoryLaws(categorySlug: string): Promise<{
  source: "supabase" | "backend_db" | "local_cache";
  articles: CategoryConstitutionLaw[];
}> {
  const norm = normalizeCategorySlug(categorySlug);
  const canonicalName = getCanonicalCategoryName(categorySlug);

  // 1. Try Supabase constitution_articles (always exists in cloud DB, zero 404s)
  if (canonicalName) {
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      if (supabase) {
        const { data, error } = await supabase
          .from("constitution_articles" as any)
          .select("*")
          .ilike("categories", `%${canonicalName}%`);
        if (!error && data && data.length > 0) {
          const sorted = [...data].sort(
            (a: any, b: any) =>
              (parseInt(a.article_no, 10) || 0) - (parseInt(b.article_no, 10) || 0) ||
              String(a.article_no).localeCompare(String(b.article_no)),
          );
          const localList = CATEGORY_CONSTITUTION_LAWS[norm] || [];
          return {
            source: "supabase",
            articles: sorted.map((d: any) => {
              const localMatch = localList.find(
                (a) => a.articleNo.toLowerCase() === String(d.article_no).toLowerCase(),
              );
              return {
                category: canonicalName,
                categorySlug: norm,
                articleNo: d.article_no,
                partTitle: d.part_title,
                articleTitle: d.article_title,
                legalSignificance:
                  localMatch?.legalSignificance ||
                  `Constitutional provision under ${d.part_title}: ${d.article_title}.`,
                officialSource:
                  d.official_source || "Constitution of India (Ministry of Law and Justice)",
                officialUrl:
                  d.official_url ||
                  `https://www.india.gov.in/my-government/constitution-india#art${d.article_no}`,
              };
            }),
          };
        }
      }
    } catch {
      // Fallback to Nitro / local cache
    }
  }

  // 2. Try Nitro same-origin API
  try {
    const res = await fetch(`/api/laws/category/${norm}`);
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.articles) && json.articles.length > 0) {
        return {
          source: "backend_db",
          articles: json.articles,
        };
      }
    }
  } catch {
    // Fallback to local cache
  }

  // 3. Guaranteed Local Offline Cache
  return {
    source: "local_cache",
    articles: CATEGORY_CONSTITUTION_LAWS[norm] || []
  };
}

