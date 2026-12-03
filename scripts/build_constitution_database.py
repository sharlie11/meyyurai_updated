import json
import sqlite3
import re
from pathlib import Path

# Load parsed data
data_dir = Path("backend/data")
with open(data_dir / "constitution_articles.json", "r", encoding="utf-8") as f:
    articles = json.load(f)

with open(data_dir / "category_articles_mapping.json", "r", encoding="utf-8") as f:
    mappings = json.load(f)

# Category definitions and slugs
CATEGORIES = {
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
}

# Legal significance lookup for constitutional articles
SIGNIFICANCE = {
    "1": "Defines the territorial sovereignty of India as a Union of States, guaranteeing jurisdiction of law across all states and union territories.",
    "12": "Defines 'the State' against which fundamental rights can be claimed, including Government, Parliament, State Legislatures, and local authorities.",
    "13": "Declares that any law inconsistent with or in derogation of Fundamental Rights is void, establishing constitutional supremacy and judicial review.",
    "14": "Guarantees equality before the law and equal protection of the laws to all persons within the territory of India, prohibiting arbitrary state action.",
    "15": "Prohibits discrimination on grounds of religion, race, caste, sex or place of birth, and empowers the State to make special provisions for women and children.",
    "16": "Guarantees equality of opportunity for all citizens in matters of public employment and prohibits discrimination in state jobs.",
    "19": "Protects fundamental freedoms including freedom of speech and expression, peaceful assembly, association, movement, residence, and profession, subject to reasonable restrictions.",
    "20": "Provides essential safeguards against retroactive criminal laws (ex-post facto), double jeopardy, and self-incrimination (right to remain silent).",
    "21": "Bedrock of Indian democracy: No person shall be deprived of his life or personal liberty except according to procedure established by law. Encompasses right to privacy, dignity, health, pollution-free environment, and speedy trial.",
    "21A": "Direct constitutional guarantee mandating the State to provide free and compulsory education to all children aged 6 to 14 years.",
    "22": "Guarantees protection against arbitrary arrest and detention, mandatory right to know grounds of arrest, right to consult an advocate, and mandatory production before a magistrate within 24 hours.",
    "23": "Strictly prohibits traffic in human beings, begar (forced labour), and other similar forms of exploitation as punishable criminal offences.",
    "24": "Prohibits employment of children below the age of 14 years in any factory, mine, or other hazardous employment.",
    "26": "Provides freedom to manage religious affairs, establish institutions, and own and acquire movable and immovable property.",
    "31A": "Saves specific laws providing for state acquisition of estates and agrarian reforms from being challenged under fundamental rights.",
    "32": "Heart and soul of the Constitution (Dr. B.R. Ambedkar): Direct right to move the Supreme Court for enforcement of fundamental rights through writs of Habeas Corpus, Mandamus, Prohibition, Quo Warranto, and Certiorari.",
    "38": "Directs the State to secure a social order promoting welfare of the people and minimizing inequalities in income, status, and opportunity.",
    "39": "Directs state policy to secure adequate means of livelihood, equitable distribution of material resources, prevention of wealth concentration, equal pay for equal work, and health of workers.",
    "41": "Directs the State to make effective provision for securing right to work, education, and public assistance in cases of unemployment, old age, sickness, and disablement.",
    "42": "Mandates the State to make provisions for securing just and humane conditions of work and for maternity relief for women.",
    "43": "Directs the State to secure living wages, decent standard of life, and social and cultural opportunities for all agricultural and industrial workers.",
    "43A": "Directs the State to take steps to secure the participation of workers in the management of undertakings and establishments.",
    "43B": "Promotes voluntary formation, autonomous functioning, and professional management of co-operative societies.",
    "45": "Directs the State to provide early childhood care and education for all children until they complete the age of six years.",
    "46": "Directs the State to promote with special care the educational and economic interests of Scheduled Castes, Scheduled Tribes, and weaker sections, and protect them from social injustice.",
    "47": "Primary duty of the State to raise the level of nutrition and standard of living of its people, improve public health, and prohibit intoxicating drinks and injurious drugs.",
    "48A": "Mandates the State to protect and improve the environment, and to safeguard forests and wildlife of the country.",
    "51A": "Enshrines Fundamental Duties of every citizen, including upholding sovereignty, renouncing practices derogatory to women, protecting the natural environment, and striving for excellence.",
    "74": "Constitutional mandate establishing Council of Ministers headed by the Prime Minister to aid and advise the President of India.",
    "79": "Establishes the Parliament of India, consisting of the President and two Houses (Council of States / Rajya Sabha and House of the People / Lok Sabha).",
    "124": "Establishes the Supreme Court of India, defining its appointment of judges, tenure, independence, and highest judicial authority.",
    "131": "Confers original and exclusive jurisdiction on the Supreme Court in federal disputes between Government of India and States, or between States.",
    "136": "Empowers the Supreme Court to grant Special Leave to Appeal (SLP) against any judgment, decree, sentence or order from any court or tribunal in India.",
    "226": "Empowers High Courts to issue prerogative writs (Habeas Corpus, Mandamus, Certiorari, etc.) for enforcement of fundamental rights and for any other legal purpose.",
    "227": "Grants High Courts the power of superintendence over all subordinate courts and tribunals within their territorial jurisdiction.",
    "246": "Delineates legislative competence between Parliament (Union List) and State Legislatures (State & Concurrent Lists), governing motor vehicles, traffic, and police.",
    "265": "Fundamental financial protection: No tax shall be levied or collected except by authority of law enacted by competent legislature.",
    "300": "Provides constitutional authority for suits and legal proceedings by or against the Government of India and the Government of a State.",
    "300A": "No person shall be deprived of his property save by authority of law, establishing property as an inalienable constitutional human right.",
    "311": "Constitutional protection for civil servants against arbitrary dismissal, removal, or reduction in rank without inquiry and reasonable opportunity to be heard.",
    "324": "Vests the superintendence, direction, and control of all elections to Parliament and State Legislatures in an independent Election Commission of India.",
    "368": "Defines the constituent power and procedure of Parliament to amend the Constitution, subject to the inviolable Basic Structure doctrine.",
    "370": "Historic temporary provisions governing the special status and constitutional relationship of the State of Jammu and Kashmir."
}

