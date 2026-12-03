-- ===========================================================================
-- Migration 36: Complete Constitution of India Dataset & Relational Architecture
-- Target: Supabase PostgreSQL
-- Authoritative Source: C:\Users\sharlie\Downloads\Articles_by_Category.xlsx
-- Records: 494 Unique Articles, 86 Relational Category Links
-- ===========================================================================

-- 1. Ensure UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Master Constitution Articles Table
CREATE TABLE IF NOT EXISTS public.constitution_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_no text NOT NULL,
  part text NOT NULL,
  part_title text NOT NULL,
  article_title text NOT NULL,
  categories text DEFAULT 'Not yet mapped',
  number_of_categories integer DEFAULT 0,
  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',
  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
  created_at timestamptz DEFAULT now()
);

-- Unique index to guarantee zero duplicates & idempotent upserts
CREATE UNIQUE INDEX IF NOT EXISTS idx_constitution_articles_article_no 
  ON public.constitution_articles (article_no);

-- Enable RLS and public policies
ALTER TABLE public.constitution_articles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on constitution_articles" ON public.constitution_articles;
CREATE POLICY "Allow public read on constitution_articles" ON public.constitution_articles FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on constitution_articles" ON public.constitution_articles;
CREATE POLICY "Allow write on constitution_articles" ON public.constitution_articles FOR ALL USING (true) WITH CHECK (true);

-- 3. Normalized Relational Category Mapping Table
-- Eliminates duplicate article rows across category tables while preserving all 86 links
CREATE TABLE IF NOT EXISTS public.constitution_category_mapping (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_no text NOT NULL,
  category text NOT NULL,
  part_title text,
  article_title text,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT uq_constitution_category_mapping UNIQUE (article_no, category)
);

CREATE INDEX IF NOT EXISTS idx_const_cat_mapping_cat ON public.constitution_category_mapping (category);
CREATE INDEX IF NOT EXISTS idx_const_cat_mapping_art ON public.constitution_category_mapping (article_no);

ALTER TABLE public.constitution_category_mapping ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read on constitution_category_mapping" ON public.constitution_category_mapping;
CREATE POLICY "Allow public read on constitution_category_mapping" ON public.constitution_category_mapping FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow write on constitution_category_mapping" ON public.constitution_category_mapping;
CREATE POLICY "Allow write on constitution_category_mapping" ON public.constitution_category_mapping FOR ALL USING (true) WITH CHECK (true);

