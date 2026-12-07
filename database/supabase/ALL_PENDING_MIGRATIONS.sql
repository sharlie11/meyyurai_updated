-- Consolidated Pending Supabase Migrations (26 AI tables + 34 Complaints/Evidence/Bookmarks + 35 Constitution & 10 Category Law Tables)

-- AI Sessions & Messages (from Migration 26)
CREATE TABLE IF NOT EXISTS public.ai_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
    title text,
    internal_case_summary text,
    status text DEFAULT 'active',
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);
ALTER TABLE public.ai_sessions ADD COLUMN IF NOT EXISTS internal_case_summary text;

CREATE TABLE IF NOT EXISTS public.ai_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id uuid REFERENCES public.ai_sessions(id) ON DELETE CASCADE,
    role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content text NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamptz DEFAULT now()
);
ALTER TABLE public.ai_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow read own ai_sessions" ON public.ai_sessions;
CREATE POLICY "Allow read own ai_sessions" ON public.ai_sessions FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Allow read own ai_messages" ON public.ai_messages;
CREATE POLICY "Allow read own ai_messages" ON public.ai_messages FOR ALL USING (true) WITH CHECK (true);

-- 34_meyyurai_complaints_evidence_bookmarks.sql
-- Migration: Complaints, Evidence, Bookmarks, and AI Logs Tables with RLS

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Complaints Table
CREATE TABLE IF NOT EXISTS public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  category text DEFAULT 'General Legal' NOT NULL,
  complainant_name text,
  incident_date timestamptz DEFAULT now(),
  location text,
  respondent text,
  incident_description text NOT NULL,
  requested_action text,
  contact_details text,
  complaint_text text NOT NULL,
  status text DEFAULT 'draft' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- 2. Evidence Table
CREATE TABLE IF NOT EXISTS public.evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  complaint_id uuid REFERENCES public.complaints(id) ON DELETE SET NULL,
  file_name text NOT NULL,
  file_type text NOT NULL,
  file_url text NOT NULL,
  file_size integer DEFAULT 0 NOT NULL,
  description text,
  extracted_text text,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- 3. Bookmarks Table
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  law_id text,
  section_id text,
  title text NOT NULL,
  category text DEFAULT 'General Law' NOT NULL,
  source_url text,
  created_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(user_id, title)
);

-- 4. AI Logs Table
CREATE TABLE IF NOT EXISTS public.ai_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_id uuid,
  query text NOT NULL,
  provider text DEFAULT 'gemini' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- 5. Row Level Security (RLS)
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_logs ENABLE ROW LEVEL SECURITY;

-- Complaints Policies
DROP POLICY IF EXISTS "Users can manage own complaints" ON public.complaints;
CREATE POLICY "Users can manage own complaints" ON public.complaints
  FOR ALL USING (auth.uid() = user_id);

-- Evidence Policies
DROP POLICY IF EXISTS "Users can manage own evidence" ON public.evidence;
CREATE POLICY "Users can manage own evidence" ON public.evidence
  FOR ALL USING (auth.uid() = user_id);

-- Bookmarks Policies
DROP POLICY IF EXISTS "Users can manage own bookmarks" ON public.bookmarks;
CREATE POLICY "Users can manage own bookmarks" ON public.bookmarks
  FOR ALL USING (auth.uid() = user_id);

-- AI Logs Policies
DROP POLICY IF EXISTS "Users can manage own ai logs" ON public.ai_logs;
CREATE POLICY "Users can manage own ai logs" ON public.ai_logs
  FOR ALL USING (auth.uid() = user_id);

-- 6. Seed Demonstration Data for Verified Emergency Contacts & Laws
INSERT INTO public.resources_directory (name, category, address, contact_number, website, operating_hours)
VALUES
  ('National Emergency Response System', 'Emergency', 'Pan-India', '112', 'https://112.gov.in', '24/7'),
  ('National Women Helpline', 'Women Safety', 'Ministry of Women and Child Development', '1091', 'https://wcd.nic.in', '24/7'),
  ('Childline India', 'Child Protection', 'Ministry of Women & Child Development', '1098', 'https://www.childlineindia.org', '24/7'),
  ('National Cyber Crime Reporting Portal', 'Cyber Crime', 'Ministry of Home Affairs', '1930', 'https://cybercrime.gov.in', '24/7'),
  ('Ambulance & Medical Emergency', 'Medical', 'Pan-India', '108', 'https://nhm.gov.in', '24/7'),
  ('National Human Rights Commission (NHRC)', 'Legal Aid', 'Manav Adhikar Bhawan, New Delhi', '011-24651330', 'https://nhrc.nic.in', '9:30 AM - 6:00 PM')
ON CONFLICT DO NOTHING;

-- ===========================================================================
-- 35_constitution_and_category_laws.sql
-- Migration: Complete Constitution of India (395 Articles) and Category Law Tables
-- Creates master constitution table + 10 distinct category tables for Meyyurai Law Library
-- ===========================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Master Constitution of India Articles Table
CREATE TABLE IF NOT EXISTS public.constitution_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_no text NOT NULL,
  part text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  categories text,
  number_of_categories integer DEFAULT 0,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.constitution_articles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on constitution_articles" ON public.constitution_articles;
CREATE POLICY "Allow public read on constitution_articles" ON public.constitution_articles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on constitution_articles" ON public.constitution_articles;
CREATE POLICY "Allow write on constitution_articles" ON public.constitution_articles FOR ALL USING (true) WITH CHECK (true);

