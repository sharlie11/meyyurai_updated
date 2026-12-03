import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Phone,
  Navigation,
  Globe,
  Scale,
  HandHeart,
  Building2,
  Hospital,
  Shield,
  Home,
  Landmark,
  Brain,
  Users,
  Baby,
  BadgeCheck,
  Briefcase,
  Award,
  Sparkles,
  FileText,
  AlertCircle,
  ArrowUpRight,
  MapPin,
  CheckCircle2,
} from "lucide-react";
import { ScreenHeader } from "@/components/ScreenHeader";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/resources")({
  head: () => ({
    meta: [
      { title: "Resources & Legal Directory — Meyyurai" },
      {
        name: "description",
        content:
          "Search official statutory authorities, complaint portals, verified helplines, government schemes, DLSA legal-aid, and Bar Councils.",
      },
    ],
  }),
  component: ResourcesScreen,
});

const categories = [
  { id: "all", label: "All Services", icon: Globe },
  { id: "portal", label: "Complaint Portals", icon: Building2 },
  { id: "authority", label: "Official Authorities", icon: Landmark },
  { id: "scheme", label: "Govt Schemes", icon: Award },
  { id: "legal", label: "Legal Aid & DLSA", icon: Scale },
  { id: "bar", label: "Bar Councils & Panels", icon: Briefcase },
  { id: "police", label: "Police & Emergency", icon: Shield },
  { id: "women", label: "Women Support", icon: Users },
  { id: "child", label: "Child Protection", icon: Baby },
  { id: "hospital", label: "Healthcare & Hospitals", icon: Hospital },
  { id: "mental", label: "Mental Health", icon: Brain },
  { id: "shelter", label: "Shelters & Rehab", icon: Home },
  { id: "ngo", label: "Verified NGOs", icon: HandHeart },
] as const;

type Cat = (typeof categories)[number]["id"];

export const jurisdictions = [
  "All Jurisdictions",
  "National",
  "Tamil Nadu",
  "Delhi",
  "Karnataka",
  "Maharashtra",
] as const;

export type Jurisdiction = (typeof jurisdictions)[number];

export type Resource = {
  id?: string;
  name: string;
  cat: Cat;
  jurisdiction: Jurisdiction;
  distance: string;
  phone: string;
  website?: string;
  address: string;
  operating_hours?: string;
  badge?: string;
  why_contact: string;
  how_to_approach: string;
  required_docs: string[];
  escalation_path: string;
};