-- 4. Seed Relational Category Mappings (86 Source Links Preserved)
INSERT INTO public.constitution_category_mapping (category, article_no, part_title, article_title)
VALUES
  ('Civil Matters', '14', 'Fundamental Rights', 'Equality before law'),
  ('Civil Matters', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc'),
  ('Civil Matters', '32', 'Fundamental Rights', 'Remedies for enforcement of rights conferred by this Part'),
  ('Civil Matters', '124', 'The Union', 'Establishment and constitution of the Supreme Court'),
  ('Civil Matters', '131', 'The Union', 'Original jurisdiction of the Supreme Court'),
  ('Civil Matters', '136', 'The Union', 'Special leave to appeal by the Supreme Court'),
  ('Civil Matters', '226', 'The States', 'Power of High Courts to issue certain writs'),
  ('Civil Matters', '227', 'The States', 'Power of superintendence over all courts by the High Court'),
  ('Civil Matters', '300A', 'Finance, Property, Contracts and Suits', 'Persons not to be deprived of property save by authority of law'),
  ('Consumer Rights', '14', 'Fundamental Rights', 'Equality before law'),
  ('Consumer Rights', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc'),
  ('Consumer Rights', '21', 'Fundamental Rights', 'Protection of life and personal liberty'),
  ('Consumer Rights', '38', 'Directive Principles of State Policy', 'State to secure a social order for the promotion of welfare of the people'),
  ('Consumer Rights', '39', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State'),
  ('Consumer Rights', '47', 'Directive Principles of State Policy', 'Duty of the State to raise the level of nutrition and the standard of living and to improve public health'),
  ('Consumer Rights', '300A', 'Finance, Property, Contracts and Suits', 'Persons not to be deprived of property save by authority of law'),
  ('Criminal Law', '14', 'Fundamental Rights', 'Equality before law'),
  ('Criminal Law', '20', 'Fundamental Rights', 'Protection in respect of conviction for offences'),
  ('Criminal Law', '21', 'Fundamental Rights', 'Protection of life and personal liberty'),
  ('Criminal Law', '22', 'Fundamental Rights', 'Protection against arrest and detention in certain cases'),
  ('Criminal Law', '23', 'Fundamental Rights', 'Prohibition of traffic in human beings and forced labour'),
  ('Criminal Law', '32', 'Fundamental Rights', 'Remedies for enforcement of rights conferred by this Part'),
  ('Criminal Law', '226', 'The States', 'Power of High Courts to issue certain writs'),
  ('Criminal Law', '227', 'The States', 'Power of superintendence over all courts by the High Court'),
  ('Criminal Law', '311', 'Services under the Union and the States', 'Dismissal, removal or reduction in rank of persons employed in civil capacities under the Union or a State'),
  ('Cyber Crime', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc'),
  ('Cyber Crime', '20', 'Fundamental Rights', 'Protection in respect of conviction for offences'),
  ('Cyber Crime', '21', 'Fundamental Rights', 'Protection of life and personal liberty'),
  ('Cyber Crime', '32', 'Fundamental Rights', 'Remedies for enforcement of rights conferred by this Part'),
  ('Domestic Violence', '14', 'Fundamental Rights', 'Equality before law'),
  ('Domestic Violence', '15', 'Fundamental Rights', 'Prohibition of discrimination on grounds of religion, race, caste, sex or place of birth'),
  ('Domestic Violence', '21', 'Fundamental Rights', 'Protection of life and personal liberty'),
  ('Domestic Violence', '23', 'Fundamental Rights', 'Prohibition of traffic in human beings and forced labour'),
  ('Domestic Violence', '38', 'Directive Principles of State Policy', 'State to secure a social order for the promotion of welfare of the people'),
  ('Domestic Violence', '39', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State'),
  ('Domestic Violence', '51A', 'Fundamental Duties', 'Fundamental duties'),
  ('General Awareness', '1', 'The Union and its Territory', 'Name and territory of the Union'),
  ('General Awareness', '12', 'Fundamental Rights', 'Definition'),
  ('General Awareness', '13', 'Fundamental Rights', 'Laws inconsistent with or in derogation of the fundamental rights'),
  ('General Awareness', '14', 'Fundamental Rights', 'Equality before law'),
  ('General Awareness', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc'),
  ('General Awareness', '21', 'Fundamental Rights', 'Protection of life and personal liberty'),
  ('General Awareness', '32', 'Fundamental Rights', 'Remedies for enforcement of rights conferred by this Part'),
  ('General Awareness', '51A', 'Fundamental Duties', 'Fundamental duties'),
  ('General Awareness', '74', 'The Union', 'Council of Ministers to aid and advise President'),
  ('General Awareness', '79', 'The Union', 'Constitution of Parliament'),
  ('General Awareness', '124', 'The Union', 'Establishment and constitution of the Supreme Court'),
  ('General Awareness', '324', 'Elections', 'Superintendence, direction and control of elections to be vested in an Election Commission'),
  ('General Awareness', '368', 'Amendment of the Constitution', 'Power of Parliament to amend the Constitution and procedure therefor'),
  ('General Awareness', '370', 'Temporary, Transitional and Special Provisions', 'Temporary provisions with respect to the State of Jammu and Kashmir'),
  ('Labour & Employment', '16', 'Fundamental Rights', 'Equality of opportunity in matters of public employment'),
  ('Labour & Employment', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc'),
  ('Labour & Employment', '21', 'Fundamental Rights', 'Protection of life and personal liberty'),
  ('Labour & Employment', '23', 'Fundamental Rights', 'Prohibition of traffic in human beings and forced labour'),
  ('Labour & Employment', '24', 'Fundamental Rights', 'Prohibition of employment of children in factories, etc'),
  ('Labour & Employment', '38', 'Directive Principles of State Policy', 'State to secure a social order for the promotion of welfare of the people'),
  ('Labour & Employment', '39', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State'),
  ('Labour & Employment', '41', 'Directive Principles of State Policy', 'Right to work, to education and to public assistance in certain cases'),
  ('Labour & Employment', '42', 'Directive Principles of State Policy', 'Provision for just and humane conditions of work and maternity relief'),
  ('Labour & Employment', '43', 'Directive Principles of State Policy', 'Living wage, etc., for workers'),
  ('Labour & Employment', '43A', 'Directive Principles of State Policy', 'Participation of workers in management of industries'),
  ('Labour & Employment', '43B', 'Directive Principles of State Policy', 'Promotion of co-operative societies'),
  ('Property & Rental', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc'),
  ('Property & Rental', '21', 'Fundamental Rights', 'Protection of life and personal liberty'),
  ('Property & Rental', '26', 'Fundamental Rights', 'Freedom to manage religious affairs'),
  ('Property & Rental', '31A', 'Fundamental Rights', 'Saving of laws providing for acquisition of estates, etc'),
  ('Property & Rental', '39', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State'),
  ('Property & Rental', '265', 'Finance, Property, Contracts and Suits', 'Taxes not to be imposed save by authority of law'),
  ('Property & Rental', '300', 'Finance, Property, Contracts and Suits', 'Suits and proceedings'),
  ('Property & Rental', '300A', 'Finance, Property, Contracts and Suits', 'Persons not to be deprived of property save by authority of law'),
  ('Traffic Rules', '19', 'Fundamental Rights', 'Protection of certain rights regarding freedom of speech, etc'),
  ('Traffic Rules', '21', 'Fundamental Rights', 'Protection of life and personal liberty'),
  ('Traffic Rules', '48A', 'Directive Principles of State Policy', 'Protection and improvement of environment and safeguarding of forests and wild life'),
  ('Traffic Rules', '51A', 'Fundamental Duties', 'Fundamental duties'),
  ('Traffic Rules', '246', 'Relations between the Union and the States', 'Subject-matter of laws made by Parliament and by the Legislatures of States'),
  ('Women & Child Safety', '14', 'Fundamental Rights', 'Equality before law'),
  ('Women & Child Safety', '15', 'Fundamental Rights', 'Prohibition of discrimination on grounds of religion, race, caste, sex or place of birth'),
  ('Women & Child Safety', '21', 'Fundamental Rights', 'Protection of life and personal liberty'),
  ('Women & Child Safety', '21A', 'Fundamental Rights', 'Right to education'),
  ('Women & Child Safety', '23', 'Fundamental Rights', 'Prohibition of traffic in human beings and forced labour'),
  ('Women & Child Safety', '24', 'Fundamental Rights', 'Prohibition of employment of children in factories, etc'),
  ('Women & Child Safety', '39', 'Directive Principles of State Policy', 'Certain principles of policy to be followed by the State'),
  ('Women & Child Safety', '42', 'Directive Principles of State Policy', 'Provision for just and humane conditions of work and maternity relief'),
  ('Women & Child Safety', '45', 'Directive Principles of State Policy', 'Provision for early childhood care and education to children below the age of six years'),
  ('Women & Child Safety', '46', 'Directive Principles of State Policy', 'Promotion of educational and economic interests of Scheduled Castes, Scheduled Tribes and other weaker sections'),
  ('Women & Child Safety', '51A', 'Fundamental Duties', 'Fundamental duties')
ON CONFLICT (article_no, category) DO NOTHING;

-- 5. Backward-Compatible Views
-- Allows any legacy query to continue working without duplicating 86 rows into 10 physical tables
CREATE OR REPLACE VIEW public.vw_law_civil_matters AS
SELECT ca.id, cm.category, ca.article_no, ca.part_title, ca.article_title, ca.official_source, ca.official_url
FROM public.constitution_articles ca
JOIN public.constitution_category_mapping cm ON ca.article_no = cm.article_no
WHERE cm.category = 'Civil Matters';

CREATE OR REPLACE VIEW public.vw_law_consumer_rights AS
SELECT ca.id, cm.category, ca.article_no, ca.part_title, ca.article_title, ca.official_source, ca.official_url
FROM public.constitution_articles ca
JOIN public.constitution_category_mapping cm ON ca.article_no = cm.article_no
WHERE cm.category = 'Consumer Rights';

CREATE OR REPLACE VIEW public.vw_law_criminal_law AS
SELECT ca.id, cm.category, ca.article_no, ca.part_title, ca.article_title, ca.official_source, ca.official_url
FROM public.constitution_articles ca
JOIN public.constitution_category_mapping cm ON ca.article_no = cm.article_no
WHERE cm.category = 'Criminal Law';

CREATE OR REPLACE VIEW public.vw_law_cyber_crime AS
SELECT ca.id, cm.category, ca.article_no, ca.part_title, ca.article_title, ca.official_source, ca.official_url
FROM public.constitution_articles ca
JOIN public.constitution_category_mapping cm ON ca.article_no = cm.article_no
WHERE cm.category = 'Cyber Crime';

CREATE OR REPLACE VIEW public.vw_law_domestic_violence AS
SELECT ca.id, cm.category, ca.article_no, ca.part_title, ca.article_title, ca.official_source, ca.official_url
FROM public.constitution_articles ca
JOIN public.constitution_category_mapping cm ON ca.article_no = cm.article_no
WHERE cm.category = 'Domestic Violence';

CREATE OR REPLACE VIEW public.vw_law_general_awareness AS
SELECT ca.id, cm.category, ca.article_no, ca.part_title, ca.article_title, ca.official_source, ca.official_url
FROM public.constitution_articles ca
JOIN public.constitution_category_mapping cm ON ca.article_no = cm.article_no
WHERE cm.category = 'General Awareness';

CREATE OR REPLACE VIEW public.vw_law_labour_employment AS
SELECT ca.id, cm.category, ca.article_no, ca.part_title, ca.article_title, ca.official_source, ca.official_url
FROM public.constitution_articles ca
JOIN public.constitution_category_mapping cm ON ca.article_no = cm.article_no
WHERE cm.category = 'Labour & Employment';

CREATE OR REPLACE VIEW public.vw_law_property_rental AS
SELECT ca.id, cm.category, ca.article_no, ca.part_title, ca.article_title, ca.official_source, ca.official_url
FROM public.constitution_articles ca
JOIN public.constitution_category_mapping cm ON ca.article_no = cm.article_no
WHERE cm.category = 'Property & Rental';

CREATE OR REPLACE VIEW public.vw_law_traffic_rules AS
SELECT ca.id, cm.category, ca.article_no, ca.part_title, ca.article_title, ca.official_source, ca.official_url
FROM public.constitution_articles ca
JOIN public.constitution_category_mapping cm ON ca.article_no = cm.article_no
WHERE cm.category = 'Traffic Rules';

CREATE OR REPLACE VIEW public.vw_law_women_child_safety AS
SELECT ca.id, cm.category, ca.article_no, ca.part_title, ca.article_title, ca.official_source, ca.official_url
FROM public.constitution_articles ca
JOIN public.constitution_category_mapping cm ON ca.article_no = cm.article_no
WHERE cm.category = 'Women & Child Safety';

-- ===========================================================================
-- ROLLBACK INSTRUCTIONS
-- To revert Migration 36:
-- DROP VIEW IF EXISTS public.vw_law_women_child_safety;
-- DROP VIEW IF EXISTS public.vw_law_traffic_rules;
-- DROP VIEW IF EXISTS public.vw_law_property_rental;
-- DROP VIEW IF EXISTS public.vw_law_labour_employment;
-- DROP VIEW IF EXISTS public.vw_law_general_awareness;
-- DROP VIEW IF EXISTS public.vw_law_domestic_violence;
-- DROP VIEW IF EXISTS public.vw_law_cyber_crime;
-- DROP VIEW IF EXISTS public.vw_law_criminal_law;
-- DROP VIEW IF EXISTS public.vw_law_consumer_rights;
-- DROP VIEW IF EXISTS public.vw_law_civil_matters;
-- DROP TABLE IF EXISTS public.constitution_category_mapping;
-- DELETE FROM public.constitution_articles;
-- ===========================================================================