-- 2. Individual Category Tables for Law Library
CREATE TABLE IF NOT EXISTS public.law_civil_matters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  article_no text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  legal_significance text,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.law_civil_matters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on law_civil_matters" ON public.law_civil_matters;
CREATE POLICY "Allow public read on law_civil_matters" ON public.law_civil_matters FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on law_civil_matters" ON public.law_civil_matters;
CREATE POLICY "Allow write on law_civil_matters" ON public.law_civil_matters FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.law_consumer_rights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  article_no text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  legal_significance text,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.law_consumer_rights ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on law_consumer_rights" ON public.law_consumer_rights;
CREATE POLICY "Allow public read on law_consumer_rights" ON public.law_consumer_rights FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on law_consumer_rights" ON public.law_consumer_rights;
CREATE POLICY "Allow write on law_consumer_rights" ON public.law_consumer_rights FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.law_criminal_law (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  article_no text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  legal_significance text,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.law_criminal_law ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on law_criminal_law" ON public.law_criminal_law;
CREATE POLICY "Allow public read on law_criminal_law" ON public.law_criminal_law FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on law_criminal_law" ON public.law_criminal_law;
CREATE POLICY "Allow write on law_criminal_law" ON public.law_criminal_law FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.law_cyber_crime (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  article_no text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  legal_significance text,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.law_cyber_crime ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on law_cyber_crime" ON public.law_cyber_crime;
CREATE POLICY "Allow public read on law_cyber_crime" ON public.law_cyber_crime FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on law_cyber_crime" ON public.law_cyber_crime;
CREATE POLICY "Allow write on law_cyber_crime" ON public.law_cyber_crime FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.law_domestic_violence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  article_no text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  legal_significance text,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.law_domestic_violence ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on law_domestic_violence" ON public.law_domestic_violence;
CREATE POLICY "Allow public read on law_domestic_violence" ON public.law_domestic_violence FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on law_domestic_violence" ON public.law_domestic_violence;
CREATE POLICY "Allow write on law_domestic_violence" ON public.law_domestic_violence FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.law_general_awareness (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  article_no text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  legal_significance text,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.law_general_awareness ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on law_general_awareness" ON public.law_general_awareness;
CREATE POLICY "Allow public read on law_general_awareness" ON public.law_general_awareness FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on law_general_awareness" ON public.law_general_awareness;
CREATE POLICY "Allow write on law_general_awareness" ON public.law_general_awareness FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.law_labour_employment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  article_no text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  legal_significance text,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.law_labour_employment ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on law_labour_employment" ON public.law_labour_employment;
CREATE POLICY "Allow public read on law_labour_employment" ON public.law_labour_employment FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on law_labour_employment" ON public.law_labour_employment;
CREATE POLICY "Allow write on law_labour_employment" ON public.law_labour_employment FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.law_property_rental (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  article_no text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  legal_significance text,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.law_property_rental ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on law_property_rental" ON public.law_property_rental;
CREATE POLICY "Allow public read on law_property_rental" ON public.law_property_rental FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on law_property_rental" ON public.law_property_rental;
CREATE POLICY "Allow write on law_property_rental" ON public.law_property_rental FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.law_traffic_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  article_no text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  legal_significance text,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.law_traffic_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on law_traffic_rules" ON public.law_traffic_rules;
CREATE POLICY "Allow public read on law_traffic_rules" ON public.law_traffic_rules FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on law_traffic_rules" ON public.law_traffic_rules;
CREATE POLICY "Allow write on law_traffic_rules" ON public.law_traffic_rules FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.law_women_child_safety (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  article_no text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  legal_significance text,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.law_women_child_safety ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on law_women_child_safety" ON public.law_women_child_safety;
CREATE POLICY "Allow public read on law_women_child_safety" ON public.law_women_child_safety FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on law_women_child_safety" ON public.law_women_child_safety;
CREATE POLICY "Allow write on law_women_child_safety" ON public.law_women_child_safety FOR ALL USING (true) WITH CHECK (true);

-- 3. Seed Master Constitution Articles
TRUNCATE TABLE public.constitution_articles;
INSERT INTO public.constitution_articles (article_no, part, part_title, article_title, categories, number_of_categories)
VALUES
  ('1', 'Part I', 'The Union and its Territory', 'Name and territory of the Union', 'General Awareness', 1),
  ('2', 'Part I', 'The Union and its Territory', 'Admission or establishment of new States', 'Not yet mapped', 0),
  ('2A', 'Part I', 'The Union and its Territory', 'Sikkim to be associated with the Union.', 'Not yet mapped', 0),
  ('3', 'Part I', 'The Union and its Territory', 'Formation of new States and alteration of areas, boundaries or names of existing States', 'Not yet mapped', 0),
  ('4', 'Part I', 'The Union and its Territory', 'Laws made under articles 2 and 3 to provide for the amendment of the First and the Fourth Schedules and supplemental, incidental and consequential matters', 'Not yet mapped', 0),
  ('5', 'Part II', 'Citizenship', 'Citizenship at the commencement of the Constitution', 'Not yet mapped', 0),
  ('6', 'Part II', 'Citizenship', 'Rights of citizenship of certain persons who have migrated to India from Pakistan', 'Not yet mapped', 0),
  ('7', 'Part II', 'Citizenship', 'Rights of citizenship of certain migrants to Pakistan', 'Not yet mapped', 0),
  ('8', 'Part II', 'Citizenship', 'Rights of citizenship of certain persons of Indian origin residing outside India', 'Not yet mapped', 0),
  ('9', 'Part II', 'Citizenship', 'Persons voluntarily acquiring citizenship of a foreign State not to be citizens', 'Not yet mapped', 0),
  ('10', 'Part II', 'Citizenship', 'Continuance of the rights of citizenship', 'Not yet mapped', 0),
  ('11', 'Part II', 'Citizenship', 'Parliament to regulate the right of citizenship by law', 'Not yet mapped', 0),
  ('12', 'Part III', 'Fundamental Rights', 'Definition', 'General Awareness', 1),
  ('13', 'Part III', 'Fundamental Rights', 'Laws inconsistent with or in derogation of the fundamental rights', 'General Awareness', 1),
  ('14', 'Part III', 'Fundamental Rights', 'Equality before law', 'Civil Matters, Consumer Rights, Criminal Law, Domestic Violence, General Awareness, Women & Child Safety', 6),
  ('15', 'Part III', 'Fundamental Rights', 'Prohibition of discrimination on grounds of religion, race, caste, sex or place of birth', 'Domestic Violence, Women & Child Safety', 2),
  ('16', 'Part III', 'Fundamental Rights', 'Equality of opportunity in matters of public employment', 'Labour & Employment', 1),
  ('17', 'Part III', 'Fundamental Rights', 'Abolition of Untouchability', 'Not yet mapped', 0),
  ('18', 'Part III', 'Fundamental Rights', 'Abolition of titles', 'Not yet mapped', 0),
  ('19', 'Part III', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc', 'Civil Matters, Consumer Rights, Cyber Crime, General Awareness, Labour & Employment, Property & Rental, Traffic Rules', 7),
  ('20', 'Part III', 'Fundamental Rights', 'Protection in respect of conviction for offences', 'Criminal Law, Cyber Crime', 2),
  ('21', 'Part III', 'Fundamental Rights', 'Protection of life and personal liberty', 'Consumer Rights, Criminal Law, Cyber Crime, Domestic Violence, General Awareness, Labour & Employment, Property & Rental, Traffic Rules, Women & Child Safety', 9),
  ('21A', 'Part III', 'Fundamental Rights', 'Right to education', 'Women & Child Safety', 1),
  ('22', 'Part III', 'Fundamental Rights', 'Protection against arrest and detention in certain cases', 'Criminal Law', 1),
  ('23', 'Part III', 'Fundamental Rights', 'Prohibition of traffic in human beings and forced labour', 'Criminal Law, Domestic Violence, Labour & Employment, Women & Child Safety', 4),
  ('24', 'Part III', 'Fundamental Rights', 'Prohibition of employment of children in factories, etc', 'Labour & Employment, Women & Child Safety', 2),
  ('25', 'Part III', 'Fundamental Rights', 'Freedom of conscience and free profession, practice and propagation of religion', 'Not yet mapped', 0),
  ('26', 'Part III', 'Fundamental Rights', 'Freedom to manage religious affairs', 'Property & Rental', 1),
  ('27', 'Part III', 'Fundamental Rights', 'Freedom as to payment of taxes for promotion of any particular religion', 'Not yet mapped', 0),
  ('28', 'Part III', 'Fundamental Rights', 'Freedom as to attendance at religious instruction or religious worship in certain educational institutions', 'Not yet mapped', 0),
  ('29', 'Part III', 'Fundamental Rights', 'Protection of interests of minorities', 'Not yet mapped', 0),
  ('30', 'Part III', 'Fundamental Rights', 'Right of minorities to establish and administer educational institutions', 'Not yet mapped', 0),
  ('31', 'Part III', 'Fundamental Rights', 'Compulsory acquisition of property.', 'Not yet mapped', 0),
  ('31A', 'Part III', 'Fundamental Rights', 'Saving of laws providing for acquisition of estates, etc', 'Property & Rental', 1),
  ('31B', 'Part III', 'Fundamental Rights', 'Validation of certain Acts and Regulations', 'Not yet mapped', 0),
  ('31C', 'Part III', 'Fundamental Rights', 'Saving of laws giving effect to certain directive principles', 'Not yet mapped', 0),
  ('32', 'Part III', 'Fundamental Rights', 'Remedies for enforcement of rights conferred by this Part', 'Civil Matters, Criminal Law, Cyber Crime, General Awareness', 4),
  ('33', 'Part III', 'Fundamental Rights', 'Power of Parliament to modify the rights conferred by this Part in their application to Forces, etc', 'Not yet mapped', 0),
  ('34', 'Part III', 'Fundamental Rights', 'Restriction on rights conferred by this Part while martial law is in force in any area', 'Not yet mapped', 0),
  ('35', 'Part III', 'Fundamental Rights', 'Legislation to give effect to the provisions of this Part', 'Not yet mapped', 0),
  ('36', 'Part IV', 'Directive Principles of State Policy', 'Definition', 'Not yet mapped', 0),
  ('37', 'Part IV', 'Directive Principles of State Policy', 'Application of the principles contained in this Part', 'Not yet mapped', 0),
  ('38', 'Part IV', 'Directive Principles of State Policy', 'State to secure a social order for the promotion of welfare of the people', 'Consumer Rights, Domestic Violence, Labour & Employment', 3),
  ('39', 'Part IV', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State', 'Consumer Rights, Domestic Violence, Labour & Employment, Property & Rental, Women & Child Safety', 5),
  ('39A', 'Part IV', 'Directive Principles of State Policy', 'Equal justice and free legal aid', 'Not yet mapped', 0),
  ('40', 'Part IV', 'Directive Principles of State Policy', 'Organisation of village panchayats', 'Not yet mapped', 0),
  ('41', 'Part IV', 'Directive Principles of State Policy', 'Right to work, to education and to public assistance in certain cases', 'Labour & Employment', 1),
  ('42', 'Part IV', 'Directive Principles of State Policy', 'Provision for just and humane conditions of work and maternity relief', 'Labour & Employment, Women & Child Safety', 2),
  ('43', 'Part IV', 'Directive Principles of State Policy', 'Living wage, etc., for workers', 'Labour & Employment', 1),
  ('43A', 'Part IV', 'Directive Principles of State Policy', 'Participation of workers in management of industries', 'Labour & Employment', 1),
  ('43B', 'Part IV', 'Directive Principles of State Policy', 'Promotion of co-operative societies', 'Labour & Employment', 1),
  ('44', 'Part IV', 'Directive Principles of State Policy', 'Uniform civil code for the citizens', 'Not yet mapped', 0),
  ('45', 'Part IV', 'Directive Principles of State Policy', 'Provision for early childhood care and education to children below the age of six years', 'Women & Child Safety', 1),
  ('46', 'Part IV', 'Directive Principles of State Policy', 'Promotion of educational and economic interests of Scheduled Castes, Scheduled Tribes and other weaker sections', 'Women & Child Safety', 1),
  ('47', 'Part IV', 'Directive Principles of State Policy', 'Duty of the State to raise the level of nutrition and the standard of living and to improve public health', 'Consumer Rights', 1),
  ('48', 'Part IV', 'Directive Principles of State Policy', 'Organisation of agriculture and animal husbandry', 'Not yet mapped', 0),
  ('48A', 'Part IV', 'Directive Principles of State Policy', 'Protection and improvement of environment and safeguarding of forests and wild life', 'Traffic Rules', 1),
  ('49', 'Part IV', 'Directive Principles of State Policy', 'Protection of monuments and places and objects of national importance', 'Not yet mapped', 0),
  ('50', 'Part IV', 'Directive Principles of State Policy', 'Separation of judiciary from executive', 'Not yet mapped', 0),
  ('51', 'Part IV', 'Directive Principles of State Policy', 'Promotion of international peace and security', 'Not yet mapped', 0),
  ('51A', 'Part IVA', 'Fundamental Duties', 'Fundamental duties', 'Domestic Violence, General Awareness, Traffic Rules, Women & Child Safety', 4),
  ('52', 'Part V', 'The Union', 'The President of India', 'Not yet mapped', 0),
  ('53', 'Part V', 'The Union', 'Executive power of the Union', 'Not yet mapped', 0),
  ('54', 'Part V', 'The Union', 'Election of President', 'Not yet mapped', 0),
  ('55', 'Part V', 'The Union', 'Manner of election of President', 'Not yet mapped', 0),
  ('56', 'Part V', 'The Union', 'Term of office of President', 'Not yet mapped', 0),
  ('57', 'Part V', 'The Union', 'Eligibility for re-election', 'Not yet mapped', 0),
  ('58', 'Part V', 'The Union', 'Qualifications for election as President', 'Not yet mapped', 0),
  ('59', 'Part V', 'The Union', 'Conditions of President''s office', 'Not yet mapped', 0),
  ('60', 'Part V', 'The Union', 'Oath or affirmation by the President', 'Not yet mapped', 0),
  ('61', 'Part V', 'The Union', 'Procedure for impeachment of the President', 'Not yet mapped', 0),
  ('62', 'Part V', 'The Union', 'Time of holding election to fill vacancy in the office of President and the term of office of person elected to fill casual vacancy', 'Not yet mapped', 0),
  ('63', 'Part V', 'The Union', 'The Vice-President of India', 'Not yet mapped', 0),
  ('64', 'Part V', 'The Union', 'The Vice-President to be ex officio Chairman of the Council of States', 'Not yet mapped', 0),
  ('65', 'Part V', 'The Union', 'The Vice-President to act as President or to discharge his functions during casual vacancies in the office, or during the absence, of President', 'Not yet mapped', 0),
  ('66', 'Part V', 'The Union', 'Election of Vice-President', 'Not yet mapped', 0),
  ('67', 'Part V', 'The Union', 'Term of office of Vice-President', 'Not yet mapped', 0),
  ('68', 'Part V', 'The Union', 'Time of holding election to fill vacancy in the office of Vice- President and the term of office of person elected to fill casual vacancy', 'Not yet mapped', 0),
  ('69', 'Part V', 'The Union', 'Oath or affirmation by the Vice-President', 'Not yet mapped', 0),
  ('70', 'Part V', 'The Union', 'Discharge of President''s functions in other contingencies', 'Not yet mapped', 0),
  ('71', 'Part V', 'The Union', 'Matters relating to, or connected with, the election of a President or Vice-President', 'Not yet mapped', 0),
  ('72', 'Part V', 'The Union', 'Power of President to grant pardons, etc., and to suspend, remit or commute sentences in certain cases', 'Not yet mapped', 0),
  ('73', 'Part V', 'The Union', 'Extent of executive power of the Union', 'Not yet mapped', 0),
  ('74', 'Part V', 'The Union', 'Council of Ministers to aid and advise President', 'General Awareness', 1),
  ('75', 'Part V', 'The Union', 'Other provisions as to Ministers', 'Not yet mapped', 0),
  ('76', 'Part V', 'The Union', 'Attorney-General for India', 'Not yet mapped', 0),
  ('77', 'Part V', 'The Union', 'Conduct of business of the Government of India', 'Not yet mapped', 0),
  ('78', 'Part V', 'The Union', 'Duties of Prime Minister as respects the furnishing of information to the President, etc', 'Not yet mapped', 0),
  ('79', 'Part V', 'The Union', 'Constitution of Parliament', 'General Awareness', 1),
  ('80', 'Part V', 'The Union', 'Composition of the Council of States', 'Not yet mapped', 0),
  ('81', 'Part V', 'The Union', 'Composition of the House of the People', 'Not yet mapped', 0),
  ('82', 'Part V', 'The Union', 'Readjustment after each census', 'Not yet mapped', 0),
  ('83', 'Part V', 'The Union', 'Duration of Houses of Parliament', 'Not yet mapped', 0),
  ('84', 'Part V', 'The Union', 'Qualification for membership of Parliament', 'Not yet mapped', 0),
  ('85', 'Part V', 'The Union', 'Sessions of Parliament, prorogation and dissolution', 'Not yet mapped', 0),
  ('86', 'Part V', 'The Union', 'Right of President to address and send messages to Houses', 'Not yet mapped', 0),
  ('87', 'Part V', 'The Union', 'Special address by the President', 'Not yet mapped', 0),
  ('88', 'Part V', 'The Union', 'Rights of Ministers and Attorney-General as respects Houses', 'Not yet mapped', 0),
  ('89', 'Part V', 'The Union', 'The Chairman and Deputy Chairman of the Council of States', 'Not yet mapped', 0),
  ('90', 'Part V', 'The Union', 'Vacation and resignation of, and removal from, the office of Deputy Chairman', 'Not yet mapped', 0),
  ('91', 'Part V', 'The Union', 'Power of the Deputy Chairman or other person to perform the duties of the office of, or to act as, Chairman', 'Not yet mapped', 0),
  ('92', 'Part V', 'The Union', 'The Chairman or the Deputy Chairman not to preside while a resolution for his removal from office is under consideration', 'Not yet mapped', 0),
  ('93', 'Part V', 'The Union', 'The Speaker and Deputy Speaker of the House of the People', 'Not yet mapped', 0),
  ('94', 'Part V', 'The Union', 'Vacation and resignation of, and removal from, the offices of Speaker and Deputy Speaker', 'Not yet mapped', 0),
  ('95', 'Part V', 'The Union', 'Power of the Deputy Speaker or other person to perform the duties of the office of, or to act as, Speaker', 'Not yet mapped', 0),
  ('96', 'Part V', 'The Union', 'The Speaker or the Deputy Speaker not to preside while a resolution for his removal from office is under consideration', 'Not yet mapped', 0),
  ('97', 'Part V', 'The Union', 'Salaries and allowances of the Chairman and Deputy Chairman and the Speaker and Deputy Speaker', 'Not yet mapped', 0),
  ('98', 'Part V', 'The Union', 'Secretariat of Parliament', 'Not yet mapped', 0),
  ('99', 'Part V', 'The Union', 'Oath or affirmation by members', 'Not yet mapped', 0),
  ('100', 'Part V', 'The Union', 'Voting in Houses, power of Houses to act notwithstanding vacancies and quorum', 'Not yet mapped', 0),
  ('101', 'Part V', 'The Union', 'Vacation of seats', 'Not yet mapped', 0),
  ('102', 'Part V', 'The Union', 'Disqualifications for membership', 'Not yet mapped', 0),
  ('103', 'Part V', 'The Union', 'Decision on questions as to disqualifications of members', 'Not yet mapped', 0),
  ('104', 'Part V', 'The Union', 'Penalty for sitting and voting before making oath or affirmation under article 99 or when not qualified or when disqualified', 'Not yet mapped', 0),
  ('105', 'Part V', 'The Union', 'Powers, privileges, etc., of the Houses of Parliament and of the members and committees thereof', 'Not yet mapped', 0),
  ('106', 'Part V', 'The Union', 'Salaries and allowances of members', 'Not yet mapped', 0),
  ('107', 'Part V', 'The Union', 'Provisions as to introduction and passing of Bills', 'Not yet mapped', 0),
  ('108', 'Part V', 'The Union', 'Joint sitting of both Houses in certain cases', 'Not yet mapped', 0),
  ('109', 'Part V', 'The Union', 'Special procedure in respect of Money Bills', 'Not yet mapped', 0),
  ('110', 'Part V', 'The Union', 'Definition of “Money Bills”', 'Not yet mapped', 0),
  ('111', 'Part V', 'The Union', 'Assent to Bills', 'Not yet mapped', 0),
  ('112', 'Part V', 'The Union', 'Annual financial statement', 'Not yet mapped', 0),
  ('113', 'Part V', 'The Union', 'Procedure in Parliament with respect to estimates', 'Not yet mapped', 0),
  ('114', 'Part V', 'The Union', 'Appropriation Bills', 'Not yet mapped', 0),
  ('115', 'Part V', 'The Union', 'Supplementary, additional or excess grants', 'Not yet mapped', 0),
  ('116', 'Part V', 'The Union', 'Votes on account, votes of credit and exceptional grants', 'Not yet mapped', 0),
  ('117', 'Part V', 'The Union', 'Special provisions as to financial Bills', 'Not yet mapped', 0),
  ('118', 'Part V', 'The Union', 'Rules of procedure', 'Not yet mapped', 0),
  ('119', 'Part V', 'The Union', 'Regulation by law of procedure in Parliament in relation to financial business', 'Not yet mapped', 0),
  ('120', 'Part V', 'The Union', 'Language to be used in Parliament', 'Not yet mapped', 0),
  ('121', 'Part V', 'The Union', 'Restriction on discussion in Parliament', 'Not yet mapped', 0),
  ('122', 'Part V', 'The Union', 'Courts not to inquire into proceedings of Parliament', 'Not yet mapped', 0),
  ('123', 'Part V', 'The Union', 'Power of President to promulgate Ordinances during recess of Parliament', 'Not yet mapped', 0),
  ('124', 'Part V', 'The Union', 'Establishment and constitution of the Supreme Court', 'Civil Matters, General Awareness', 2),
  ('124A', 'Part V', 'The Union', 'National Judicial Appointments Commission', 'Not yet mapped', 0),
  ('124B', 'Part V', 'The Union', 'Functions of Commission.––It shall be the duty of the National Judicial Appointments Commission to', 'Not yet mapped', 0),
  ('125', 'Part V', 'The Union', 'Salaries, etc., of Judges', 'Not yet mapped', 0),
  ('126', 'Part V', 'The Union', 'Appointment of acting Chief Justice', 'Not yet mapped', 0),
  ('127', 'Part V', 'The Union', 'Appointment of ad hoc Judges', 'Not yet mapped', 0),
  ('128', 'Part V', 'The Union', 'Attendance of retired Judges at sittings of the Supreme Court', 'Not yet mapped', 0),
  ('129', 'Part V', 'The Union', 'Supreme Court to be a court of record', 'Not yet mapped', 0),
  ('130', 'Part V', 'The Union', 'Seat of Supreme Court', 'Not yet mapped', 0),
  ('131', 'Part V', 'The Union', 'Original jurisdiction of the Supreme Court', 'Civil Matters', 1),
  ('131A', 'Part V', 'The Union', 'Exclusive jurisdiction of the Supreme Court in regard to questions as to constitutional validity of Central laws.', 'Not yet mapped', 0),
  ('132', 'Part V', 'The Union', 'Appellate jurisdiction of the Supreme Court in appeals from High Courts in certain cases', 'Not yet mapped', 0),
  ('133', 'Part V', 'The Union', 'Appellate jurisdiction of the Supreme Court in appeals from High Courts in regard to civil matters', 'Not yet mapped', 0),
  ('134', 'Part V', 'The Union', 'Appellate jurisdiction of the Supreme Court in regard to criminal matters', 'Not yet mapped', 0),
  ('134A', 'Part V', 'The Union', 'Certificate for appeal to the Supreme Court', 'Not yet mapped', 0),
  ('135', 'Part V', 'The Union', 'Jurisdiction and powers of the Federal Court under existing law to be exercisable by the Supreme Court', 'Not yet mapped', 0),
  ('136', 'Part V', 'The Union', 'Special leave to appeal by the Supreme Court', 'Civil Matters', 1),
  ('137', 'Part V', 'The Union', 'Review of judgments or orders by the Supreme Court', 'Not yet mapped', 0),
  ('138', 'Part V', 'The Union', 'Enlargement of the jurisdiction of the Supreme Court', 'Not yet mapped', 0),
  ('139', 'Part V', 'The Union', 'Conferment on the Supreme Court of powers to issue certain writs', 'Not yet mapped', 0),
  ('139A', 'Part V', 'The Union', 'Transfer of certain cases', 'Not yet mapped', 0),
  ('140', 'Part V', 'The Union', 'Ancillary powers of the Supreme Court', 'Not yet mapped', 0),
  ('141', 'Part V', 'The Union', 'Law declared by Supreme Court to be binding on all courts', 'Not yet mapped', 0),
  ('142', 'Part V', 'The Union', 'Enforcement of decrees and orders of the Supreme Court and orders as to discovery, etc', 'Not yet mapped', 0),
  ('143', 'Part V', 'The Union', 'Power of the President to consult the Supreme Court', 'Not yet mapped', 0),
  ('144', 'Part V', 'The Union', 'Civil and judicial authorities to act in aid of the Supreme Court', 'Not yet mapped', 0),
  ('144A', 'Part V', 'The Union', 'Special provisions as to disposal of questions relating to constitutional validity of laws.', 'Not yet mapped', 0),
  ('145', 'Part V', 'The Union', 'Rules of Court, etc', 'Not yet mapped', 0),
  ('146', 'Part V', 'The Union', 'Officers and servants and the expenses of the Supreme Court', 'Not yet mapped', 0),
  ('147', 'Part V', 'The Union', 'Interpretation', 'Not yet mapped', 0),
  ('148', 'Part V', 'The Union', 'Comptroller and Auditor-General of India', 'Not yet mapped', 0),
  ('149', 'Part V', 'The Union', 'Duties and powers of the Comptroller and Auditor-General', 'Not yet mapped', 0),
  ('150', 'Part V', 'The Union', 'Form of accounts of the Union and of the States', 'Not yet mapped', 0),
  ('151', 'Part V', 'The Union', 'Audit reports', 'Not yet mapped', 0),
  ('152', 'Part VI', 'The States', 'Definition', 'Not yet mapped', 0),
  ('153', 'Part VI', 'The States', 'Governors of States', 'Not yet mapped', 0),
  ('154', 'Part VI', 'The States', 'Executive power of State', 'Not yet mapped', 0),
  ('155', 'Part VI', 'The States', 'Appointment of Governor', 'Not yet mapped', 0),
  ('156', 'Part VI', 'The States', 'Term of office of Governor', 'Not yet mapped', 0),
  ('157', 'Part VI', 'The States', 'Qualifications for appointment as Governor', 'Not yet mapped', 0),
  ('158', 'Part VI', 'The States', 'Conditions of Governor''s office', 'Not yet mapped', 0),
  ('159', 'Part VI', 'The States', 'Oath or affirmation by the Governor', 'Not yet mapped', 0),
  ('160', 'Part VI', 'The States', 'Discharge of the functions of the Governor in certain contingencies', 'Not yet mapped', 0),
  ('161', 'Part VI', 'The States', 'Power of Governor to grant pardons, etc., and to suspend, remit or commute sentences in certain cases', 'Not yet mapped', 0),
  ('162', 'Part VI', 'The States', 'Extent of executive power of State', 'Not yet mapped', 0),
  ('163', 'Part VI', 'The States', 'Council of Ministers to aid and advise Governor', 'Not yet mapped', 0),
  ('164', 'Part VI', 'The States', 'Other provisions as to Ministers', 'Not yet mapped', 0),
  ('165', 'Part VI', 'The States', 'Advocate-General for the State', 'Not yet mapped', 0),
  ('166', 'Part VI', 'The States', 'Conduct of Business of the Government of a State', 'Not yet mapped', 0),
  ('167', 'Part VI', 'The States', 'Duties of Chief Minister as respects the furnishing of information to Governor, etc', 'Not yet mapped', 0),
  ('168', 'Part VI', 'The States', 'Constitution of Legislatures in States', 'Not yet mapped', 0),
  ('169', 'Part VI', 'The States', 'Abolition or creation of Legislative Councils in States', 'Not yet mapped', 0),
  ('170', 'Part VI', 'The States', 'Composition of the Legislative Assemblies', 'Not yet mapped', 0),
  ('171', 'Part VI', 'The States', 'Composition of the Legislative Councils', 'Not yet mapped', 0),
  ('172', 'Part VI', 'The States', 'Duration of State Legislatures', 'Not yet mapped', 0),
  ('173', 'Part VI', 'The States', 'Qualification for membership of the State Legislature', 'Not yet mapped', 0),
  ('174', 'Part VI', 'The States', 'Sessions of the State Legislature, prorogation and dissolution', 'Not yet mapped', 0),
  ('175', 'Part VI', 'The States', 'Right of Governor to address and send messages to the House or Houses', 'Not yet mapped', 0),
  ('176', 'Part VI', 'The States', 'Special address by the Governor', 'Not yet mapped', 0),
  ('177', 'Part VI', 'The States', 'Rights of Ministers and Advocate-General as respects the Houses', 'Not yet mapped', 0),
  ('178', 'Part VI', 'The States', 'The Speaker and Deputy Speaker of the Legislative Assembly', 'Not yet mapped', 0),
  ('179', 'Part VI', 'The States', 'Vacation and resignation of, and removal from, the offices of Speaker and Deputy Speaker', 'Not yet mapped', 0),
  ('180', 'Part VI', 'The States', 'Power of the Deputy Speaker or other person to perform the duties of the office of, or to act as, Speaker', 'Not yet mapped', 0),
  ('181', 'Part VI', 'The States', 'The Speaker or the Deputy Speaker not to preside while a resolution for his removal from office is under consideration', 'Not yet mapped', 0),
  ('182', 'Part VI', 'The States', 'The Chairman and Deputy Chairman of the Legislative Council', 'Not yet mapped', 0),
  ('183', 'Part VI', 'The States', 'Vacation and resignation of, and removal from, the offices of Chairman and Deputy Chairman', 'Not yet mapped', 0),
  ('184', 'Part VI', 'The States', 'Power of the Deputy Chairman or other person to perform the duties of the office of, or to act as, Chairman', 'Not yet mapped', 0),
  ('185', 'Part VI', 'The States', 'The Chairman or the Deputy Chairman not to preside while a resolution for his removal from office is under consideration', 'Not yet mapped', 0),
  ('186', 'Part VI', 'The States', 'Salaries and allowances of the Speaker and Deputy Speaker and the Chairman and Deputy Chairman', 'Not yet mapped', 0),
  ('187', 'Part VI', 'The States', 'Secretariat of State Legislature', 'Not yet mapped', 0),
  ('188', 'Part VI', 'The States', 'Oath or affirmation by members', 'Not yet mapped', 0),
  ('189', 'Part VI', 'The States', 'Voting in Houses, power of Houses to act notwithstanding vacancies and quorum', 'Not yet mapped', 0),
  ('190', 'Part VI', 'The States', 'Vacation of seats', 'Not yet mapped', 0),
  ('191', 'Part VI', 'The States', 'Disqualifications for membership', 'Not yet mapped', 0),
  ('192', 'Part VI', 'The States', 'Decision on questions as to disqualifications of members', 'Not yet mapped', 0),
  ('193', 'Part VI', 'The States', 'Penalty for sitting and voting before making oath or affirmation under article 188 or when not qualified or when disqualified', 'Not yet mapped', 0),
  ('194', 'Part VI', 'The States', 'Powers, privileges, etc., of the Houses of Legislatures and of the members and committees thereof', 'Not yet mapped', 0),
  ('195', 'Part VI', 'The States', 'Salaries and allowances of members', 'Not yet mapped', 0),
  ('196', 'Part VI', 'The States', 'Provisions as to introduction and passing of Bills', 'Not yet mapped', 0),
  ('197', 'Part VI', 'The States', 'Restriction on powers of Legislative Council as to Bills other than Money Bills', 'Not yet mapped', 0),
  ('198', 'Part VI', 'The States', 'Special procedure in respect of Money Bills', 'Not yet mapped', 0),
  ('199', 'Part VI', 'The States', 'Definition of “Money Bills”', 'Not yet mapped', 0),
  ('200', 'Part VI', 'The States', 'Assent to Bills', 'Not yet mapped', 0),
  ('201', 'Part VI', 'The States', 'Bills reserved for consideration', 'Not yet mapped', 0),
  ('202', 'Part VI', 'The States', 'Annual financial statement', 'Not yet mapped', 0),
  ('203', 'Part VI', 'The States', 'Procedure in Legislature with respect to estimates', 'Not yet mapped', 0),
  ('204', 'Part VI', 'The States', 'Appropriation Bills', 'Not yet mapped', 0),
  ('205', 'Part VI', 'The States', 'Supplementary, additional or excess grants', 'Not yet mapped', 0),
  ('206', 'Part VI', 'The States', 'Votes on account, votes of credit and exceptional grants', 'Not yet mapped', 0),
  ('207', 'Part VI', 'The States', 'Special provisions as to financial Bills', 'Not yet mapped', 0),
  ('208', 'Part VI', 'The States', 'Rules of procedure', 'Not yet mapped', 0),
  ('209', 'Part VI', 'The States', 'Regulation by law of procedure in the Legislature of the State in relation to financial business', 'Not yet mapped', 0),
  ('210', 'Part VI', 'The States', 'Language to be used in the Legislature', 'Not yet mapped', 0),
  ('211', 'Part VI', 'The States', 'Restriction on discussion in the Legislature', 'Not yet mapped', 0),
  ('212', 'Part VI', 'The States', 'Courts not to inquire into proceedings of the Legislature', 'Not yet mapped', 0),
  ('213', 'Part VI', 'The States', 'Power of Governor to promulgate Ordinances during recess of Legislature', 'Not yet mapped', 0),
  ('214', 'Part VI', 'The States', 'High Courts for States', 'Not yet mapped', 0),
  ('215', 'Part VI', 'The States', 'High Courts to be courts of record', 'Not yet mapped', 0),
  ('216', 'Part VI', 'The States', 'Constitution of High Courts', 'Not yet mapped', 0),
  ('217', 'Part VI', 'The States', 'Appointment and conditions of the office of a Judge of a High Court', 'Not yet mapped', 0),
  ('218', 'Part VI', 'The States', 'Application of certain provisions relating to Supreme Court to High Courts', 'Not yet mapped', 0),
  ('219', 'Part VI', 'The States', 'Oath or affirmation by Judges of High Courts', 'Not yet mapped', 0),
  ('220', 'Part VI', 'The States', 'Restriction on practice after being a permanent Judge', 'Not yet mapped', 0),
  ('221', 'Part VI', 'The States', 'Salaries, etc., of Judges', 'Not yet mapped', 0),
  ('222', 'Part VI', 'The States', 'Transfer of a Judge from one High Court to another', 'Not yet mapped', 0),
  ('223', 'Part VI', 'The States', 'Appointment of acting Chief Justice', 'Not yet mapped', 0),
  ('224', 'Part VI', 'The States', 'Appointment of additional and acting Judges', 'Not yet mapped', 0),
  ('224A', 'Part VI', 'The States', 'Appointment of retired Judges at sittings of High Courts', 'Not yet mapped', 0),
  ('225', 'Part VI', 'The States', 'Jurisdiction of existing High Courts', 'Not yet mapped', 0),
  ('226', 'Part VI', 'The States', 'Power of High Courts to issue certain writs', 'Civil Matters, Criminal Law', 2),
  ('226A', 'Part VI', 'The States', 'Constitutional validity of Central laws not to be considered in proceedings under article 226.', 'Not yet mapped', 0),
  ('227', 'Part VI', 'The States', 'Power of superintendence over all courts by the High Court', 'Civil Matters, Criminal Law', 2),
  ('228', 'Part VI', 'The States', 'Transfer of certain cases to High Court', 'Not yet mapped', 0),
  ('228A', 'Part VI', 'The States', 'Special provisions as to disposal of questions relating to constitutional validity of State laws.', 'Not yet mapped', 0),
  ('229', 'Part VI', 'The States', 'Officers and servants and the expenses of High Courts', 'Not yet mapped', 0),
  ('230', 'Part VI', 'The States', 'Extension of jurisdiction of High Courts to Union territories', 'Not yet mapped', 0),
  ('231', 'Part VI', 'The States', 'Establishment of a common High Court for two or more States', 'Not yet mapped', 0),
  ('232', 'Part VI', 'The States', 'Interpretation', 'Not yet mapped', 0),
  ('233', 'Part VI', 'The States', 'Appointment of district judges', 'Not yet mapped', 0),
  ('233A', 'Part VI', 'The States', 'Validation of appointments of, and judgments, etc., delivered by, certain district judges', 'Not yet mapped', 0),
  ('234', 'Part VI', 'The States', 'Recruitment of persons other than district judges to the judicial service', 'Not yet mapped', 0),
  ('235', 'Part VI', 'The States', 'Control over subordinate courts', 'Not yet mapped', 0),
  ('236', 'Part VI', 'The States', 'Interpretation', 'Not yet mapped', 0),
  ('237', 'Part VI', 'The States', 'Application of the provisions of this Chapter to certain class or classes of magistrates', 'Not yet mapped', 0),
  ('239', 'Part VIII', 'The Union Territories', 'Administration of Union territories', 'Not yet mapped', 0),
  ('239AA', 'Part VIII', 'The Union Territories', 'Special provisions with respect to Delhi', 'Not yet mapped', 0),
  ('239AB', 'Part VIII', 'The Union Territories', 'Provision in case of failure of constitutional machinery', 'Not yet mapped', 0),
  ('239B', 'Part VIII', 'The Union Territories', 'Power of administrator to promulgate Ordinances during recess of Legislature', 'Not yet mapped', 0),
  ('240', 'Part VIII', 'The Union Territories', 'Power of President to make regulations for certain Union territories', 'Not yet mapped', 0),
  ('241', 'Part VIII', 'The Union Territories', 'High Courts for Union territories', 'Not yet mapped', 0),
  ('242', 'Part VIII', 'The Union Territories', 'Coorg.', 'Not yet mapped', 0),
  ('243', 'Part IX', 'The Panchayats', 'Definitions', 'Not yet mapped', 0),
  ('243A', 'Part IX', 'The Panchayats', 'Gram Sabha', 'Not yet mapped', 0),
  ('243B', 'Part IX', 'The Panchayats', 'Constitution of Panchayats', 'Not yet mapped', 0),
  ('243C', 'Part IX', 'The Panchayats', 'Composition of Panchayats', 'Not yet mapped', 0),
  ('243D', 'Part IX', 'The Panchayats', 'Reservation of seats', 'Not yet mapped', 0),
  ('243E', 'Part IX', 'The Panchayats', 'Duration of Panchayats, etc', 'Not yet mapped', 0),
  ('243F', 'Part IX', 'The Panchayats', 'Disqualifications for membership', 'Not yet mapped', 0),
  ('243G', 'Part IX', 'The Panchayats', 'Powers, authority and responsibilities of Panchayats', 'Not yet mapped', 0),
  ('243H', 'Part IX', 'The Panchayats', 'Powers to impose taxes by, and Funds of, the Panchayats', 'Not yet mapped', 0),
  ('243I', 'Part IX', 'The Panchayats', 'Constitution of Finance Commission to review financial position', 'Not yet mapped', 0),
  ('243J', 'Part IX', 'The Panchayats', 'Audit of accounts of Panchayats', 'Not yet mapped', 0),
  ('243K', 'Part IX', 'The Panchayats', 'Elections to the Panchayats', 'Not yet mapped', 0),
  ('243L', 'Part IX', 'The Panchayats', 'Application to Union territories', 'Not yet mapped', 0),
  ('243M', 'Part IX', 'The Panchayats', 'Part not to apply to certain areas', 'Not yet mapped', 0),
  ('243N', 'Part IX', 'The Panchayats', 'Continuance of existing laws and Panchayats', 'Not yet mapped', 0),
  ('243O', 'Part IX', 'The Panchayats', 'Bar to interference by courts in electoral matters', 'Not yet mapped', 0),
  ('243P', 'Part IXA', 'The Municipalities', 'Definitions', 'Not yet mapped', 0),
  ('243Q', 'Part IXA', 'The Municipalities', 'Constitution of Municipalities', 'Not yet mapped', 0),
  ('243R', 'Part IXA', 'The Municipalities', 'Composition of Municipalities', 'Not yet mapped', 0),
  ('243S', 'Part IXA', 'The Municipalities', 'Constitution and composition of Wards Committees, etc', 'Not yet mapped', 0),
  ('243T', 'Part IXA', 'The Municipalities', 'Reservation of seats', 'Not yet mapped', 0),
  ('243U', 'Part IXA', 'The Municipalities', 'Duration of Municipalities, etc', 'Not yet mapped', 0),
  ('243V', 'Part IXA', 'The Municipalities', 'Disqualifications for membership', 'Not yet mapped', 0),
  ('243W', 'Part IXA', 'The Municipalities', 'Powers, authority and responsibilities of Municipalities, etc', 'Not yet mapped', 0),
  ('243X', 'Part IXA', 'The Municipalities', 'Power to impose taxes by, and Funds of, the Municipalities', 'Not yet mapped', 0),
  ('243Y', 'Part IXA', 'The Municipalities', 'Finance Commission', 'Not yet mapped', 0),
  ('243Z', 'Part IXA', 'The Municipalities', 'Audit of accounts of Municipalities', 'Not yet mapped', 0),
  ('243ZA', 'Part IXA', 'The Municipalities', 'Elections to the Municipalities', 'Not yet mapped', 0),
  ('243ZB', 'Part IXA', 'The Municipalities', 'Application to Union territories', 'Not yet mapped', 0),
  ('243ZC', 'Part IXA', 'The Municipalities', 'Part not to apply to certain areas', 'Not yet mapped', 0),
  ('243ZD', 'Part IXA', 'The Municipalities', 'Committee for district planning', 'Not yet mapped', 0),
  ('243ZE', 'Part IXA', 'The Municipalities', 'Committee for Metropolitan planning', 'Not yet mapped', 0),
  ('243ZF', 'Part IXA', 'The Municipalities', 'Continuance of existing laws and Municipalities', 'Not yet mapped', 0),
  ('243ZG', 'Part IXA', 'The Municipalities', 'Bar to interference by courts in electoral matters', 'Not yet mapped', 0),
  ('243ZH', 'Part IXB', 'The Co-operative Societies', 'Definitions', 'Not yet mapped', 0),
  ('243ZJ', 'Part IXB', 'The Co-operative Societies', 'Number and term of members of board and its office bearers', 'Not yet mapped', 0),
  ('243ZK', 'Part IXB', 'The Co-operative Societies', 'Election of members of board', 'Not yet mapped', 0),
  ('243ZL', 'Part IXB', 'The Co-operative Societies', 'Supersession and suspension of board and interim management', 'Not yet mapped', 0),
  ('243ZM', 'Part IXB', 'The Co-operative Societies', 'Audit of accounts of co-operative societies', 'Not yet mapped', 0),
  ('243ZN', 'Part IXB', 'The Co-operative Societies', 'Convening of general body meetings', 'Not yet mapped', 0),
  ('243ZO', 'Part IXB', 'The Co-operative Societies', 'Right of a member to get information', 'Not yet mapped', 0),
  ('243ZP', 'Part IXB', 'The Co-operative Societies', 'Returns', 'Not yet mapped', 0),
  ('243ZQ', 'Part IXB', 'The Co-operative Societies', 'Offences and penalties', 'Not yet mapped', 0),
  ('243ZR', 'Part IXB', 'The Co-operative Societies', 'Application to multi-State co-operative societies', 'Not yet mapped', 0),
  ('243ZS', 'Part IXB', 'The Co-operative Societies', 'Application to Union territories', 'Not yet mapped', 0),
  ('243ZT', 'Part IXB', 'The Co-operative Societies', 'Continuance of existing laws', 'Not yet mapped', 0),
  ('244', 'Part X', 'The Scheduled and Tribal Areas', 'Administration of Scheduled Areas and Tribal Areas', 'Not yet mapped', 0),
  ('244A', 'Part X', 'The Scheduled and Tribal Areas', 'Formation of an autonomous State comprising certain tribal areas in Assam and creation of local Legislature or Council of Ministers or both therefor', 'Not yet mapped', 0),
  ('245', 'Part XI', 'Relations between the Union and the States', 'Extent of laws made by Parliament and by the Legislatures of States', 'Not yet mapped', 0),
  ('246', 'Part XI', 'Relations between the Union and the States', 'Subject-matter of laws made by Parliament and by the Legislatures of States', 'Traffic Rules', 1),
  ('246A', 'Part XI', 'Relations between the Union and the States', 'Special provision with respect to goods and services tax', 'Not yet mapped', 0),
  ('247', 'Part XI', 'Relations between the Union and the States', 'Power of Parliament to provide for the establishment of certain additional courts', 'Not yet mapped', 0),
  ('248', 'Part XI', 'Relations between the Union and the States', 'Residuary powers of legislation', 'Not yet mapped', 0),
  ('249', 'Part XI', 'Relations between the Union and the States', 'Power of Parliament to legislate with respect to a matter in the State List in the national interest', 'Not yet mapped', 0),
  ('250', 'Part XI', 'Relations between the Union and the States', 'Power of Parliament to legislate with respect to any matter in the State List if a Proclamation of Emergency is in operation', 'Not yet mapped', 0),
  ('251', 'Part XI', 'Relations between the Union and the States', 'Inconsistency between laws made by Parliament under articles 249 and 250 and laws made by the Legislatures of States', 'Not yet mapped', 0),
  ('252', 'Part XI', 'Relations between the Union and the States', 'Power of Parliament to legislate for two or more States by consent and adoption of such legislation by any other State', 'Not yet mapped', 0),
  ('253', 'Part XI', 'Relations between the Union and the States', 'Legislation for giving effect to international agreements', 'Not yet mapped', 0),
  ('254', 'Part XI', 'Relations between the Union and the States', 'Inconsistency between laws made by Parliament and laws made by the Legislatures of States', 'Not yet mapped', 0),
  ('255', 'Part XI', 'Relations between the Union and the States', 'Requirements as to recommendations and previous sanctions to be regarded as matters of procedure only', 'Not yet mapped', 0),
  ('256', 'Part XI', 'Relations between the Union and the States', 'Obligation of States and the Union', 'Not yet mapped', 0),
  ('257', 'Part XI', 'Relations between the Union and the States', 'Control of the Union over States in certain cases', 'Not yet mapped', 0),
  ('257A', 'Part XI', 'Relations between the Union and the States', 'Assistance to States by deployment of armed forces or other forces of the Union.', 'Not yet mapped', 0),
  ('258', 'Part XI', 'Relations between the Union and the States', 'Power of the Union to confer powers, etc., on States in certain cases', 'Not yet mapped', 0),
  ('258A', 'Part XI', 'Relations between the Union and the States', 'Power of the States to entrust functions to the Union', 'Not yet mapped', 0),
  ('259', 'Part XI', 'Relations between the Union and the States', 'Armed Forces in States in Part B of the First Schedule.', 'Not yet mapped', 0),
  ('260', 'Part XI', 'Relations between the Union and the States', 'Jurisdiction of the Union in relation to territories outside India', 'Not yet mapped', 0),
  ('261', 'Part XI', 'Relations between the Union and the States', 'Public acts, records and judicial proceedings', 'Not yet mapped', 0),
  ('262', 'Part XI', 'Relations between the Union and the States', 'Adjudication of disputes relating to waters of inter-State rivers or river valleys', 'Not yet mapped', 0),
  ('263', 'Part XI', 'Relations between the Union and the States', 'Provisions with respect to an inter-State Council', 'Not yet mapped', 0),
  ('264', 'Part XII', 'Finance, Property, Contracts and Suits', 'Interpretation', 'Not yet mapped', 0),
  ('265', 'Part XII', 'Finance, Property, Contracts and Suits', 'Taxes not to be imposed save by authority of law', 'Property & Rental', 1),
  ('266', 'Part XII', 'Finance, Property, Contracts and Suits', 'Consolidated Funds and public accounts of India and of the States', 'Not yet mapped', 0),
  ('267', 'Part XII', 'Finance, Property, Contracts and Suits', 'Contingency Fund', 'Not yet mapped', 0),
  ('268', 'Part XII', 'Finance, Property, Contracts and Suits', 'Duties levied by the Union but collected and appropriated by the States', 'Not yet mapped', 0),
  ('269', 'Part XII', 'Finance, Property, Contracts and Suits', 'Taxes levied and collected by the Union but assigned to the States', 'Not yet mapped', 0),
  ('269A', 'Part XII', 'Finance, Property, Contracts and Suits', 'Levy and collection of goods and services tax in course of inter-State trade or commerce', 'Not yet mapped', 0),
  ('270', 'Part XII', 'Finance, Property, Contracts and Suits', 'Taxes levied and distributed between the Union and the States', 'Not yet mapped', 0),
  ('271', 'Part XII', 'Finance, Property, Contracts and Suits', 'Surcharge on certain duties and taxes for purposes of the Union', 'Not yet mapped', 0),
  ('272', 'Part XII', 'Finance, Property, Contracts and Suits', 'Taxes which are levied and collected by the Union and may be distributed between the Union and the States.', 'Not yet mapped', 0),
  ('273', 'Part XII', 'Finance, Property, Contracts and Suits', 'Grants in lieu of export duty on jute and jute products', 'Not yet mapped', 0),
  ('274', 'Part XII', 'Finance, Property, Contracts and Suits', 'Prior recommendation of President required to Bills affecting taxation in which States are interested', 'Not yet mapped', 0),
  ('275', 'Part XII', 'Finance, Property, Contracts and Suits', 'Grants from the Union to certain States', 'Not yet mapped', 0),
  ('276', 'Part XII', 'Finance, Property, Contracts and Suits', 'Taxes on professions, trades, callings and employments', 'Not yet mapped', 0),
  ('277', 'Part XII', 'Finance, Property, Contracts and Suits', 'Savings', 'Not yet mapped', 0),
  ('278', 'Part XII', 'Finance, Property, Contracts and Suits', 'Agreement with States in Part B of the First Schedule with regard to certain financial matters.', 'Not yet mapped', 0),
  ('279', 'Part XII', 'Finance, Property, Contracts and Suits', 'Calculation of “net proceeds”, etc', 'Not yet mapped', 0),
  ('279A', 'Part XII', 'Finance, Property, Contracts and Suits', 'Goods and Services Tax Council', 'Not yet mapped', 0),
  ('280', 'Part XII', 'Finance, Property, Contracts and Suits', 'Finance Commission', 'Not yet mapped', 0),
  ('281', 'Part XII', 'Finance, Property, Contracts and Suits', 'Recommendations of the Finance Commission', 'Not yet mapped', 0),
  ('282', 'Part XII', 'Finance, Property, Contracts and Suits', 'Expenditure defrayable by the Union or a State out of its revenues', 'Not yet mapped', 0),
  ('283', 'Part XII', 'Finance, Property, Contracts and Suits', 'Custody, etc., of Consolidated Funds, Contingency Funds and moneys credited to the public accounts', 'Not yet mapped', 0),
  ('284', 'Part XII', 'Finance, Property, Contracts and Suits', 'Custody of suitors'' deposits and other moneys received by public servants and courts', 'Not yet mapped', 0),
  ('285', 'Part XII', 'Finance, Property, Contracts and Suits', 'Exemption of property of the Union from State taxation', 'Not yet mapped', 0),
  ('286', 'Part XII', 'Finance, Property, Contracts and Suits', 'Restrictions as to imposition of tax on the sale or purchase of goods', 'Not yet mapped', 0),
  ('287', 'Part XII', 'Finance, Property, Contracts and Suits', 'Exemption from taxes on electricity', 'Not yet mapped', 0),
  ('288', 'Part XII', 'Finance, Property, Contracts and Suits', 'Exemption from taxation by States in respect of water or electricity in certain cases', 'Not yet mapped', 0),
  ('289', 'Part XII', 'Finance, Property, Contracts and Suits', 'Exemption of property and income of a State from Union taxation', 'Not yet mapped', 0),
  ('290', 'Part XII', 'Finance, Property, Contracts and Suits', 'Adjustment in respect of certain expenses and pensions', 'Not yet mapped', 0),
  ('290A', 'Part XII', 'Finance, Property, Contracts and Suits', 'Annual payment to certain Devaswom Funds', 'Not yet mapped', 0),
  ('291', 'Part XII', 'Finance, Property, Contracts and Suits', 'Privy purse sums of Rulers.', 'Not yet mapped', 0),
  ('292', 'Part XII', 'Finance, Property, Contracts and Suits', 'Borrowing by the Government of India', 'Not yet mapped', 0),
  ('293', 'Part XII', 'Finance, Property, Contracts and Suits', 'Borrowing by States', 'Not yet mapped', 0),
  ('294', 'Part XII', 'Finance, Property, Contracts and Suits', 'Succession to property, assets, rights, liabilities and obligations in certain cases', 'Not yet mapped', 0),
  ('295', 'Part XII', 'Finance, Property, Contracts and Suits', 'Succession to property, assets, rights, liabilities and obligations in other cases', 'Not yet mapped', 0),
  ('296', 'Part XII', 'Finance, Property, Contracts and Suits', 'Property accruing by escheat or lapse or as bona vacantia', 'Not yet mapped', 0),
  ('297', 'Part XII', 'Finance, Property, Contracts and Suits', 'Things of value within territorial waters or continental shelf and resources of the exclusive economic zone to vest in the Union', 'Not yet mapped', 0),
  ('298', 'Part XII', 'Finance, Property, Contracts and Suits', 'Power to carry on trade, etc', 'Not yet mapped', 0),
  ('299', 'Part XII', 'Finance, Property, Contracts and Suits', 'Contracts', 'Not yet mapped', 0),
  ('300', 'Part XII', 'Finance, Property, Contracts and Suits', 'Suits and proceedings', 'Property & Rental', 1),
  ('300A', 'Part XII', 'Finance, Property, Contracts and Suits', 'Persons not to be deprived of property save by authority of law', 'Civil Matters, Consumer Rights, Property & Rental', 3),
  ('301', 'Part XIII', 'Trade, Commerce and Intercourse within the Territory of India', 'Freedom of trade, commerce and intercourse', 'Not yet mapped', 0),
  ('302', 'Part XIII', 'Trade, Commerce and Intercourse within the Territory of India', 'Power of Parliament to impose restrictions on trade, commerce and intercourse', 'Not yet mapped', 0),
  ('303', 'Part XIII', 'Trade, Commerce and Intercourse within the Territory of India', 'Restrictions on the legislative powers of the Union and of the States with regard to trade and commerce', 'Not yet mapped', 0),
  ('304', 'Part XIII', 'Trade, Commerce and Intercourse within the Territory of India', 'Restrictions on trade, commerce and intercourse among States', 'Not yet mapped', 0),
  ('305', 'Part XIII', 'Trade, Commerce and Intercourse within the Territory of India', 'Saving of existing laws and laws providing for State monopolies', 'Not yet mapped', 0),
  ('306', 'Part XIII', 'Trade, Commerce and Intercourse within the Territory of India', 'Power of certain States in Part B of the First Schedule to impose restrictions on trade and commerce.', 'Not yet mapped', 0),
  ('307', 'Part XIII', 'Trade, Commerce and Intercourse within the Territory of India', 'Appointment of authority for carrying out the purposes of articles 301 to 304', 'Not yet mapped', 0),
  ('308', 'Part XIV', 'Services under the Union and the States', 'Interpretation', 'Not yet mapped', 0),
  ('309', 'Part XIV', 'Services under the Union and the States', 'Recruitment and conditions of service of persons serving the Union or a State', 'Not yet mapped', 0),
  ('310', 'Part XIV', 'Services under the Union and the States', 'Tenure of office of persons serving the Union or a State', 'Not yet mapped', 0),
  ('311', 'Part XIV', 'Services under the Union and the States', 'Dismissal, removal or reduction in rank of persons employed in civil capacities under the Union or a State', 'Criminal Law', 1),
  ('312', 'Part XIV', 'Services under the Union and the States', 'All-India services', 'Not yet mapped', 0),
  ('312A', 'Part XIV', 'Services under the Union and the States', 'Power of Parliament to vary or revoke conditions of service of officers of certain services', 'Not yet mapped', 0),
  ('313', 'Part XIV', 'Services under the Union and the States', 'Transitional provisions', 'Not yet mapped', 0),
  ('314', 'Part XIV', 'Services under the Union and the States', 'Provision for protection of existing officers of certain services.', 'Not yet mapped', 0),
  ('315', 'Part XIV', 'Services under the Union and the States', 'Public Service Commissions for the Union and for the States', 'Not yet mapped', 0),
  ('316', 'Part XIV', 'Services under the Union and the States', 'Appointment and term of office of members', 'Not yet mapped', 0),
  ('317', 'Part XIV', 'Services under the Union and the States', 'Removal and suspension of a member of a Public Service Commission', 'Not yet mapped', 0),
  ('318', 'Part XIV', 'Services under the Union and the States', 'Power to make regulations as to conditions of service of members and staff of the Commission', 'Not yet mapped', 0),
  ('319', 'Part XIV', 'Services under the Union and the States', 'Prohibition as to the holding of offices by members of Commission on ceasing to be such members', 'Not yet mapped', 0),
  ('320', 'Part XIV', 'Services under the Union and the States', 'Functions of Public Service Commissions', 'Not yet mapped', 0),
  ('321', 'Part XIV', 'Services under the Union and the States', 'Power to extend functions of Public Service Commissions', 'Not yet mapped', 0),
  ('322', 'Part XIV', 'Services under the Union and the States', 'Expenses of Public Service Commissions', 'Not yet mapped', 0),
  ('323', 'Part XIV', 'Services under the Union and the States', 'Reports of Public Service Commissions', 'Not yet mapped', 0),
  ('323A', 'Part XIVA', 'Tribunals', 'Administrative tribunals', 'Not yet mapped', 0),
  ('323B', 'Part XIV', 'Services under the Union and the States', 'Tribunals for other matters', 'Not yet mapped', 0),
  ('324', 'Part XV', 'Elections', 'Superintendence, direction and control of elections to be vested in an Election Commission', 'General Awareness', 1),
  ('325', 'Part XV', 'Elections', 'No person to be ineligible for inclusion in, or to claim to be included in a special, electoral roll on grounds of religion, race, caste or sex', 'Not yet mapped', 0),
  ('326', 'Part XV', 'Elections', 'Elections to the House of the People and to the Legislative Assemblies of States to be on the basis of adult suffrage', 'Not yet mapped', 0),
  ('327', 'Part XV', 'Elections', 'Power of Parliament to make provision with respect to elections to Legislatures', 'Not yet mapped', 0),
  ('328', 'Part XV', 'Elections', 'Power of Legislature of a State to make provision with respect to elections to such Legislature', 'Not yet mapped', 0),
  ('329', 'Part XV', 'Elections', 'Bar to interference by courts in electoral matters', 'Not yet mapped', 0),
  ('330', 'Part XVI', 'Special Provisions relating to certain Classes', 'Reservation of seats for Scheduled Castes and Scheduled Tribes in the House of the People', 'Not yet mapped', 0),
  ('331', 'Part XVI', 'Special Provisions relating to certain Classes', 'Representation of the Anglo-Indian Community in the House of the People', 'Not yet mapped', 0),
  ('332', 'Part XVI', 'Special Provisions relating to certain Classes', 'Reservation of seats for Scheduled Castes and Scheduled Tribes in the Legislative Assemblies of the States', 'Not yet mapped', 0),
  ('332A', 'Part XVI', 'Special Provisions relating to certain Classes', 'Reservation of seats for women in the Legislative Assemblies of the States', 'Not yet mapped', 0),
  ('333', 'Part XVI', 'Special Provisions relating to certain Classes', 'Representation of the Anglo-Indian community in the Legislative Assemblies of the States', 'Not yet mapped', 0),
  ('334', 'Part XVI', 'Special Provisions relating to certain Classes', 'Reservation of seats and special representation to cease after certain period', 'Not yet mapped', 0),
  ('334A', 'Part XVI', 'Special Provisions relating to certain Classes', 'Reservation of seats for women take effect', 'Not yet mapped', 0),
  ('335', 'Part XVI', 'Special Provisions relating to certain Classes', 'Claims of Scheduled Castes and Scheduled Tribes to services and posts', 'Not yet mapped', 0),
  ('336', 'Part XVI', 'Special Provisions relating to certain Classes', 'Special provision for Anglo-Indian community in certain services', 'Not yet mapped', 0),
  ('337', 'Part XVI', 'Special Provisions relating to certain Classes', 'Special provision with respect to educational grants for the benefit of Anglo-Indian community', 'Not yet mapped', 0),
  ('338', 'Part XVI', 'Special Provisions relating to certain Classes', 'National Commission for Scheduled Castes', 'Not yet mapped', 0),
  ('338A', 'Part XVI', 'Special Provisions relating to certain Classes', 'National Commission for Scheduled Tribes', 'Not yet mapped', 0),
  ('338B', 'Part XVI', 'Special Provisions relating to certain Classes', 'National Commission for Backward Classes', 'Not yet mapped', 0),
  ('339', 'Part XVI', 'Special Provisions relating to certain Classes', 'Control of the Union over the administration of Scheduled Areas and the welfare of Scheduled Tribes', 'Not yet mapped', 0),
  ('340', 'Part XVI', 'Special Provisions relating to certain Classes', 'Appointment of a Commission to investigate the conditions of backward classes', 'Not yet mapped', 0),
  ('341', 'Part XVI', 'Special Provisions relating to certain Classes', 'Scheduled Castes', 'Not yet mapped', 0),
  ('342', 'Part XVI', 'Special Provisions relating to certain Classes', 'Scheduled Tribes', 'Not yet mapped', 0),
  ('342A', 'Part XVI', 'Special Provisions relating to certain Classes', 'Socially and educationally backward classes', 'Not yet mapped', 0),
  ('343', 'Part XVII', 'Official Language', 'Official language of the Union', 'Not yet mapped', 0),
  ('344', 'Part XVII', 'Official Language', 'Commission and Committee of Parliament on official language', 'Not yet mapped', 0),
  ('345', 'Part XVII', 'Official Language', 'Official language or languages of a State', 'Not yet mapped', 0),
  ('346', 'Part XVII', 'Official Language', 'Official language for communication between one State and another or between a State and the Union', 'Not yet mapped', 0),
  ('347', 'Part XVII', 'Official Language', 'Special provision relating to language spoken by a section of the population of a State', 'Not yet mapped', 0),
  ('348', 'Part XVII', 'Official Language', 'Language to be used in the Supreme Court and in the High Courts and for Acts, Bills, etc', 'Not yet mapped', 0),
  ('349', 'Part XVII', 'Official Language', 'Special procedure for enactment of certain laws relating to language', 'Not yet mapped', 0),
  ('350', 'Part XVII', 'Official Language', 'Language to be used in representations for redress of grievances', 'Not yet mapped', 0),
  ('350A', 'Part XVII', 'Official Language', 'Facilities for instruction in mother-tongue at primary stage', 'Not yet mapped', 0),
  ('350B', 'Part XVII', 'Official Language', 'Special Officer for linguistic minorities', 'Not yet mapped', 0),
  ('351', 'Part XVII', 'Official Language', 'Directive for development of the Hindi language', 'Not yet mapped', 0),
  ('352', 'Part XVIII', 'Emergency Provisions', 'Proclamation of Emergency', 'Not yet mapped', 0),
  ('353', 'Part XVIII', 'Emergency Provisions', 'Effect of Proclamation of Emergency', 'Not yet mapped', 0),
  ('354', 'Part XVIII', 'Emergency Provisions', 'Application of provisions relating to distribution of revenues while a Proclamation of Emergency is in operation', 'Not yet mapped', 0),
  ('355', 'Part XVIII', 'Emergency Provisions', 'Duty of the Union to protect States against external aggression and internal disturbance', 'Not yet mapped', 0),
  ('356', 'Part XVIII', 'Emergency Provisions', 'Provisions in case of failure of constitutional machinery in States', 'Not yet mapped', 0),
  ('357', 'Part XVIII', 'Emergency Provisions', 'Exercise of legislative powers under Proclamation issued under article 356', 'Not yet mapped', 0),
  ('358', 'Part XVIII', 'Emergency Provisions', 'Suspension of provisions of article 19 during emergencies', 'Not yet mapped', 0),
  ('359', 'Part XVIII', 'Emergency Provisions', 'Suspension of the enforcement of the rights conferred by Part III during emergencies', 'Not yet mapped', 0),
  ('360', 'Part XVIII', 'Emergency Provisions', 'Provisions as to financial emergency', 'Not yet mapped', 0),
  ('361', 'Part XIX', 'Miscellaneous', 'Protection of President and Governors and Rajpramukhs', 'Not yet mapped', 0),
  ('361A', 'Part XIX', 'Miscellaneous', 'Protection of publication of proceedings of Parliament and State Legislatures', 'Not yet mapped', 0),
  ('361B', 'Part XIX', 'Miscellaneous', 'Disqualification for appointment on remunerative political post', 'Not yet mapped', 0),
  ('362', 'Part XIX', 'Miscellaneous', 'Rights and privileges of Rulers of Indian States.', 'Not yet mapped', 0),
  ('363', 'Part XIX', 'Miscellaneous', 'Bar to interference by courts in disputes arising out of certain treaties, agreements, etc', 'Not yet mapped', 0),
  ('363A', 'Part XIX', 'Miscellaneous', 'Recognition granted to Rulers of Indian States to cease and privy purses to be abolished', 'Not yet mapped', 0),
  ('364', 'Part XIX', 'Miscellaneous', 'Special provisions as to major ports and aerodromes', 'Not yet mapped', 0),
  ('365', 'Part XIX', 'Miscellaneous', 'Effect of failure to comply with, or to give effect to, directions given by the Union', 'Not yet mapped', 0),
  ('366', 'Part XIX', 'Miscellaneous', 'Definitions', 'Not yet mapped', 0),
  ('367', 'Part XIX', 'Miscellaneous', 'Interpretation', 'Not yet mapped', 0),
  ('368', 'Part XX', 'Amendment of the Constitution', 'Power of Parliament to amend the Constitution and procedure therefor', 'General Awareness', 1),
  ('369', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Temporary power to Parliament to make laws with respect to certain matters in the State List as if they were matters in the Concurrent List', 'Not yet mapped', 0),
  ('370', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Temporary provisions with respect to the State of Jammu and Kashmir', 'General Awareness', 1),
  ('371A', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Special provision with respect to the State of Nagaland', 'Not yet mapped', 0),
  ('371B', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Special provision with respect to the State of Assam', 'Not yet mapped', 0),
  ('371C', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Special provision with respect to the State of Manipur', 'Not yet mapped', 0),
  ('371D', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Special provisions with respect to [the State of Andhra Pradesh or the State of Telangana', 'Not yet mapped', 0),
  ('371E', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Establishment of Central University in Andhra Pradesh', 'Not yet mapped', 0),
  ('371F', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Special provisions with respect to the State of Sikkim', 'Not yet mapped', 0),
  ('371G', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Special provision with respect to the State of Mizoram', 'Not yet mapped', 0),
  ('371H', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Special provision with respect to the State of Arunachal Pradesh', 'Not yet mapped', 0),
  ('371J', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Special provisions with respect to State of Karnataka', 'Not yet mapped', 0),
  ('372', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Continuance in force of existing laws and their adaptation', 'Not yet mapped', 0),
  ('372A', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Power of the President to adapt laws', 'Not yet mapped', 0),
  ('373', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Power of President to make order in respect of persons under preventive detention in certain cases', 'Not yet mapped', 0),
  ('374', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provisions as to Judges of the Federal Court and proceedings pending in the Federal Court or before His Majesty in Council', 'Not yet mapped', 0),
  ('375', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Courts, authorities and officers to continue to function subject to the provisions of the Constitution', 'Not yet mapped', 0),
  ('376', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provisions as to Judges of High Courts', 'Not yet mapped', 0),
  ('377', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provisions as to Comptroller and Auditor-General of India', 'Not yet mapped', 0),
  ('378', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provisions as to Public Service Commissions', 'Not yet mapped', 0),
  ('378A', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Special provision as to duration of Andhra Pradesh Legislative Assembly', 'Not yet mapped', 0),
  ('379', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provisions as to provisional Parliament and the Speaker and Deputy Speaker thereof.', 'Not yet mapped', 0),
  ('380', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provision as to President.', 'Not yet mapped', 0),
  ('381', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Council of Ministers of the President.', 'Not yet mapped', 0),
  ('382', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provisions as to provisional Legislatures for States in Part A of the First Schedule.', 'Not yet mapped', 0),
  ('383', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provision as to Governors of Provinces.', 'Not yet mapped', 0),
  ('384', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Council of Ministers of the Governors.', 'Not yet mapped', 0),
  ('385', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provision as to provisional Legislatures in States in Part B of the First Schedule.', 'Not yet mapped', 0),
  ('386', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Council of Ministers for States in Part B of the First Schedule.', 'Not yet mapped', 0),
  ('387', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Special provision as to determination of population for the purposes of certain elections.', 'Not yet mapped', 0),
  ('388', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provisions as to the filling of casual vacancies in the provisional Parliament and provisional Legislatures of the States.', 'Not yet mapped', 0),
  ('389', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Provision as to Bills pending in the Dominion Legislatures and in the Legislatures of Provinces and Indian States.', 'Not yet mapped', 0),
  ('390', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Money received or raised or expenditure incurred between the commencement of the Constitution and the 31st day of March, 1950', 'Not yet mapped', 0),
  ('391', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Power of the President to amend the First and Fourth Schedules in certain contingencies.', 'Not yet mapped', 0),
  ('392', 'Part XXI', 'Temporary, Transitional and Special Provisions', 'Power of the President to remove difficulties', 'Not yet mapped', 0),
  ('393', 'Part XXII', 'Short title, commencement, authoritative text and repeals', 'Short title', 'Not yet mapped', 0),
  ('394', 'Part XXII', 'Short title, commencement, authoritative text and repeals', 'Commencement', 'Not yet mapped', 0),
  ('394A', 'Part XXII', 'Short title, commencement, authoritative text and repeals', 'Authoritative text in the Hindi language', 'Not yet mapped', 0),
  ('395', 'Part XXII', 'Short title, commencement, authoritative text and repeals', 'Repeals', 'Not yet mapped', 0);

-- 4. Seed Category Tables with Mapped Articles
TRUNCATE TABLE public.law_civil_matters;
INSERT INTO public.law_civil_matters (category, article_no, part_title, article_title, legal_significance)
VALUES
  ('Civil Matters', '14', 'Fundamental Rights', 'Equality before law', 'Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.'),
  ('Civil Matters', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc', 'Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.'),
  ('Civil Matters', '32', 'Fundamental Rights', 'Remedies for enforcement of rights conferred by this Part', 'Heart and soul of the Constitution (Dr. B.R. Ambedkar): Direct right to move the Supreme Court for enforcement of fundamental rights through writs of Habeas Corpus, Mandamus, Prohibition, Quo Warranto, and Certiorari.'),
  ('Civil Matters', '124', 'The Union', 'Establishment and constitution of the Supreme Court', 'Establishes the Supreme Court of India, defining its appointment of judges, tenure, independence, and highest judicial authority.'),
  ('Civil Matters', '131', 'The Union', 'Original jurisdiction of the Supreme Court', 'Confers original and exclusive jurisdiction on the Supreme Court in federal disputes between Government of India and States, or between States.'),
  ('Civil Matters', '136', 'The Union', 'Special leave to appeal by the Supreme Court', 'Empowers the Supreme Court to grant Special Leave to Appeal (SLP) against any judgment, decree, sentence or order from any court or tribunal in India.'),
  ('Civil Matters', '226', 'The States', 'Power of High Courts to issue certain writs', 'Empowers High Courts to issue prerogative writs (Habeas Corpus, Mandamus, Certiorari, etc.) for enforcement of fundamental rights and for any other legal purpose.'),
  ('Civil Matters', '227', 'The States', 'Power of superintendence over all courts by the High Court', 'Grants High Courts the power of superintendence over all subordinate courts and tribunals within their territorial jurisdiction.'),
  ('Civil Matters', '300A', 'Finance, Property, Contracts and Suits', 'Persons not to be deprived of property save by authority of law', 'No person shall be deprived of his property save by authority of law, establishing property as an inalienable constitutional human right.');

TRUNCATE TABLE public.law_consumer_rights;
INSERT INTO public.law_consumer_rights (category, article_no, part_title, article_title, legal_significance)
VALUES
  ('Consumer Rights', '14', 'Fundamental Rights', 'Equality before law', 'Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.'),
  ('Consumer Rights', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc', 'Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.'),
  ('Consumer Rights', '21', 'Fundamental Rights', 'Protection of life and personal liberty', 'Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.'),
  ('Consumer Rights', '38', 'Directive Principles of State Policy', 'State to secure a social order for the promotion of welfare of the people', 'Directs the State to secure a social order promoting welfare of the people and minimizing inequalities in income, status, and opportunity.'),
  ('Consumer Rights', '39', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State', 'Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.'),
  ('Consumer Rights', '47', 'Directive Principles of State Policy', 'Duty of the State to raise the level of nutrition and the standard of living and to improve public health', 'Primary duty of the State to raise the level of nutrition and standard of living of its people, improve public health, and prohibit intoxicating drinks and injurious drugs.'),
  ('Consumer Rights', '300A', 'Finance, Property, Contracts and Suits', 'Persons not to be deprived of property save by authority of law', 'No person shall be deprived of his property save by authority of law, establishing property as an inalienable constitutional human right.');

TRUNCATE TABLE public.law_criminal_law;
INSERT INTO public.law_criminal_law (category, article_no, part_title, article_title, legal_significance)
VALUES
  ('Criminal Law', '14', 'Fundamental Rights', 'Equality before law', 'Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.'),
  ('Criminal Law', '20', 'Fundamental Rights', 'Protection in respect of conviction for offences', 'Provides essential safeguards against retroactive criminal laws (ex-post facto), double jeopardy, and self-incrimination (right to remain silent).'),
  ('Criminal Law', '21', 'Fundamental Rights', 'Protection of life and personal liberty', 'Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.'),
  ('Criminal Law', '22', 'Fundamental Rights', 'Protection against arrest and detention in certain cases', 'Guarantees protection against arbitrary arrest and detention, mandatory right to know grounds of arrest, right to consult an advocate, and mandatory production before a magistrate within 24 hours.'),
  ('Criminal Law', '23', 'Fundamental Rights', 'Prohibition of traffic in human beings and forced labour', 'Strictly prohibits traffic in human beings, begar (forced labour), and other similar forms of exploitation as punishable criminal offences.'),
  ('Criminal Law', '32', 'Fundamental Rights', 'Remedies for enforcement of rights conferred by this Part', 'Heart and soul of the Constitution (Dr. B.R. Ambedkar): Direct right to move the Supreme Court for enforcement of fundamental rights through writs of Habeas Corpus, Mandamus, Prohibition, Quo Warranto, and Certiorari.'),
  ('Criminal Law', '226', 'The States', 'Power of High Courts to issue certain writs', 'Empowers High Courts to issue prerogative writs (Habeas Corpus, Mandamus, Certiorari, etc.) for enforcement of fundamental rights and for any other legal purpose.'),
  ('Criminal Law', '227', 'The States', 'Power of superintendence over all courts by the High Court', 'Grants High Courts the power of superintendence over all subordinate courts and tribunals within their territorial jurisdiction.'),
  ('Criminal Law', '311', 'Services under the Union and the States', 'Dismissal, removal or reduction in rank of persons employed in civil capacities under the Union or a State', 'Constitutional protection for civil servants against arbitrary dismissal, removal, or reduction in rank without inquiry and reasonable opportunity to be heard.');

TRUNCATE TABLE public.law_cyber_crime;
INSERT INTO public.law_cyber_crime (category, article_no, part_title, article_title, legal_significance)
VALUES
  ('Cyber Crime', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc', 'Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.'),
  ('Cyber Crime', '20', 'Fundamental Rights', 'Protection in respect of conviction for offences', 'Provides essential safeguards against retroactive criminal laws (ex-post facto), double jeopardy, and self-incrimination (right to remain silent).'),
  ('Cyber Crime', '21', 'Fundamental Rights', 'Protection of life and personal liberty', 'Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.'),
  ('Cyber Crime', '32', 'Fundamental Rights', 'Remedies for enforcement of rights conferred by this Part', 'Heart and soul of the Constitution (Dr. B.R. Ambedkar): Direct right to move the Supreme Court for enforcement of fundamental rights through writs of Habeas Corpus, Mandamus, Prohibition, Quo Warranto, and Certiorari.');

TRUNCATE TABLE public.law_domestic_violence;
INSERT INTO public.law_domestic_violence (category, article_no, part_title, article_title, legal_significance)
VALUES
  ('Domestic Violence', '14', 'Fundamental Rights', 'Equality before law', 'Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.'),
  ('Domestic Violence', '15', 'Fundamental Rights', 'Prohibition of discrimination on grounds of religion, race, caste, sex or place of birth', 'Prohibits discrimination on grounds of religion, race, caste, sex or place of birth, and empowers the State to make special provisions for women and children.'),
  ('Domestic Violence', '21', 'Fundamental Rights', 'Protection of life and personal liberty', 'Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.'),
  ('Domestic Violence', '23', 'Fundamental Rights', 'Prohibition of traffic in human beings and forced labour', 'Strictly prohibits traffic in human beings, begar (forced labour), and other similar forms of exploitation as punishable criminal offences.'),
  ('Domestic Violence', '38', 'Directive Principles of State Policy', 'State to secure a social order for the promotion of welfare of the people', 'Directs the State to secure a social order promoting welfare of the people and minimizing inequalities in income, status, and opportunity.'),
  ('Domestic Violence', '39', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State', 'Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.'),
  ('Domestic Violence', '51A', 'Fundamental Duties', 'Fundamental duties', 'Enshrines Fundamental Duties of every citizen, including upholding sovereignty, renouncing practices derogatory to women, protecting the natural environment, and striving for excellence.');

TRUNCATE TABLE public.law_general_awareness;
INSERT INTO public.law_general_awareness (category, article_no, part_title, article_title, legal_significance)
VALUES
  ('General Awareness', '1', 'The Union and its Territory', 'Name and territory of the Union', 'Defines the territorial sovereignty of India as a Union of States, guaranteeing jurisdiction of law across all states and union territories.'),
  ('General Awareness', '12', 'Fundamental Rights', 'Definition', 'Defines ''the State'' against which fundamental rights can be claimed, including Government, Parliament, State Legislatures, and local authorities.'),
  ('General Awareness', '13', 'Fundamental Rights', 'Laws inconsistent with or in derogation of the fundamental rights', 'Declares that any law inconsistent with or in derogation of Fundamental Rights is void, establishing constitutional supremacy and judicial review.'),
  ('General Awareness', '14', 'Fundamental Rights', 'Equality before law', 'Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.'),
  ('General Awareness', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc', 'Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.'),
  ('General Awareness', '21', 'Fundamental Rights', 'Protection of life and personal liberty', 'Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.'),
  ('General Awareness', '32', 'Fundamental Rights', 'Remedies for enforcement of rights conferred by this Part', 'Heart and soul of the Constitution (Dr. B.R. Ambedkar): Direct right to move the Supreme Court for enforcement of fundamental rights through writs of Habeas Corpus, Mandamus, Prohibition, Quo Warranto, and Certiorari.'),
  ('General Awareness', '51A', 'Fundamental Duties', 'Fundamental duties', 'Enshrines Fundamental Duties of every citizen, including upholding sovereignty, renouncing practices derogatory to women, protecting the natural environment, and striving for excellence.'),
  ('General Awareness', '74', 'The Union', 'Council of Ministers to aid and advise President', 'Constitutional mandate establishing Council of Ministers headed by the Prime Minister to aid and advise the President of India.'),
  ('General Awareness', '79', 'The Union', 'Constitution of Parliament', 'Establishes the Parliament of India, consisting of the President and two Houses (Council of States / Rajya Sabha and House of the People / Lok Sabha).'),
  ('General Awareness', '124', 'The Union', 'Establishment and constitution of the Supreme Court', 'Establishes the Supreme Court of India, defining its appointment of judges, tenure, independence, and highest judicial authority.'),
  ('General Awareness', '324', 'Elections', 'Superintendence, direction and control of elections to be vested in an Election Commission', 'Vests the superintendence, direction, and control of all elections to Parliament and State Legislatures in an independent Election Commission of India.'),
  ('General Awareness', '368', 'Amendment of the Constitution', 'Power of Parliament to amend the Constitution and procedure therefor', 'Defines the constituent power and procedure of Parliament to amend the Constitution, subject to the inviolable Basic Structure doctrine.'),
  ('General Awareness', '370', 'Temporary, Transitional and Special Provisions', 'Temporary provisions with respect to the State of Jammu and Kashmir', 'Historic temporary provisions governing the special status and constitutional relationship of the State of Jammu and Kashmir.');

TRUNCATE TABLE public.law_labour_employment;
INSERT INTO public.law_labour_employment (category, article_no, part_title, article_title, legal_significance)
VALUES
  ('Labour & Employment', '16', 'Fundamental Rights', 'Equality of opportunity in matters of public employment', 'Guarantees equality of opportunity for all citizens in matters of public employment and prohibits discrimination in state jobs.'),
  ('Labour & Employment', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc', 'Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.'),
  ('Labour & Employment', '21', 'Fundamental Rights', 'Protection of life and personal liberty', 'Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.'),
  ('Labour & Employment', '23', 'Fundamental Rights', 'Prohibition of traffic in human beings and forced labour', 'Strictly prohibits traffic in human beings, begar (forced labour), and other similar forms of exploitation as punishable criminal offences.'),
  ('Labour & Employment', '24', 'Fundamental Rights', 'Prohibition of employment of children in factories, etc', 'Prohibits employment of children below the age of 14 years in any factory, mine, or other hazardous employment.'),
  ('Labour & Employment', '38', 'Directive Principles of State Policy', 'State to secure a social order for the promotion of welfare of the people', 'Directs the State to secure a social order promoting welfare of the people and minimizing inequalities in income, status, and opportunity.'),
  ('Labour & Employment', '39', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State', 'Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.'),
  ('Labour & Employment', '41', 'Directive Principles of State Policy', 'Right to work, to education and to public assistance in certain cases', 'Directs the State to make effective provision for securing right to work, education, and public assistance in cases of unemployment, old age, sickness, and disablement.'),
  ('Labour & Employment', '42', 'Directive Principles of State Policy', 'Provision for just and humane conditions of work and maternity relief', 'Mandates the State to make provisions for securing just and humane conditions of work and for maternity relief for women.'),
  ('Labour & Employment', '43', 'Directive Principles of State Policy', 'Living wage, etc., for workers', 'Directs the State to secure living wages, decent standard of life, and social and cultural opportunities for all agricultural and industrial workers.'),
  ('Labour & Employment', '43A', 'Directive Principles of State Policy', 'Participation of workers in management of industries', 'Directs the State to take steps to secure the participation of workers in the management of undertakings and establishments.'),
  ('Labour & Employment', '43B', 'Directive Principles of State Policy', 'Promotion of co-operative societies', 'Promotes voluntary formation, autonomous functioning, and professional management of co-operative societies.');

TRUNCATE TABLE public.law_property_rental;
INSERT INTO public.law_property_rental (category, article_no, part_title, article_title, legal_significance)
VALUES
  ('Property & Rental', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc', 'Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.'),
  ('Property & Rental', '21', 'Fundamental Rights', 'Protection of life and personal liberty', 'Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.'),
  ('Property & Rental', '26', 'Fundamental Rights', 'Freedom to manage religious affairs', 'Provides freedom to manage religious affairs, establish institutions, and own and acquire movable and immovable property.'),
  ('Property & Rental', '31A', 'Fundamental Rights', 'Saving of laws providing for acquisition of estates, etc', 'Saves specific laws providing for state acquisition of estates and agrarian reforms from being challenged under fundamental rights.'),
  ('Property & Rental', '39', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State', 'Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.'),
  ('Property & Rental', '265', 'Finance, Property, Contracts and Suits', 'Taxes not to be imposed save by authority of law', 'Fundamental financial protection: No tax shall be levied or collected except by authority of law enacted by competent legislature.'),
  ('Property & Rental', '300', 'Finance, Property, Contracts and Suits', 'Suits and proceedings', 'Provides constitutional authority for suits and legal proceedings by or against the Government of India and the Government of a State.'),
  ('Property & Rental', '300A', 'Finance, Property, Contracts and Suits', 'Persons not to be deprived of property save by authority of law', 'No person shall be deprived of his property save by authority of law, establishing property as an inalienable constitutional human right.');

TRUNCATE TABLE public.law_traffic_rules;
INSERT INTO public.law_traffic_rules (category, article_no, part_title, article_title, legal_significance)
VALUES
  ('Traffic Rules', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc', 'Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.'),
  ('Traffic Rules', '21', 'Fundamental Rights', 'Protection of life and personal liberty', 'Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.'),
  ('Traffic Rules', '48A', 'Directive Principles of State Policy', 'Protection and improvement of environment and safeguarding of forests and wild life', 'Mandates the State to protect and improve the environment, and to safeguard forests and wildlife of the country.'),
  ('Traffic Rules', '51A', 'Fundamental Duties', 'Fundamental duties', 'Enshrines Fundamental Duties of every citizen, including upholding sovereignty, renouncing practices derogatory to women, protecting the natural environment, and striving for excellence.'),
  ('Traffic Rules', '246', 'Relations between the Union and the States', 'Subject-matter of laws made by Parliament and by the Legislatures of States', 'Delineates legislative competence between Parliament (Union List) and State Legislatures (State & Concurrent Lists), governing motor vehicles, traffic, and police.');

TRUNCATE TABLE public.law_women_child_safety;
INSERT INTO public.law_women_child_safety (category, article_no, part_title, article_title, legal_significance)
VALUES
  ('Women & Child Safety', '14', 'Fundamental Rights', 'Equality before law', 'Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.'),
  ('Women & Child Safety', '15', 'Fundamental Rights', 'Prohibition of discrimination on grounds of religion, race, caste, sex or place of birth', 'Prohibits discrimination on grounds of religion, race, caste, sex or place of birth, and empowers the State to make special provisions for women and children.'),
  ('Women & Child Safety', '21', 'Fundamental Rights', 'Protection of life and personal liberty', 'Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.'),
  ('Women & Child Safety', '21A', 'Fundamental Rights', 'Right to education', 'Direct constitutional guarantee mandating the State to provide free and compulsory education to all children aged 6 to 14 years.'),
  ('Women & Child Safety', '23', 'Fundamental Rights', 'Prohibition of traffic in human beings and forced labour', 'Strictly prohibits traffic in human beings, begar (forced labour), and other similar forms of exploitation as punishable criminal offences.'),
  ('Women & Child Safety', '24', 'Fundamental Rights', 'Prohibition of employment of children in factories, etc', 'Prohibits employment of children below the age of 14 years in any factory, mine, or other hazardous employment.'),
  ('Women & Child Safety', '39', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State', 'Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.'),
  ('Women & Child Safety', '42', 'Directive Principles of State Policy', 'Provision for just and humane conditions of work and maternity relief', 'Mandates the State to make provisions for securing just and humane conditions of work and for maternity relief for women.'),
  ('Women & Child Safety', '45', 'Directive Principles of State Policy', 'Provision for early childhood care and education to children below the age of six years', 'Directs the State to provide early childhood care and education for all children until they complete the age of six years.'),
  ('Women & Child Safety', '46', 'Directive Principles of State Policy', 'Promotion of educational and economic interests of Scheduled Castes, Scheduled Tribes and other weaker sections', 'Directs the State to promote with special care the educational and economic interests of Scheduled Castes, Scheduled Tribes, and weaker sections, and protect them from social injustice.'),
  ('Women & Child Safety', '51A', 'Fundamental Duties', 'Fundamental duties', 'Enshrines Fundamental Duties of every citizen, including upholding sovereignty, renouncing practices derogatory to women, protecting the natural environment, and striving for excellence.');

-- 5. Unified View for all Category Laws
CREATE OR REPLACE VIEW public.vw_all_category_laws AS
SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.law_civil_matters
UNION ALL
SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.law_consumer_rights
UNION ALL
SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.law_criminal_law
UNION ALL
SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.law_cyber_crime
UNION ALL
SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.law_domestic_violence
UNION ALL
SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.law_general_awareness
UNION ALL
SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.law_labour_employment
UNION ALL
SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.law_property_rental
UNION ALL
SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.law_traffic_rules
UNION ALL
SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.law_women_child_safety;

-- 36_admin_complaints_evidence_rls.sql
-- Grant verified administrators (public.is_admin, including confirmed @saveetha.com domain users)
-- read/update visibility across complaints, evidence, and user_profiles
CREATE OR REPLACE FUNCTION public.is_admin(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF user_uuid IS NULL THEN
    RETURN FALSE;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.admin_users WHERE id = user_uuid AND role = 'admin'
  ) OR EXISTS (
    SELECT 1 FROM auth.users
    WHERE id = user_uuid
      AND email_confirmed_at IS NOT NULL
      AND lower(email) LIKE '%@saveetha.com'
  );
END;
$$;

DROP POLICY IF EXISTS "Admins can view all complaints" ON public.complaints;
CREATE POLICY "Admins can view all complaints"
  ON public.complaints FOR SELECT
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can update complaint status" ON public.complaints;
CREATE POLICY "Admins can update complaint status"
  ON public.complaints FOR UPDATE
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view all evidence" ON public.evidence;
CREATE POLICY "Admins can view all evidence"
  ON public.evidence FOR SELECT
  USING (public.is_admin(auth.uid()));

DO $$
BEGIN
  IF to_regclass('public.user_profiles') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "Admins can view all user_profiles" ON public.user_profiles';
    EXECUTE 'CREATE POLICY "Admins can view all user_profiles" ON public.user_profiles FOR SELECT USING (public.is_admin(auth.uid()))';
  END IF;
END $$;