const verifiedDirectoryResources: Resource[] = [
  // --- 1. OFFICIAL STATUTORY COMPLAINT PORTALS ---
  {
    name: "National Consumer Helpline (NCH / INGRAM Grievance Portal)",
    cat: "portal",
    jurisdiction: "National",
    badge: "Dept of Consumer Affairs, GoI",
    distance: "Nationwide Central Portal",
    phone: "1915",
    website: "https://consumerhelpline.gov.in",
    address: "Department of Consumer Affairs, Krishi Bhawan, New Delhi - 110001 | INGRAM Integrated Grievance Redressal",
    operating_hours: "8:00 AM - 8:00 PM (Mon-Sat, Toll-Free 1915)",
    why_contact: "Defective products, refusal of warranty, e-commerce refund delays, unfair trade practices under Consumer Protection Act 2019.",
    how_to_approach: "Call toll-free 1915 or register online at consumerhelpline.gov.in with invoice and seller communication proof.",
    required_docs: ["Purchase invoice / bill", "Warranty card / proof", "Communication with seller / email thread", "Payment receipt / UPI transaction ID"],
    escalation_path: "District Consumer Disputes Redressal Commission (DCDRC via e-Daakhil) -> State Commission -> National Commission (NCDRC).",
  },
  {
    name: "e-Daakhil Consumer Disputes Redressal Portal",
    cat: "portal",
    jurisdiction: "National",
    badge: "National Consumer Commission (NCDRC)",
    distance: "Nationwide Online Filing",
    phone: "011-24300614",
    website: "https://edaakhil.nic.in",
    address: "National Consumer Disputes Redressal Commission, Upbhokta Nyay Bhawan, INA, New Delhi - 110023",
    operating_hours: "24x7 Online Filing for District, State & National Commissions",
    why_contact: "Formal legal consumer complaint filing without needing physically to visit District, State, or National Consumer Commissions.",
    how_to_approach: "Register an account on edaakhil.nic.in, choose appropriate commission based on claim value, pay nominal court fee online, and submit petition.",
    required_docs: ["Formal complaint petition with affidavit", "Proof of transaction / invoice", "Legal notice copy sent to opposite party", "Postal tracking / proof of notice delivery"],
    escalation_path: "District Commission (< ₹50 Lakh) -> State Commission (₹50 Lakh to ₹2 Cr) -> NCDRC (> ₹2 Cr) -> Supreme Court of India.",
  },
  {
    name: "National Cyber Crime Reporting Portal (I4C)",
    cat: "portal",
    jurisdiction: "National",
    badge: "Ministry of Home Affairs (MHA)",
    distance: "Nationwide Cyber Cell",
    phone: "1930",
    website: "https://cybercrime.gov.in",
    address: "Indian Cyber Crime Coordination Centre (I4C), MHA, New Delhi | Immediate Financial Freeze & FIR",
    operating_hours: "24x7 Financial Fraud Helpline (Dial 1930 within Golden Hour)",
    why_contact: "Financial fraud, phishing, OTP compromise, identity theft, unauthorized bank transfers, and online women/child abuse under IT Act 2000.",
    how_to_approach: "Immediately dial 1930 within 2 hours of fraud for bank account freeze; lodge detailed FIR report at cybercrime.gov.in.",
    required_docs: ["Bank statement showing debit entry", "Transaction UTR / Reference number", "Screenshots of phishing SMS / WhatsApp / URL", "Suspect mobile number / UPI handle"],
    escalation_path: "Superintendent of Police (Cyber Crime) -> State Cyber Appellate Officer -> High Court Criminal Petition.",
  },
  {
    name: "CPGRAMS (Centralized Public Grievance Redress and Monitoring System)",
    cat: "portal",
    jurisdiction: "National",
    badge: "DARPG Central Grievance Portal",
    distance: "All Central & State Ministries",
    phone: "1800-11-0031",
    website: "https://pgportal.gov.in",
    address: "Department of Administrative Reforms and Public Grievances, Sardar Patel Bhawan, New Delhi",
    operating_hours: "24x7 Citizen Grievance Portal with 30-Day Resolution Mandate",
    why_contact: "Grievances regarding government service delivery, delayed pension, passport delays, railway or banking ombudsman non-compliance.",
    how_to_approach: "Submit online complaint at pgportal.gov.in selecting the relevant ministry/department with reference numbers.",
    required_docs: ["Government application reference number", "Previous correspondence with department", "Identity proof"],
    escalation_path: "First Appellate Authority in Department -> Director of Public Grievances -> Central Administrative Tribunal (CAT).",
  },
  {
    name: "SHe-Box (Sexual Harassment electronic Box - Workplace Safety)",
    cat: "portal",
    jurisdiction: "National",
    badge: "Ministry of Women & Child Development",
    distance: "Nationwide POSH Redressal",
    phone: "011-23386423",
    website: "https://shebox.wcd.gov.in",
    address: "Ministry of Women and Child Development, Shastri Bhawan, New Delhi | POSH Act Internal Committee Monitoring",
    operating_hours: "24x7 Direct Complaint Filing to Ministry & Internal Committees",
    why_contact: "Workplace sexual harassment in organized/unorganized sectors under POSH Act 2013 where employer lacks ICC or fails inquiry.",
    how_to_approach: "Submit complaint on shebox.wcd.gov.in; it is automatically routed directly to employer's Internal Committee (IC) and District Officer.",
    required_docs: ["Written description of incident(s) with dates/times", "Evidence: emails, messages, witness statements", "Employer / Company registration details"],
    escalation_path: "Local Committee (LC via District Collector) -> Labour Court / Industrial Tribunal under Section 18 POSH Act.",
  },
  {
    name: "SAMADHAN Industrial & Labour Dispute Resolution Portal",
    cat: "portal",
    jurisdiction: "National",
    badge: "Ministry of Labour & Employment",
    distance: "Central Labour Commissioner",
    phone: "14489",
    website: "https://samadhan.labour.gov.in",
    address: "Chief Labour Commissioner (Central), Shram Shakti Bhawan, Rafi Marg, New Delhi - 110001",
    operating_hours: "9:30 AM - 6:00 PM (Conciliation, Gratuity & Unpaid Wage Redressal)",
    why_contact: "Unpaid salary, illegal termination, forced resignation, bond enforcement, gratuity denial under Code on Wages 2019.",
    how_to_approach: "File online dispute petition on samadhan.labour.gov.in for conciliation proceedings before Conciliation Officer.",
    required_docs: ["Employment letter / contract", "Bank statement of unpaid months", "Termination letter / resignation refusal", "Pay slips"],
    escalation_path: "Conciliation Officer -> Failure Report -> Labour Court / Industrial Tribunal (Section 10 Industrial Disputes Act).",
  },

  // --- 2. STATUTORY AUTHORITIES ---
  {
    name: "National Legal Services Authority (NALSA Statutory Apex Body)",
    cat: "authority",
    jurisdiction: "National",
    badge: "Supreme Court Statutory Body",
    distance: "Nationwide Apex Legal Aid",
    phone: "15100",
    website: "https://nalsa.gov.in",
    address: "B Block, Additional Building Complex, Supreme Court of India, New Delhi - 110001",
    operating_hours: "24x7 Toll-Free National Legal Aid Helpline (15100)",
    why_contact: "Free lawyer representation for women, children, SC/ST, custody undertrials, disaster victims, and persons earning < ₹3-5 Lakh/year.",
    how_to_approach: "Dial toll-free 15100 anytime or submit application online at nalsa.gov.in / front office of nearest court.",
    required_docs: ["Case court papers (FIR / summons / notice)", "Identity proof (Aadhaar / Voter ID)", "Income certificate (exempt for women & custody undertrials)"],
    escalation_path: "Member Secretary NALSA -> Hon'ble Executive Chairman NALSA (Senior Judge, Supreme Court).",
  },
  {
    name: "National Commission for Women (NCW Statutory Body)",
    cat: "authority",
    jurisdiction: "National",
    badge: "Statutory Apex Body for Women Rights",
    distance: "Nationwide Jurisdiction",
    phone: "7827170170",
    website: "https://ncw.nic.in",
    address: "Plot No. 21, Jasola Institutional Area, New Delhi - 110025 | 24x7 Women Domestic Violence & Harassment Cell",
    operating_hours: "24x7 Women Helpline (7827170170) & Office Hours (9am-5:30pm)",
    why_contact: "Severe domestic violence, dowry harassment, police inaction on rape/molestation FIRs, NRI marital abandonment.",
    how_to_approach: "Call 7827170170 (24x7) or submit online complaint on ncw.nic.in. NCW summons police officers & conducts hearings.",
    required_docs: ["Complaint letter detailing facts and police station visited", "Copy of CSR / FIR (if filed)", "Medical / injury report (if physical abuse)"],
    escalation_path: "Member Secretary NCW -> Inquiry Committee under Section 10 National Commission for Women Act 1990.",
  },
  {
    name: "National Human Rights Commission (NHRC Statutory Watchdog)",
    cat: "authority",
    jurisdiction: "National",
    badge: "Protection of Human Rights Act 1993",
    distance: "Apex Human Rights Commission",
    phone: "14433",
    website: "https://nhrc.nic.in",
    address: "Manav Adhikar Bhawan, Block-C, GPO Complex, INA, New Delhi - 110023 | Police Excess & Custodial Violence",
    operating_hours: "9:30 AM - 6:00 PM (Toll-Free 14433)",
    why_contact: "Custodial torture, encounter killings, illegal police detention, bonded labour, gross state human rights violations.",
    how_to_approach: "Register complaint at hrcnet.nic.in or call 14433 within 1 year of the alleged violation date.",
    required_docs: ["Affidavit stating facts", "Arrest memo / medical examination report", "Police complaint copies"],
    escalation_path: "Full Commission Hearing -> Direct recommendation for state compensation & prosecution under Section 18 PHRA.",
  },
  {
    name: "National Commission for Protection of Child Rights (NCPCR / E-BaalNidan)",
    cat: "authority",
    jurisdiction: "National",
    badge: "Statutory Apex Body for Child Rights",
    distance: "Nationwide Child Rights",
    phone: "011-23478200",
    website: "https://ebaalnidan.nic.in",
    address: "5th Floor, Chanderlok Building, 36 Janpath, New Delhi - 110001 | POCSO & Juvenile Justice Enforcement",
    operating_hours: "9:30 AM - 5:30 PM (POCSO & Child Labour Enforcement)",
    why_contact: "POCSO violations, child labour, school corporal punishment, denied RTE quota admissions, child trafficking.",
    how_to_approach: "Lodge complaint on ebaalnidan.nic.in or dial 1098. NCPCR has powers of a Civil Court to summon officials.",
    required_docs: ["Incident details", "Child birth certificate / age proof", "School / police records (if available)"],
    escalation_path: "Child Welfare Committee (CWC) -> Special Court for POCSO Act -> High Court Division Bench.",
  },
  {
    name: "Central Information Commission (CIC - RTI Statutory Authority)",
    cat: "authority",
    jurisdiction: "National",
    badge: "Right to Information Act 2005",
    distance: "Apex RTI Appellate Commission",
    phone: "011-26186535",
    website: "https://cic.gov.in",
    address: "Baba Gangnath Marg, Munirka, New Delhi - 110067 | Second Appeals & Penalty Hearings",
    operating_hours: "9:30 AM - 5:30 PM (Mon-Fri)",
    why_contact: "When Central Public Information Officer (CPIO) refuses information or First Appellate Authority dismisses RTI appeal.",
    how_to_approach: "File Second Appeal online on cic.gov.in within 90 days of First Appellate Authority order.",
    required_docs: ["Original RTI Application (Form A)", "CPIO reply (if received)", "First Appeal copy", "First Appellate Authority order"],
    escalation_path: "Information Commissioner -> Chief Information Commissioner -> High Court (Writ Jurisdiction under Article 226).",
  },
  {
    name: "Tamil Nadu Chief Minister Public Grievance Helpline (1100)",
    cat: "authority",
    jurisdiction: "Tamil Nadu",
    badge: "State Public Grievance Cell",
    distance: "Tamil Nadu State-wide",
    phone: "1100",
    website: "https://cmhelpline.tnega.org",
    address: "TNeGA Secretariat, Fort St. George, Chennai - 600009 | Special Officer CM Cell",
    operating_hours: "24x7 Public Grievance Helpline",
    why_contact: "Civic grievances, patta/chitta delays, police station FIR refusal, ration card issues in Tamil Nadu.",
    how_to_approach: "Dial 1100 from any mobile in Tamil Nadu or register grievance on cmhelpline.tnega.org with ticket tracking.",
    required_docs: ["Previous petition / acknowledgment number", "Aadhaar / Ration Card number", "Brief summary of grievance"],
    escalation_path: "District Revenue Officer (DRO) -> District Collector -> Chief Minister's Special Cell.",
  },

  // --- 3. GOVERNMENT WELFARE & LEGAL SCHEMES ---
  {
    name: "One Stop Centre (Sakhi Scheme - Nirbhaya Fund)",
    cat: "scheme",
    jurisdiction: "National",
    badge: "Nirbhaya Fund Centrally Sponsored Scheme",
    distance: "In Every District Hospital Campus Across India",
    phone: "181",
    website: "https://wcd.nic.in/schemes/one-stop-centre-scheme-1",
    address: "District Govt Hospital Campuses Nationwide | Emergency Medical, Police FIR, Shelter & Legal Aid Under One Roof",
    operating_hours: "24x7 / 365 Days Immediate Emergency Admission & Trauma Counseling",
    why_contact: "Integrated support for women affected by violence: medical aid, police facilitation, psycho-social counseling, legal aid & temporary shelter.",
    how_to_approach: "Walk in directly to the OSC in any District Govt Hospital or dial 181 for ambulance/rescue dispatch.",
    required_docs: ["No mandatory documents required for emergency intake; identity proof if available"],
    escalation_path: "District Social Welfare Officer (DSWO) -> District Magistrate / Collector -> State Women & Child Dept.",
  },
  {
    name: "Tele-Law: Mainstreaming Legal Aid to the Marginalized (Dept of Justice)",
    cat: "scheme",
    jurisdiction: "National",
    badge: "Ministry of Law & Justice Scheme",
    distance: "Available at All 4.5 Lakh+ Gram Panchayat CSCs",
    phone: "15100",
    website: "https://tele-law.in",
    address: "Department of Justice, Jaisalmer House, New Delhi | Free Video Consultation with Panel Advocates via Village CSCs",
    operating_hours: "9:00 AM - 6:00 PM (Mon-Sat at Common Service Centres)",
    why_contact: "Pre-litigation legal advice from panel lawyers on land disputes, matrimonial discord, wages, and social schemes before going to court.",
    how_to_approach: "Visit nearest village Common Service Centre (CSC) or register on Tele-Law Citizen Mobile App for free video consultation.",
    required_docs: ["Brief summary of dispute", "Aadhaar card / contact mobile number"],
    escalation_path: "Village VLE -> District Legal Services Authority (DLSA Panel Lawyer Assignment).",
  },
  {
    name: "Legal Aid Defense Counsel System (LADCS - NALSA)",
    cat: "scheme",
    jurisdiction: "National",
    badge: "NALSA Free Criminal Defense Scheme",
    distance: "District Court Complexes Nationwide",
    phone: "15100",
    website: "https://nalsa.gov.in/schemes/legal-aid-defense-counsel-system",
    address: "District Legal Services Authority (DLSA) | Free Whole-Time Criminal Defense Advocates for Accused/Undertrials",
    operating_hours: "10:00 AM - 5:00 PM (District Court Working Hours)",
    why_contact: "Dedicated defense counsel for undertrials and accused in custody who cannot afford private advocates from arrest to appeal.",
    how_to_approach: "Request Magistrate at remand hearing or approach DLSA office located within District Court complex.",
    required_docs: ["Remand memo / FIR copy", "Custody certificate from jail superintendent (if in prison)", "Legal aid application Form 1"],
    escalation_path: "Secretary DLSA (Senior Civil Judge) -> Principal District & Sessions Judge.",
  },
  {
    name: "Pradhan Mantri Matru Vandana Yojana (PMMVY Maternity Benefit)",
    cat: "scheme",
    jurisdiction: "National",
    badge: "National Food Security Act 2013 Scheme",
    distance: "Anganwadi & Primary Health Centres",
    phone: "011-23382393",
    website: "https://pmmvy.wcd.gov.in",
    address: "Ministry of Women and Child Development | ₹5,000 Direct Cash Transfer for Pregnant & Lactating Mothers",
    operating_hours: "9:30 AM - 5:30 PM (DBT Direct Bank Transfer Support)",
    why_contact: "Cash incentive of ₹5,000 for wage compensation during pregnancy and childbirth to ensure maternal nutrition.",
    how_to_approach: "Register at local Anganwadi Centre (AWC) or approved health facility within 150 days of pregnancy.",
    required_docs: ["Mother-Child Protection (MCP) card", "Aadhaar cards of mother and husband", "Bank account linked with Aadhaar"],
    escalation_path: "Child Development Project Officer (CDPO) -> District Social Welfare Officer.",
  },
  {
    name: "Ayushman Bharat - PM-JAY (National Health Protection Scheme)",
    cat: "scheme",
    jurisdiction: "National",
    badge: "National Health Authority Scheme",
    distance: "Empanelled Hospitals Nationwide",
    phone: "14555",
    website: "https://pmjay.gov.in",
    address: "National Health Authority, 9th Floor, Tower-l, Jeevan Bharati Building, Connaught Place, New Delhi",
    operating_hours: "24x7 Toll-Free Cashless Healthcare (Up to ₹5 Lakh per Family per Year)",
    why_contact: "Cashless secondary and tertiary hospitalization cover up to ₹5 Lakh per family per year for bottom 40% vulnerable families.",
    how_to_approach: "Check eligibility at mera.pmjay.gov.in or visit Ayushman Mitra kiosk at any empanelled public or private hospital.",
    required_docs: ["Ayushman Card / Ration Card", "Aadhaar Card of patient"],
    escalation_path: "District Grievance Nodal Officer (DGNO) -> State Health Agency (SHA) -> National Health Authority.",
  },

  // --- 4. STATUTORY FREE LEGAL AID (SLSA & DLSA) ---
  {
    name: "District Legal Services Authority (DLSA Chennai)",
    cat: "legal",
    jurisdiction: "Tamil Nadu",
    badge: "Statutory Legal Services Authorities Act",
    distance: "High Court Campus, Chennai",
    phone: "044-25342441",
    website: "https://hcmadras.tn.gov.in/slsa",
    address: "City Civil Court Buildings, High Court Campus, Chennai - 600104 | Officer: Secretary & Senior Civil Judge",
    operating_hours: "10:00 AM - 5:45 PM (Mon-Sat, Free Lawyer Assignment & Lok Adalat)",
    why_contact: "Free advocate assignment for civil, family, maintenance, and criminal cases in Chennai subordinate courts.",
    how_to_approach: "Walk into DLSA office, City Civil Court buildings, High Court campus; meet Front Office Duty Advocate.",
    required_docs: ["Case summons / notice / police report", "Income declaration or proof of eligibility category (SC/ST/Woman)", "Aadhaar card"],
    escalation_path: "Secretary DLSA -> Chairman DLSA (Principal District Judge) -> TNSLSA.",
  },
  {
    name: "Tamil Nadu State Legal Services Authority (TNSLSA)",
    cat: "legal",
    jurisdiction: "Tamil Nadu",
    badge: "Apex State Legal Aid Authority",
    distance: "High Court Complex, Chennai",
    phone: "044-25342834",
    website: "https://slsa.tn.gov.in",
    address: "North Fort Road, High Court Complex, Chennai - 600104 | Victim Compensation & Free Legal Representation",
    operating_hours: "10:00 AM - 5:45 PM (Free Legal Representation for Women, SC/ST, & Poor)",
    why_contact: "Victim compensation under Section 357A CrPC / 396 BNSS, High Court legal representation, prison legal clinics.",
    how_to_approach: "Submit representation at TNSLSA office or apply through taluk/district committee.",
    required_docs: ["High Court impugned order copy", "Victim compensation petition with medical/FIR evidence", "Income/Category certificate"],
    escalation_path: "Member Secretary TNSLSA -> Hon'ble Executive Chairman TNSLSA (Judge, Madras High Court).",
  },
  {
    name: "Delhi State Legal Services Authority (DSLSA)",
    cat: "legal",
    jurisdiction: "Delhi",
    badge: "Statutory Legal Aid Authority",
    distance: "Patiala House Courts, New Delhi",
    phone: "1516",
    website: "https://dslsa.org",
    address: "Central Office, Pre-Fab Building, Patiala House Courts, New Delhi - 110001",
    operating_hours: "24x7 Legal Aid Helpline (1516)",
    why_contact: "Free legal representation, legal clinics in all Delhi police stations, victim compensation, Lok Adalats.",
    how_to_approach: "Dial 1516 (24x7) or visit Legal Aid Helpdesks in any Delhi District Court Complex (Tis Hazari, Saket, Rohini, Karkardooma).",
    required_docs: ["Case documents / FIR copy", "Identity proof", "Income declaration (< ₹3 Lakh/year or exempt category)"],
    escalation_path: "Secretary DSLSA -> Member Secretary DSLSA -> Hon'ble Executive Chairman DSLSA.",
  },
  {
    name: "Karnataka State Legal Services Authority (KSLSA)",
    cat: "legal",
    jurisdiction: "Karnataka",
    badge: "Statutory Legal Aid Authority",
    distance: "High Court Building, Bengaluru",
    phone: "1800-425-90900",
    website: "https://kslsa.kar.nic.in",
    address: "Nyaya Degula, 1st Floor, H. Siddaiah Road, Bengaluru - 560027",
    operating_hours: "10:00 AM - 5:30 PM (Working Days)",
    why_contact: "Free advocate appointment for courts across Karnataka, land dispute mediation, Mega Lok Adalats.",
    how_to_approach: "Visit Nyaya Degula front office or call 1800-425-90900.",
    required_docs: ["Summons / Notice", "Income Certificate (< ₹3 Lakh/year or SC/ST/Woman)", "Aadhaar Card"],
    escalation_path: "Member Secretary KSLSA -> Hon'ble Executive Chairman KSLSA.",
  },
  {
    name: "Maharashtra State Legal Services Authority (MSLSA)",
    cat: "legal",
    jurisdiction: "Maharashtra",
    badge: "Statutory Legal Aid Authority",
    distance: "Bombay High Court PWD Building, Mumbai",
    phone: "022-22691358",
    website: "https://legalservices.maharashtra.gov.in",
    address: "105, P.W.D. Building, High Court, Fort, Mumbai - 400032",
    operating_hours: "10:00 AM - 5:30 PM (Mon-Sat)",
    why_contact: "Free advocate panel appointment, jail legal aid, victim compensation scheme in Maharashtra.",
    how_to_approach: "Approach MSLSA central desk or DLSA desk in City Civil & Sessions Court, Mumbai.",
    required_docs: ["Court petition copies", "Income certificate", "Identity card"],
    escalation_path: "Member Secretary MSLSA -> Hon'ble Executive Chairman MSLSA.",
  },

  // --- 5. STATUTORY BAR COUNCILS & OFFICIAL PANELS ---
  {
    name: "Bar Council of India (BCI - Statutory Apex Body)",
    cat: "bar",
    jurisdiction: "National",
    badge: "Advocates Act 1961 Apex Body",
    distance: "Rouse Avenue, New Delhi",
    phone: "011-49225000",
    website: "https://www.barcouncilofindia.org",
    address: "21, Rouse Avenue Institutional Area, Near Bal Bhawan, New Delhi - 110002",
    operating_hours: "10:00 AM - 5:00 PM (Mon-Fri)",
    why_contact: "Professional misconduct complaints against advocates, enrollment appeals, legal profession regulatory grievances.",
    how_to_approach: "Submit formal complaint with notarized affidavit under Section 35/36 of Advocates Act 1961.",
    required_docs: ["Formal complaint in Form A with affidavit", "Vakalatnama copy", "Proof of advocate professional misconduct / fee receipt"],
    escalation_path: "Disciplinary Committee of BCI -> Appeal to Supreme Court of India under Section 38 Advocates Act.",
  },
  {
    name: "Supreme Court Legal Services Committee (SCLSC)",
    cat: "bar",
    jurisdiction: "National",
    badge: "Supreme Court Panel Advocates",
    distance: "Supreme Court Campus, New Delhi",
    phone: "011-23388313",
    website: "https://sclsc.nic.in",
    address: "108, Lawyers Chambers, Supreme Court of India, New Delhi - 110001",
    operating_hours: "10:00 AM - 5:00 PM (Working Days)",
    why_contact: "Free Senior Advocates and Advocate-on-Record (AOR) panel appointment for Special Leave Petitions (SLPs) and appeals in Supreme Court.",
    how_to_approach: "Apply online at sclsc.nic.in or send papers by registered post / in-person at SCLSC office.",
    required_docs: ["Certified copy of High Court judgment", "Vakalatnama in prescribed SCLSC format", "Custody certificate (if in jail)", "Income certificate"],
    escalation_path: "Secretary SCLSC -> Chairman SCLSC (Hon'ble Supreme Court Judge).",
  },
  {
    name: "Bar Council of Tamil Nadu & Puducherry",
    cat: "bar",
    jurisdiction: "Tamil Nadu",
    badge: "State Statutory Bar Council",
    distance: "High Court Campus, Chennai",
    phone: "044-25342778",
    website: "https://barcounciloftamilnadupuducherry.org",
    address: "High Court Campus, Chennai - 600104 | Advocates Act Statutory State Regulator",
    operating_hours: "10:00 AM - 5:30 PM (Mon-Fri)",
    why_contact: "Verify advocate enrollment status, report advocate professional misconduct or fraud, legal verification.",
    how_to_approach: "Submit signed petition with documentary evidence at enrollment counter or disciplinary secretariat.",
    required_docs: ["Advocate enrollment number (if known)", "Documentary proof of professional grievance", "Affidavit"],
    escalation_path: "Disciplinary Committee of State Bar Council -> Bar Council of India (New Delhi).",
  },
  {
    name: "High Court Legal Services Committee (HCLSC Madras)",
    cat: "bar",
    jurisdiction: "Tamil Nadu",
    badge: "High Court Panel Committee",
    distance: "Madras High Court Campus",
    phone: "044-25342834",
    website: "https://hcmadras.tn.gov.in/slsa",
    address: "North Fort Road, High Court Buildings, Chennai - 600104",
    operating_hours: "10:00 AM - 5:45 PM (Court Days)",
    why_contact: "Appoint free High Court panel lawyer for civil revisions, criminal appeals, writ petitions, and bail applications.",
    how_to_approach: "Approach HCLSC front desk with certified copy of lower court order and proof of eligibility.",
    required_docs: ["Certified copy of trial court order / decree", "Proof of income / eligibility category", "Identity proof"],
    escalation_path: "Chairman HCLSC (Sitting Judge, High Court) -> Hon'ble Chief Justice.",
  },

  // --- 6. HEALTHCARE & EMERGENCY MEDICAL CENTERS ---
  {
    name: "Rajiv Gandhi Govt General Hospital (RGGGH 24x7 Emergency Trauma)",
    cat: "hospital",
    jurisdiction: "Tamil Nadu",
    badge: "Govt Medical College Hospital",
    distance: "Park Town, Chennai",
    phone: "044-25305000",
    website: "https://rgggh.tn.gov.in",
    address: "EVR Periyar Salai, Park Town, Chennai - 600003 | 24x7 Emergency Trauma & Women Ward",
    operating_hours: "24x7 Emergency Trauma Center",
    why_contact: "Immediate critical emergency trauma care, forensic medical examination (MLC), burns unit, and police case admissions.",
    how_to_approach: "Walk in directly to Casualty / Trauma Ward or arrive via 108 ambulance.",
    required_docs: ["No mandatory documents for emergency admission; MLC will be registered by Casualty Medical Officer"],
    escalation_path: "Resident Medical Officer (RMO) -> Dean, Madras Medical College.",
  },
  {
    name: "Institute of Mental Health (IMH 24x7 Tele-MANAS Center)",
    cat: "mental",
    jurisdiction: "Tamil Nadu",
    badge: "State Centre of Excellence",
    distance: "Kilpauk, Chennai",
    phone: "14416",
    website: "https://imh.tn.gov.in",
    address: "Medavakkam Tank Road, Kilpauk, Chennai - 600010 | Psychiatric Care & Crisis Counseling",
    operating_hours: "24x7 Toll-Free Mental Healthcare (Dial 14416)",
    why_contact: "Acute psychological distress, depression, suicide ideation crisis, psychiatric admissions under Mental Healthcare Act 2017.",
    how_to_approach: "Dial toll-free 14416 anytime (24x7) for immediate counselor support or visit IMH emergency psychiatry OPD.",
    required_docs: ["Patient identity card / previous psychiatric prescriptions (if available)"],
    escalation_path: "Duty Psychiatrist -> Director, Institute of Mental Health.",
  },
  {
    name: "Apollo Hospitals 24x7 Emergency Trauma Service",
    cat: "hospital",
    jurisdiction: "Tamil Nadu",
    badge: "NABH Accredited Tertiary Center",
    distance: "Thousand Lights, Chennai",
    phone: "1066",
    website: "https://apollohospitals.com",
    address: "21 Greams Lane, Thousand Lights, Chennai - 600006 | Emergency ICU & Ambulance Dispatch",
    operating_hours: "24x7 Emergency Care",
    why_contact: "Advanced emergency tertiary care, neuro-trauma, cardiac arrest, stroke golden-hour intervention.",
    how_to_approach: "Dial 1066 for immediate ambulance dispatch or walk into Emergency Room.",
    required_docs: ["Identity proof, insurance TPA card / policy number (if insured)"],
    escalation_path: "Medical Superintendent -> Hospital Administrator.",
  },

  // --- 7. EXTENSIVE SUPPORT NGOS & SHELTERS ---
  {
    name: "Sneha Suicide Prevention Helpline NGO",
    cat: "ngo",
    jurisdiction: "Tamil Nadu",
    badge: "24x7 Emotional Support NGO",
    distance: "R.A. Puram, Chennai",
    phone: "+91 44 24640050",
    website: "https://snehaindia.org",
    address: "11 Park View, K.M.T. Street, R.A. Puram, Chennai - 600028 | Free Emotional & Mental Crisis Support",
    operating_hours: "24x7 Crisis Support",
    why_contact: "Confidential emotional support for persons experiencing severe loneliness, depression, or suicidal feelings.",
    how_to_approach: "Call +91 44 24640050 or email help@snehaindia.org. 100% confidential and non-judgmental.",
    required_docs: ["Zero documents required; caller may remain completely anonymous"],
    escalation_path: "Senior Counselor -> Sneha Crisis Intervention Lead.",
  },
  {
    name: "The Banyan Mental Health & Shelter NGO for Women",
    cat: "shelter",
    jurisdiction: "Tamil Nadu",
    badge: "Verified Women Rehab Shelter",
    distance: "Mogappair West, Chennai",
    phone: "+91 44 26530504",
    website: "https://thebanyan.org",
    address: "6th Main Road, Mogappair West, Chennai - 600037 | Homeless Women Crisis Shelter & Rehab",
    operating_hours: "24x7 Emergency Shelter",
    why_contact: "Rescue, emergency shelter, and mental healthcare rehabilitation for homeless women with mental health issues.",
    how_to_approach: "Call emergency helpline +91 44 26530504 or coordinate with local police / One Stop Centre.",
    required_docs: ["Police missing/intake report or direct referral from hospital / DLSA"],
    escalation_path: "Director, The Banyan -> State Mental Health Authority.",
  },
  {
    name: "Vimochana Forum for Women's Rights NGO",
    cat: "ngo",
    jurisdiction: "Karnataka",
    badge: "Women Rights & Crisis Intervention",
    distance: "Infantry Road, Bengaluru",
    phone: "+91 80 25492900",
    website: "https://vimochana.org",
    address: "139 Infantry Road, Bengaluru - 560001 | Domestic Violence Crisis Intervention & Legal Aid",
    operating_hours: "9:30 AM - 6:00 PM (Mon-Sat)",
    why_contact: "Support for women facing domestic violence, dowry harassment, shelter assistance, and advocacy support.",
    how_to_approach: "Visit Vimochana center or call helpline +91 80 25492900.",
    required_docs: ["Any complaint copies or medical reports"],
    escalation_path: "Senior Social Worker -> Women Rights Legal Cell.",
  },
  {
    name: "Prajwala Anti-Trafficking NGO",
    cat: "ngo",
    jurisdiction: "National",
    badge: "Anti-Trafficking & Rescue NGO",
    distance: "Secunderabad / Nationwide",
    phone: "+91 40 24043000",
    website: "https://prajwalaindia.org",
    address: "Secunderabad, Telangana | 24x7 Rescue, Rehabilitation & Legal Advocacy Response",
    operating_hours: "24x7 Rescue Response",
    why_contact: "Intervention in commercial sexual exploitation, child trafficking, cross-border rescue, and survivor rehabilitation.",
    how_to_approach: "Call emergency response team or coordinate via Anti-Human Trafficking Units (AHTU) of Police.",
    required_docs: ["Case information / location details"],
    escalation_path: "State AHTU Nodal Officer -> Prajwala Legal Advocacy Cell.",
  },
  {
    name: "iCALL Psychosocial Helpline (TISS)",
    cat: "mental",
    jurisdiction: "National",
    badge: "TISS Psychosocial Helpline",
    distance: "Mumbai / Nationwide",
    phone: "+91 9152987821",
    website: "https://icallhelpline.org",
    address: "TISS Campus, Deonar, Mumbai | Professional Telephone & Online Counseling",
    operating_hours: "Mon-Sat: 10:00 AM - 8:00 PM",
    why_contact: "Professional telephone counseling for mental health, relationship stress, gender identity, and workplace anxiety.",
    how_to_approach: "Call +91 9152987821 or email icall@tiss.edu.",
    required_docs: ["Zero documents required"],
    escalation_path: "TISS Project Director -> Tele-MANAS Referral.",
  },

  // --- 8. EMERGENCY POLICE & SPECIALIZED HELPLINES ---
  {
    name: "National Emergency Response Support System (ERSS 112)",
    cat: "police",
    jurisdiction: "National",
    badge: "Government 112 Emergency",
    distance: "Nationwide Central Dispatch",
    phone: "112",
    website: "https://erss.in",
    address: "Police Control Room / Command Center | Officer: State Police Nodal Officer",
    operating_hours: "24x7 / 365 Days Immediate Police Dispatch",
    why_contact: "Immediate life-threatening emergency, violent crime in progress, road accident rescue, distress SOS.",
    how_to_approach: "Dial 112 from any mobile or landline (works even without SIM or phone lock).",
    required_docs: ["Exact current GPS location / address landmarks"],
    escalation_path: "Patrol Vehicle (PCR) -> Police Inspector (SHO) -> Assistant Commissioner of Police (ACP).",
  },
  {
    name: "Women Helpline (181 / 1091 - 24x7 Immediate Distress)",
    cat: "women",
    jurisdiction: "National",
    badge: "National Women Commission & MHA",
    distance: "Nationwide Central Dispatch",
    phone: "181",
    website: "https://ncw.nic.in",
    address: "State Women Emergency Response Unit | Domestic Abuse, Dowry & Stalking Crisis",
    operating_hours: "24x7 Immediate Rescue & Police Coordination",
    why_contact: "Emergency rescue for women facing domestic physical abuse, stalking, harassment, or abandonment.",
    how_to_approach: "Dial 181 for immediate police dispatch and referral to nearest One Stop Centre (Sakhi).",
    required_docs: ["Location details"],
    escalation_path: "All Women Police Station (AWPS) -> District Social Welfare Officer -> Protection Officer (PWDVA).",
  },
  {
    name: "Childline Emergency Helpline (1098)",
    cat: "child",
    jurisdiction: "National",
    badge: "Ministry of WCD Childline",
    distance: "Nationwide Child Protection",
    phone: "1098",
    website: "https://childlineindia.org",
    address: "Childline Command Center | Officer: District Child Protection Officer (DCPO)",
    operating_hours: "24x7 Toll-Free Emergency Child Protection",
    why_contact: "Child abuse, runaway children, child labour, child marriage, lost children, malnutrition emergency.",
    how_to_approach: "Dial 1098 (toll-free) anytime. Childline team reaches child within 60 minutes.",
    required_docs: ["Child location and apparent condition"],
    escalation_path: "Child Welfare Committee (CWC) -> District Child Protection Unit -> Juvenile Justice Board.",
  },
  {
    name: "Elderline Senior Citizens National Helpline (14567)",
    cat: "mental",
    jurisdiction: "National",
    badge: "Ministry of Social Justice & Empowerment",
    distance: "Nationwide Senior Support",
    phone: "14567",
    website: "https://socialjustice.gov.in",
    address: "Maintenance Tribunal & Senior Citizen Abuse Grievance Unit | Officer: Revenue Divisional Officer (RDO)",
    operating_hours: "8:00 AM - 8:00 PM Daily (Maintenance, Abuse & Shelter Relief)",
    why_contact: "Abuse by children/relatives, eviction from own house, maintenance claims under Maintenance and Welfare of Parents Act 2007.",
    how_to_approach: "Dial 14567. Field officers visit elderly person and assist in filing petition before Maintenance Tribunal.",
    required_docs: ["Property documents (if property transferred to children)", "Pension / Medical bills"],
    escalation_path: "Maintenance Tribunal (Sub-Divisional Magistrate / RDO) -> Appellate Tribunal (District Magistrate).",
  },
];

