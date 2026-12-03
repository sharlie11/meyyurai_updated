import zipfile
import xml.etree.ElementTree as ET
import re
import json

path = r'C:\Users\sharlie\Downloads\Articles_by_Category.xlsx'

def get_sheet_data(zip_ref, sheet_path, shared_strings):
    xml_data = zip_ref.read(sheet_path)
    root = ET.fromstring(xml_data)
    ns = {'ns': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    rows = []
    for row in root.findall('.//ns:row', ns):
        row_vals = []
        for cell in row.findall('ns:c', ns):
            cell_type = cell.attrib.get('t')
            v = cell.find('ns:v', ns)
            val = ""
            if v is not None and v.text is not None:
                if cell_type == 's':
                    idx = int(v.text)
                    val = shared_strings[idx] if idx < len(shared_strings) else ""
                else:
                    val = v.text
            else:
                is_node = cell.find('ns:is', ns)
                if is_node is not None:
                    t_node = is_node.find('ns:t', ns)
                    if t_node is not None and t_node.text:
                        val = t_node.text
            row_vals.append(val)
        rows.append(row_vals)
    return rows

with zipfile.ZipFile(path, 'r') as z:
    shared_strings = []
    if 'xl/sharedStrings.xml' in z.namelist():
        ss_root = ET.fromstring(z.read('xl/sharedStrings.xml'))
        ns = {'ns': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
        for si in ss_root.findall('.//ns:si', ns):
            t_elems = si.findall('.//ns:t', ns)
            text = "".join([t.text for t in t_elems if t.text])
            shared_strings.append(text)
    
    # Parse sheets
    sheet1_rows = get_sheet_data(z, 'xl/worksheets/sheet1.xml', shared_strings)
    sheet2_rows = get_sheet_data(z, 'xl/worksheets/sheet2.xml', shared_strings)
    sheet3_rows = get_sheet_data(z, 'xl/worksheets/sheet3.xml', shared_strings)

print(f"Sheet 1 ('Articles by Category') Total Rows (including header): {len(sheet1_rows)}")
print(f"Header Sheet 1: {sheet1_rows[0]}")
print(f"Sheet 2 ('Category Links') Total Rows (including header): {len(sheet2_rows)}")
print(f"Header Sheet 2: {sheet2_rows[0]}")
print(f"Sheet 3 ('Category Summary') Total Rows (including header): {len(sheet3_rows)}")
print(f"Header Sheet 3: {sheet3_rows[0]}")

# Analysis on Sheet 1
data_rows = sheet1_rows[1:]
articles_raw = [r[0] for r in data_rows if len(r) > 0 and r[0].strip()]
print(f"\nTotal article entries in Sheet 1: {len(articles_raw)}")

# Check duplicates
from collections import Counter
counts = Counter(articles_raw)
duplicates = {k: v for k, v in counts.items() if v > 1}
print(f"Duplicate article numbers: {duplicates}")

# Parts analysis
parts = Counter([r[1] for r in data_rows if len(r) > 1])
print(f"\nUnique Parts count: {len(parts)}")
for p, c in sorted(parts.items(), key=lambda x: x[0]):
    print(f"  {p}: {c} articles")

# Letter-suffixed articles
suffixed = [a for a in articles_raw if re.search(r'[A-Za-z]', a)]
print(f"\nLetter-suffixed articles ({len(suffixed)}): {suffixed}")

# Numeric range & missing numbers
numeric_articles = []
for a in articles_raw:
    m = re.match(r'^(\d+)', a)
    if m:
        numeric_articles.append(int(m.group(1)))
numeric_unique = sorted(list(set(numeric_articles)))
print(f"\nNumeric range: min={min(numeric_unique)}, max={max(numeric_unique)}")
all_expected_1_to_395 = set(range(1, 396))
missing = sorted(list(all_expected_1_to_395 - set(numeric_unique)))
print(f"Missing base numbers between 1 and 395 ({len(missing)}): {missing}")

# Check omitted or repealed in titles
omitted = [r for r in data_rows if re.search(r'repeal|omit|\.\s*$', r[3], re.IGNORECASE) or r[3].strip().endswith('.')]
print(f"\nArticles potentially repealed/omitted or ending with period ({len(omitted)}):")
for r in omitted[:15]:
    print(f"  Art {r[0]}: {r[3]}")

# Category coverage in Sheet 1
cat_counts = Counter([r[4] for r in data_rows if len(r) > 4])
print(f"\nCategory distribution summary:")
for cat, cnt in cat_counts.most_common(10):
    print(f"  {cat}: {cnt}")

# Inspect migration 35
with open(r'C:\Users\sharlie\Documents\meyyurai\database\supabase\migration\35_constitution_and_category_laws.sql', 'r', encoding='utf-8') as f:
    sql_text = f.read()

import re
# Find all insert statements
inserts = re.findall(r"INSERT INTO public\.constitution_articles[^(]+\(([^)]+)\)\s*VALUES\s*\(([^;]+)\);", sql_text)
print(f"\nMigration 35 'constitution_articles' insert count: {len(inserts)}")

# Find all tables created in 35
tables = re.findall(r"CREATE TABLE IF NOT EXISTS public\.([a-zA-Z0-9_]+)", sql_text)
print(f"Tables defined in migration 35: {tables}")

# Compare article numbers in migration 35 vs Excel
m35_articles = re.findall(r"VALUES\s*\('[^']*',\s*'([^']+)'", sql_text)
if not m35_articles:
    # try parsing values list
    # e.g. VALUES ('1', 'Part I', ...)
    m35_articles = re.findall(r"\('([^']+)',\s*'Part", sql_text)
print(f"Migration 35 parsed articles count: {len(m35_articles)}")
print(f"Sample articles in migration 35: {m35_articles[:10]}")

excel_set = set(articles_raw)
m35_set = set(m35_articles)
print(f"In Excel but not in Migration 35 ({len(excel_set - m35_set)}): {sorted(list(excel_set - m35_set))[:20]}")
print(f"In Migration 35 but not in Excel ({len(m35_set - excel_set)}): {sorted(list(m35_set - excel_set))}")

# Check legal-statutes.ts for Constitution
with open(r'C:\Users\sharlie\Documents\meyyurai\frontend\src\lib\data\legal-statutes.ts', 'r', encoding='utf-8') as f:
    ts_text = f.read()
ts_constitution = re.findall(r"actName:\s*['\"]Constitution of India[^'\"]*['\"],\s*section:\s*['\"]([^'\"]+)['\"]", ts_text)
print(f"\nConstitution sections in legal-statutes.ts ({len(ts_constitution)}): {ts_constitution}")

# Detailed comparison between Excel and Migration 35 SQL
with open(r'C:\Users\sharlie\Documents\meyyurai\database\supabase\migration\35_constitution_and_category_laws.sql', 'r', encoding='utf-8') as f:
    sql_content = f.read()

# Extract lines from VALUES under INSERT INTO public.constitution_articles
lines = sql_content.split('\n')
sql_rows = []
capture = False
for line in lines:
    if 'INSERT INTO public.constitution_articles' in line:
        capture = True
        continue
    if capture:
        if line.strip().startswith('--') or 'CREATE TABLE' in line or 'TRUNCATE' in line or line.strip().endswith(';'):
            if line.strip().endswith(');'):
                # capture last row
                sql_rows.append(line.strip()[:-1])
            break
        stripped = line.strip()
        if stripped.startswith('('):
            sql_rows.append(stripped)

print(f"\nSQL rows parsed from multi-row insert: {len(sql_rows)}")

# Check category tables in Migration 35
category_table_names = [
    'law_civil_matters', 'law_consumer_rights', 'law_criminal_law',
    'law_cyber_crime', 'law_domestic_violence', 'law_general_awareness',
    'law_labour_employment', 'law_property_rental', 'law_traffic_rules',
    'law_women_child_safety'
]

print("\nCategory tables defined in Migration 35:")
cat_table_counts = {}
for ct in category_table_names:
    pattern = rf"INSERT INTO public\.{ct}[^;]+;"
    match = re.search(pattern, sql_content, re.DOTALL)
    if match:
        inserts_in_cat = re.findall(r"\(\s*'[^']+',\s*'([^']+)'", match.group(0))
        cat_table_counts[ct] = len(inserts_in_cat)
        print(f"  {ct}: {len(inserts_in_cat)} mapped articles")
    else:
        print(f"  {ct}: No insert block found")

print(f"Total category mapped rows in SQL: {sum(cat_table_counts.values())}")