def escape_sql(text):
    if text is None:
        return "NULL"
    return "'" + str(text).replace("'", "''") + "'"

def generate_sql_migration():
    sql_lines = []
    sql_lines.append("-- ===========================================================================")
    sql_lines.append("-- 35_constitution_and_category_laws.sql")
    sql_lines.append("-- Migration: Complete Constitution of India (395 Articles) and Category Law Tables")
    sql_lines.append("-- Creates master constitution table + 10 distinct category tables for Meyyurai Law Library")
    sql_lines.append("-- ===========================================================================")
    sql_lines.append("")
    sql_lines.append("CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";")
    sql_lines.append("")
    
    # 1. Master Constitution Table
    sql_lines.append("-- 1. Master Constitution of India Articles Table")
    sql_lines.append("CREATE TABLE IF NOT EXISTS public.constitution_articles (")
    sql_lines.append("  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),")
    sql_lines.append("  article_no text NOT NULL,")
    sql_lines.append("  part text NOT NULL,")
    sql_lines.append("  part_title text NOT NULL,")
    sql_lines.append("  article_title text NOT NULL,")
    sql_lines.append("  categories text,")
    sql_lines.append("  number_of_categories integer DEFAULT 0,")
    sql_lines.append("  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',")
    sql_lines.append("  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',")
    sql_lines.append("  created_at timestamptz DEFAULT now()")
    sql_lines.append(");")
    sql_lines.append("ALTER TABLE public.constitution_articles ENABLE ROW LEVEL SECURITY;")
    sql_lines.append("DROP POLICY IF EXISTS \"Allow public read on constitution_articles\" ON public.constitution_articles;")
    sql_lines.append("CREATE POLICY \"Allow public read on constitution_articles\" ON public.constitution_articles FOR SELECT USING (true);")
    sql_lines.append("DROP POLICY IF EXISTS \"Allow write on constitution_articles\" ON public.constitution_articles;")
    sql_lines.append("CREATE POLICY \"Allow write on constitution_articles\" ON public.constitution_articles FOR ALL USING (true) WITH CHECK (true);")
    sql_lines.append("")

    # 2. Individual Category Tables
    sql_lines.append("-- 2. Individual Category Tables for Law Library")
    for cat_name, cat_info in CATEGORIES.items():
        tbl = cat_info["table"]
        sql_lines.append(f"CREATE TABLE IF NOT EXISTS public.{tbl} (")
        sql_lines.append("  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),")
        sql_lines.append("  category text NOT NULL,")
        sql_lines.append("  article_no text NOT NULL,")
        sql_lines.append("  part_title text NOT NULL,")
        sql_lines.append("  article_title text NOT NULL,")
        sql_lines.append("  legal_significance text,")
        sql_lines.append("  official_source text DEFAULT 'Constitution of India (Ministry of Law and Justice)',")
        sql_lines.append("  official_url text DEFAULT 'https://www.india.gov.in/my-government/constitution-india',")
        sql_lines.append("  created_at timestamptz DEFAULT now()")
        sql_lines.append(");")
        sql_lines.append(f"ALTER TABLE public.{tbl} ENABLE ROW LEVEL SECURITY;")
        sql_lines.append(f"DROP POLICY IF EXISTS \"Allow public read on {tbl}\" ON public.{tbl};")
        sql_lines.append(f"CREATE POLICY \"Allow public read on {tbl}\" ON public.{tbl} FOR SELECT USING (true);")
        sql_lines.append(f"DROP POLICY IF EXISTS \"Allow write on {tbl}\" ON public.{tbl};")
        sql_lines.append(f"CREATE POLICY \"Allow write on {tbl}\" ON public.{tbl} FOR ALL USING (true) WITH CHECK (true);")
        sql_lines.append("")

    # 3. Seed Master Articles (Batch Insert)
    sql_lines.append("-- 3. Seed Master Constitution Articles")
    sql_lines.append("TRUNCATE TABLE public.constitution_articles;")
    sql_lines.append("INSERT INTO public.constitution_articles (article_no, part, part_title, article_title, categories, number_of_categories)")
    sql_lines.append("VALUES")
    
    val_rows = []
    for a in articles:
        num_cat = int(a.get("Number of Categories", 0) or 0)
        row_str = f"  ({escape_sql(a['Article No'])}, {escape_sql(a['Part'])}, {escape_sql(a['Part Title'])}, {escape_sql(a['Article Title'])}, {escape_sql(a['Categories'])}, {num_cat})"
        val_rows.append(row_str)
    sql_lines.append(",\n".join(val_rows) + ";")
    sql_lines.append("")

    # 4. Seed Category Tables
    sql_lines.append("-- 4. Seed Category Tables with Mapped Articles")
    category_grouped = {}
    for m in mappings:
        cat = m["Category"]
        category_grouped.setdefault(cat, []).append(m)

    for cat_name, items in category_grouped.items():
        if cat_name not in CATEGORIES:
            continue
        tbl = CATEGORIES[cat_name]["table"]
        sql_lines.append(f"TRUNCATE TABLE public.{tbl};")
        sql_lines.append(f"INSERT INTO public.{tbl} (category, article_no, part_title, article_title, legal_significance)")
        sql_lines.append("VALUES")
        cat_val_rows = []
        for it in items:
            art_no = it["Article No"]
            sig = SIGNIFICANCE.get(art_no, f"Constitutional mandate concerning {it['Article Title']} in {it['Part Title']}.")
            cat_val_rows.append(f"  ({escape_sql(cat_name)}, {escape_sql(art_no)}, {escape_sql(it['Part Title'])}, {escape_sql(it['Article Title'])}, {escape_sql(sig)})")
        sql_lines.append(",\n".join(cat_val_rows) + ";")
        sql_lines.append("")

    # 5. Create Unified Master View
    sql_lines.append("-- 5. Unified View for all Category Laws")
    union_queries = []
    for cat_name, cat_info in CATEGORIES.items():
        tbl = cat_info["table"]
        union_queries.append(f"SELECT id, category, article_no, part_title, article_title, legal_significance, official_source, official_url, created_at FROM public.{tbl}")
    sql_lines.append("CREATE OR REPLACE VIEW public.vw_all_category_laws AS\n" + "\nUNION ALL\n".join(union_queries) + ";")
    sql_lines.append("")

    migration_file = Path("database/supabase/migration/35_constitution_and_category_laws.sql")
    migration_file.parent.mkdir(parents=True, exist_ok=True)
    with open(migration_file, "w", encoding="utf-8") as f:
        f.write("\n".join(sql_lines))
    print(f"Generated SQL migration: {migration_file} ({len(sql_lines)} lines)")

def seed_sqlite():
    db_path = Path("backend/meyyurai.db")
    conn = sqlite3.connect(str(db_path))
    cursor = conn.cursor()

    # Create master constitution_articles
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS constitution_articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        article_no TEXT NOT NULL,
        part TEXT NOT NULL,
        part_title TEXT NOT NULL,
        article_title TEXT NOT NULL,
        categories TEXT,
        number_of_categories INTEGER DEFAULT 0,
        official_source TEXT DEFAULT 'Constitution of India (Ministry of Law and Justice)',
        official_url TEXT DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cursor.execute("DELETE FROM constitution_articles;")

    for a in articles:
        num_cat = int(a.get("Number of Categories", 0) or 0)
        cursor.execute("""
        INSERT INTO constitution_articles (article_no, part, part_title, article_title, categories, number_of_categories)
        VALUES (?, ?, ?, ?, ?, ?)
        """, (a["Article No"], a["Part"], a["Part Title"], a["Article Title"], a["Categories"], num_cat))

    # Create category tables
    category_grouped = {}
    for m in mappings:
        cat = m["Category"]
        category_grouped.setdefault(cat, []).append(m)

    for cat_name, cat_info in CATEGORIES.items():
        tbl = cat_info["table"]
        cursor.execute(f"""
        CREATE TABLE IF NOT EXISTS {tbl} (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category TEXT NOT NULL,
            article_no TEXT NOT NULL,
            part_title TEXT NOT NULL,
            article_title TEXT NOT NULL,
            legal_significance TEXT,
            official_source TEXT DEFAULT 'Constitution of India (Ministry of Law and Justice)',
            official_url TEXT DEFAULT 'https://www.india.gov.in/my-government/constitution-india',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        cursor.execute(f"DELETE FROM {tbl};")

        items = category_grouped.get(cat_name, [])
        for it in items:
            art_no = it["Article No"]
            sig = SIGNIFICANCE.get(art_no, f"Constitutional mandate concerning {it['Article Title']} in {it['Part Title']}.")
            cursor.execute(f"""
            INSERT INTO {tbl} (category, article_no, part_title, article_title, legal_significance)
            VALUES (?, ?, ?, ?, ?)
            """, (cat_name, art_no, it["Part Title"], it["Article Title"], sig))

    conn.commit()
    conn.close()
    print(f"Seeded SQLite database {db_path} with master constitution articles and all 10 category tables!")

def generate_typescript_data():
    category_grouped = {}
    for m in mappings:
        cat = m["Category"]
        category_grouped.setdefault(cat, []).append(m)

    ts_content = []
    ts_content.append("// src/lib/data/constitution-data.ts")
    ts_content.append("/**")
    ts_content.append(" * Source Laws of Meyyurai: Constitution of India")
    ts_content.append(" * Master Constitutional Database and Category-Mapped Articles")
    ts_content.append(" */")
    ts_content.append("")
    ts_content.append("export interface ConstitutionArticle {")
    ts_content.append("  articleNo: string;")
    ts_content.append("  part: string;")
    ts_content.append("  partTitle: string;")
    ts_content.append("  articleTitle: string;")
    ts_content.append("  categories: string;")
    ts_content.append("  numberOfCategories: number;")
    ts_content.append("}")
    ts_content.append("")
    ts_content.append("export interface CategoryConstitutionLaw {")
    ts_content.append("  category: string;")
    ts_content.append("  categorySlug: string;")
    ts_content.append("  articleNo: string;")
    ts_content.append("  partTitle: string;")
    ts_content.append("  articleTitle: string;")
    ts_content.append("  legalSignificance: string;")
    ts_content.append("  officialSource: string;")
    ts_content.append("  officialUrl: string;")
    ts_content.append("}")
    ts_content.append("")
    
    # Category metadata
    ts_content.append("export const CONSTITUTION_CATEGORY_META = " + json.dumps(CATEGORIES, indent=2) + " as const;")
    ts_content.append("")

    # Map category to articles
    cat_laws_export = {}
    for cat_name, cat_info in CATEGORIES.items():
        slug = cat_info["slug"]
        items = category_grouped.get(cat_name, [])
        cat_laws_export[slug] = []
        for it in items:
            art_no = it["Article No"]
            sig = SIGNIFICANCE.get(art_no, f"Constitutional mandate concerning {it['Article Title']} in {it['Part Title']}.")
            cat_laws_export[slug].append({
                "category": cat_name,
                "categorySlug": slug,
                "uiSlug": cat_info["ui_slug"],
                "articleNo": art_no,
                "partTitle": it["Part Title"],
                "articleTitle": it["Article Title"],
                "legalSignificance": sig,
                "officialSource": "Constitution of India (Ministry of Law and Justice)",
                "officialUrl": f"https://www.india.gov.in/my-government/constitution-india#art{art_no}"
            })

    ts_content.append("export const CATEGORY_CONSTITUTION_LAWS: Record<string, CategoryConstitutionLaw[]> = " + json.dumps(cat_laws_export, indent=2) + ";")
    ts_content.append("")

    ts_file = Path("frontend/src/lib/data/constitution-data.ts")
    ts_file.parent.mkdir(parents=True, exist_ok=True)
    with open(ts_file, "w", encoding="utf-8") as f:
        f.write("\n".join(ts_content))
    print(f"Generated TypeScript data module: {ts_file}")

if __name__ == "__main__":
    generate_sql_migration()
    seed_sqlite()
    generate_typescript_data()