function ResourcesScreen() {
  const [cat, setCat] = useState<Cat>("all");
  const [jurisdiction, setJurisdiction] = useState<Jurisdiction>("All Jurisdictions");
  const [q, setQ] = useState("");
  const [dbResources, setDbResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch live resources from Supabase database if available
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("resources_directory")
          .select("*")
          .order("name");

        if (!error && data && data.length > 0) {
          const mapped: Resource[] = data.map((r: any) => {
            return {
              id: r.id,
              name: r.name,
              cat: (r.category as Cat) || "authority",
              jurisdiction: (r.jurisdiction as Jurisdiction) || "National",
              distance: "Official Government Service",
              phone: r.contact_number || "",
              website: r.website || undefined,
              address: r.address || "Official Office Location",
              operating_hours: r.operating_hours || "Official Working Hours",
              badge: "Verified Source",
              why_contact: r.description || "Official grievance redressal & public service delivery.",
              how_to_approach: "Contact via helpline or submit official petition at the office.",
              required_docs: ["Identity proof (Aadhaar/Voter ID)", "Application petition"],
              escalation_path: "Supervising Departmental Officer -> Appellate Authority.",
            };
          });

          // Merge database entries with comprehensive baseline directory
          const mergedNames = new Set(mapped.map((m) => m.name.toLowerCase()));
          const extraFallback = verifiedDirectoryResources.filter(
            (v) => !mergedNames.has(v.name.toLowerCase()),
          );
          setDbResources([...mapped, ...extraFallback]);
        } else {
          setDbResources(verifiedDirectoryResources);
        }
      } catch (e) {
        setDbResources(verifiedDirectoryResources);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const resourceList = dbResources.length > 0 ? dbResources : verifiedDirectoryResources;

  const getCategoryBadgeLabel = (c: Cat) => {
    switch (c) {
      case "portal":
        return "🏛️ Complaint Portal";
      case "authority":
        return "⚖️ Statutory Authority";
      case "scheme":
        return "📜 Govt Scheme";
      case "legal":
        return "🛡️ Free Legal Aid (DLSA)";
      case "bar":
        return "⚖️ Bar Council & Panel";
      case "hospital":
        return "🏥 Emergency Trauma";
      case "mental":
        return "🧠 Mental Healthcare";
      case "police":
        return "🚨 Police & Emergency";
      case "women":
        return "👩 Women Helpline";
      case "child":
        return "👶 Child Protection";
      case "shelter":
        return "🏠 Shelter & Rehab";
      case "ngo":
        return "🤝 Verified NGO";
      default:
        return (c as string).toUpperCase();
    }
  };

  const getCategoryBadgeClass = (c: Cat) => {
    switch (c) {
      case "portal":
        return "bg-sky-500/15 text-sky-700 dark:text-sky-300";
      case "authority":
        return "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300";
      case "scheme":
        return "bg-purple-500/15 text-purple-700 dark:text-purple-300";
      case "legal":
      case "bar":
        return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
      case "hospital":
        return "bg-rose-500/15 text-rose-700 dark:text-rose-300";
      case "mental":
        return "bg-teal-500/15 text-teal-700 dark:text-teal-300";
      case "police":
        return "bg-red-500/15 text-red-700 dark:text-red-300";
      case "women":
        return "bg-pink-500/15 text-pink-700 dark:text-pink-300";
      case "child":
        return "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300";
      default:
        return "bg-primary/10 text-primary";
    }
  };

  const list = useMemo(() => {
    const queryClean = q.trim().toLowerCase();

    return resourceList.filter((r) => {
      // Category Filter
      const matchCat = cat === "all" || r.cat === cat;

      // Jurisdiction Filter
      const matchJurisdiction =
        jurisdiction === "All Jurisdictions" ||
        r.jurisdiction === jurisdiction ||
        r.jurisdiction === "National";

      // Smart Issue-Based Search Filter
      if (!queryClean) return matchCat && matchJurisdiction;

      const searchHaystack = [
        r.name,
        r.address,
        r.cat,
        r.jurisdiction,
        r.badge || "",
        r.phone,
        r.why_contact,
        r.how_to_approach,
        (r.required_docs || []).join(" "),
        r.escalation_path,
        r.cat === "portal" ? "portal complaint grievance consumer cyber crime edaakhil ingram samadhan shebox cpgrams online file" : "",
        r.cat === "authority" ? "authority nalsa ncw nhrc ncpcr cic commission government ombudsman" : "",
        r.cat === "scheme" ? "scheme one stop centre sakhi tele law ladcs matru vandana pmmvy ayushman nirbhaya assistance" : "",
        r.cat === "legal" || r.cat === "bar" ? "legal aid dlsa slsa sclsc bar council panel lawyer free representation" : "",
        r.cat === "hospital" ? "health healthcare hospital emergency trauma ambulance clinic medical mlc" : "",
        r.cat === "ngo" ? "ngo non profit shelter social support" : "",
      ]
        .join(" ")
        .toLowerCase();

      return matchCat && matchJurisdiction && searchHaystack.includes(queryClean);
    });
  }, [cat, jurisdiction, q, resourceList]);

  return (
    <div className="animate-fade-up pb-16 min-h-screen bg-background">
      <ScreenHeader
        eyebrow="Verified Public Services & Statutory Directory"
        title="Resources, Portals & Legal Aid"
        description="Search official authorities, complaint portals, verified helplines, government schemes, DLSA legal-aid panels, and Bar Councils."
      />

      {/* SEARCH BAR */}
      <div className="px-5">
        <div className="flex items-center gap-2.5 rounded-2xl border border-primary/30 bg-card px-4 py-3.5 shadow-soft focus-within:ring-2 focus-within:ring-primary/20">
          <Search className="h-5 w-5 text-primary shrink-0" />
          <input
            id="resources-search-input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search issue e.g. 'unpaid salary', 'cyber fraud', 'domestic abuse', 'free lawyer', 'consumer refund'..."
            className="flex-1 bg-transparent text-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          {q && (
            <button
              type="button"
              id="resources-clear-btn"
              onClick={() => setQ("")}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground bg-secondary px-2.5 py-1 rounded-lg cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* STATE / JURISDICTION FILTER CHIPS */}
      <div className="px-5 mt-3 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground shrink-0 flex items-center gap-1 mr-1">
          <MapPin className="h-3.5 w-3.5 text-primary" /> State:
        </span>
        {jurisdictions.map((j) => {
          const active = j === jurisdiction;
          return (
            <button
              key={j}
              id={`jurisdiction-${j.toLowerCase().replace(/\s+/g, "-")}`}
              onClick={() => setJurisdiction(j)}
              className={`text-xs px-3 py-1 rounded-lg font-medium shrink-0 transition-all cursor-pointer ${
                active
                  ? "bg-primary text-primary-foreground font-bold shadow-sm"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
              }`}
            >
              {j}
            </button>
          );
        })}
      </div>

      {/* CATEGORY SCROLLABLE TABS */}
      <div className="mt-3 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex gap-2 pb-2">
          {categories.map((c) => {
            const active = c.id === cat;
            return (
              <button
                key={c.id}
                id={`cat-btn-${c.id}`}
                onClick={() => setCat(c.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-card text-foreground hover:border-primary/40"
                }`}
              >
                <c.icon className="h-3.5 w-3.5" />
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* RESULTS COUNT & STATUS */}
      <div className="px-5 mt-2 mb-3 flex items-center justify-between text-xs text-muted-foreground font-medium">
        <span id="results-count-text">Showing {list.length} Official Verified Entries</span>
        <div className="flex items-center gap-2">
          {jurisdiction !== "All Jurisdictions" && (
            <span className="text-primary font-semibold text-[11px] bg-primary/10 px-2 py-0.5 rounded-md">
              {jurisdiction}
            </span>
          )}
          {cat !== "all" && (
            <span className="text-primary font-semibold uppercase tracking-wider text-[11px]">
              {categories.find((c) => c.id === cat)?.label}
            </span>
          )}
        </div>
      </div>

      {/* RESOURCES & GUIDANCE DIRECTORY CARDS */}
      <ul className="space-y-4 px-5 pb-4" id="resources-cards-list">
        {list.map((r, idx) => {
          return (
            <li
              key={r.id || idx}
              data-testid="resource-card"
              className="rounded-3xl border border-border bg-card p-5 shadow-soft space-y-3.5 hover:border-primary/40 transition-all hover:shadow-md"
            >
              {/* HEADER BADGES */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getCategoryBadgeClass(
                        r.cat,
                      )}`}
                    >
                      {getCategoryBadgeLabel(r.cat)}
                    </span>

                    <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                      <BadgeCheck className="h-3 w-3" /> {r.badge || "Verified Official Source"}
                    </span>

                    <span className="text-[10px] font-bold text-muted-foreground bg-secondary px-2 py-0.5 rounded-md">
                      {r.jurisdiction}
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-foreground pt-0.5">{r.name}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">{r.address}</p>

                  {r.operating_hours && (
                    <p className="text-[11px] font-medium text-muted-foreground pt-0.5">
                      🕒 Hours: <span className="text-foreground font-semibold">{r.operating_hours}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* ISSUE-BASED GUIDANCE DETAILS */}
              <div className="rounded-2xl bg-secondary/50 border border-border/80 p-4 space-y-3 text-xs">
                {/* 1. Why contact */}
                <div>
                  <h5 className="font-bold text-foreground flex items-center gap-1.5 mb-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                    Why contact this authority:
                  </h5>
                  <p className="text-muted-foreground leading-relaxed pl-5">{r.why_contact}</p>
                </div>

                {/* 2. How to approach */}
                <div>
                  <h5 className="font-bold text-foreground flex items-center gap-1.5 mb-1">
                    <ArrowUpRight className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                    How to approach / filing procedure:
                  </h5>
                  <p className="text-muted-foreground leading-relaxed pl-5">{r.how_to_approach}</p>
                </div>

                {/* 3. Required Documents */}
                {r.required_docs && r.required_docs.length > 0 && (
                  <div>
                    <h5 className="font-bold text-foreground flex items-center gap-1.5 mb-1.5">
                      <FileText className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      Required documents:
                    </h5>
                    <div className="flex flex-wrap gap-1.5 pl-5">
                      {r.required_docs.map((doc, dIdx) => (
                        <span
                          key={dIdx}
                          className="bg-card border border-border/80 px-2 py-0.5 rounded-md text-[11px] font-medium text-foreground"
                        >
                          {doc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. Escalation Path */}
                {r.escalation_path && (
                  <div className="pt-1 border-t border-border/50">
                    <h5 className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5 mb-0.5 text-[11px]">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      Escalation hierarchy if no timely response:
                    </h5>
                    <p className="text-muted-foreground leading-relaxed text-[11px] pl-4.5">
                      {r.escalation_path}
                    </p>
                  </div>
                )}
              </div>

              {/* ACTION BUTTONS: CALLABLE PHONE NUMBER, NAVIGATE & OFFICIAL PORTAL */}
              <div className="mt-3 grid grid-cols-3 gap-2 pt-2 border-t border-border/40">
                <a
                  href={`tel:${r.phone}`}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-primary px-2 py-2.5 text-xs font-bold text-primary-foreground hover:bg-primary-hover transition-colors shadow-sm"
                >
                  <Phone className="h-4 w-4 shrink-0" /> Call {r.phone}
                </a>
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(r.name + " " + r.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-2 py-2.5 text-xs font-medium text-foreground hover:bg-secondary transition-colors"
                >
                  <Navigation className="h-3.5 w-3.5 text-primary shrink-0" /> Navigate
                </a>
                <a
                  href={r.website ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={!r.website}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-2 py-2.5 text-xs font-medium ${
                    r.website ? "text-foreground hover:bg-secondary" : "pointer-events-none text-muted-foreground/60"
                  }`}
                >
                  <Globe className="h-3.5 w-3.5 text-primary shrink-0" /> Official Portal
                </a>
              </div>
            </li>
          );
        })}

        {list.length === 0 && (
          <li
            id="no-resources-found"
            className="rounded-3xl border border-dashed border-border bg-card/60 p-8 text-center space-y-2"
          >
            <p className="text-sm font-semibold text-foreground">No matching official resources found.</p>
            <p className="text-xs text-muted-foreground">
              Try adjusting your state filter or search keywords like "salary", "cyber", "consumer", "women", or "legal aid".
            </p>
          </li>
        )}
      </ul>
    </div>
  );
}
