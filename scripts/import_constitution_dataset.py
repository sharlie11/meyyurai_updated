"""
Phase 2 Import Script: Complete Constitution Dataset Importer
Authoritative Source: C:\\Users\\sharlie\\Downloads\\Articles_by_Category.xlsx
Targets:
  1. Supabase PostgreSQL (via REST API endpoint)
  2. SQLite (backend/meyyurai.db for offline resilience)
"""

import zipfile
import xml.etree.ElementTree as ET
import urllib.request
import urllib.error
import json
import sqlite3
import os
import re

EXCEL_PATH = r'C:\Users\sharlie\Downloads\Articles_by_Category.xlsx'
SQLITE_PATH = r'C:\Users\sharlie\Documents\meyyurai\backend\meyyurai.db'
SUPABASE_URL = 'https://fynfbbuxafzdqmitetfq.supabase.co/rest/v1/'
SUPABASE_KEY = 'sb_publishable_k0zGHSGxlVZw6v09hOZUeA_wKSfySTS'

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

print("1. Extracting data from Excel workbook...")
with zipfile.ZipFile(EXCEL_PATH, 'r') as z:
    shared_strings = []
    if 'xl/sharedStrings.xml' in z.namelist():
        ss_root = ET.fromstring(z.read('xl/sharedStrings.xml'))
        ns = {'ns': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
        for si in ss_root.findall('.//ns:si', ns):
            t_elems = si.findall('.//ns:t', ns)
            text = "".join([t.text for t in t_elems if t.text])
            shared_strings.append(text)
    
    sheet1_rows = get_sheet_data(z, 'xl/worksheets/sheet1.xml', shared_strings)
    sheet2_rows = get_sheet_data(z, 'xl/worksheets/sheet2.xml', shared_strings)

articles_data = []
for r in sheet1_rows[1:]:
    if len(r) >= 4 and r[0].strip():
        article_no = r[0].strip()
        part = r[1].strip() if len(r) > 1 else ""
        part_title = r[2].strip() if len(r) > 2 else ""
        article_title = r[3].strip() if len(r) > 3 else ""
        categories = r[4].strip() if len(r) > 4 else "Not yet mapped"
        try:
            num_cats = int(r[5].strip()) if len(r) > 5 and r[5].strip() else 0
        except ValueError:
            num_cats = 0
        
        # Check historical / omitted status
        is_omitted = bool(re.search(r'repeal|omit|\.\s*$', article_title, re.IGNORECASE) or article_title.endswith('.'))
        status = "Repealed/Omitted" if is_omitted else "In Force"
        
        articles_data.append({
            'article_no': article_no,
            'part': part,
            'part_title': part_title,
            'article_title': article_title,
            'categories': categories,
            'number_of_categories': num_cats,
            'status': status,
            'official_source': 'Constitution of India (Ministry of Law and Justice)',
            'official_url': 'https://www.india.gov.in/my-government/constitution-india'
        })

print(f"   Parsed {len(articles_data)} article records from Sheet 1.")

category_links = []
for r in sheet2_rows[1:]:
    if len(r) >= 2 and r[0].strip() and r[1].strip():
        category_links.append({
            'category': r[0].strip(),
            'article_no': r[1].strip(),
            'part_title': r[2].strip() if len(r) > 2 else "",
            'article_title': r[3].strip() if len(r) > 3 else ""
        })

print(f"   Parsed {len(category_links)} category-link records from Sheet 2.")

# --- 2. IMPORT INTO SQLITE ---
print("\n2. Importing into SQLite (backend/meyyurai.db)...")
sqlite_conn = sqlite3.connect(SQLITE_PATH)
sqlite_cur = sqlite_conn.cursor()

# Create master table with UNIQUE constraint on article_no
sqlite_cur.execute("""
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
)
""")

sqlite_cur.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_ca_article_no ON constitution_articles(article_no)")

# Create relational category mapping table
sqlite_cur.execute("""
CREATE TABLE IF NOT EXISTS constitution_category_mapping (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    article_no TEXT NOT NULL,
    category TEXT NOT NULL,
    part_title TEXT,
    article_title TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(article_no, category),
    FOREIGN KEY(article_no) REFERENCES constitution_articles(article_no)
)
""")

# Idempotent insert into constitution_articles
inserted_articles_sqlite = 0
updated_articles_sqlite = 0
for a in articles_data:
    sqlite_cur.execute("""
        INSERT INTO constitution_articles 
        (article_no, part, part_title, article_title, categories, number_of_categories, official_source, official_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(article_no) DO UPDATE SET
            part=excluded.part,
            part_title=excluded.part_title,
            article_title=excluded.article_title,
            categories=excluded.categories,
            number_of_categories=excluded.number_of_categories
    """, (
        a['article_no'], a['part'], a['part_title'], a['article_title'],
        a['categories'], a['number_of_categories'],
        a['official_source'], a['official_url']
    ))
    if sqlite_cur.rowcount > 0:
        inserted_articles_sqlite += 1

# Idempotent insert into constitution_category_mapping
inserted_links_sqlite = 0
for link in category_links:
    sqlite_cur.execute("""
        INSERT INTO constitution_category_mapping
        (article_no, category, part_title, article_title)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(article_no, category) DO NOTHING
    """, (link['article_no'], link['category'], link['part_title'], link['article_title']))
    if sqlite_cur.rowcount > 0:
        inserted_links_sqlite += 1

sqlite_conn.commit()

sqlite_cur.execute("SELECT COUNT(*) FROM constitution_articles")
sqlite_art_count = sqlite_cur.fetchone()[0]
sqlite_cur.execute("SELECT COUNT(*) FROM constitution_category_mapping")
sqlite_link_count = sqlite_cur.fetchone()[0]
sqlite_conn.close()

print(f"   SQLite Import Complete: {sqlite_art_count} master articles, {sqlite_link_count} category links.")

# --- 3. IMPORT INTO SUPABASE VIA REST API ---
print("\n3. Importing into Supabase (PostgreSQL)...")

# First, check existing count in Supabase
req_check = urllib.request.Request(
    f"{SUPABASE_URL}constitution_articles?select=article_no",
    headers={
        'apikey': SUPABASE_KEY,
        'Authorization': f'Bearer {SUPABASE_KEY}',
        'Range': '0-0',
        'Prefer': 'count=exact'
    }
)
try:
    with urllib.request.urlopen(req_check) as resp:
        cr = resp.headers.get('Content-Range', '*/0')
        print(f"   Existing Supabase rows before import: {cr}")
except Exception as e:
    print(f"   Could not check existing rows: {e}")

# Fetch any existing article_no to avoid duplicates
existing_articles_res = []
try:
    req_all = urllib.request.Request(
        f"{SUPABASE_URL}constitution_articles?select=article_no",
        headers={
            'apikey': SUPABASE_KEY,
            'Authorization': f'Bearer {SUPABASE_KEY}'
        }
    )
    with urllib.request.urlopen(req_all) as resp:
        existing_articles_res = [row['article_no'] for row in json.loads(resp.read().decode('utf-8'))]
except Exception as e:
    print(f"   Note on existing fetch: {e}")

existing_set = set(existing_articles_res)
print(f"   Existing article numbers already in Supabase: {len(existing_set)}")

to_insert = [a for a in articles_data if a['article_no'] not in existing_set]
print(f"   New records to insert into Supabase: {len(to_insert)}")

# Insert in batches of 50 to avoid request size limits
batch_size = 50
inserted_supabase_count = 0

for i in range(0, len(to_insert), batch_size):
    batch = to_insert[i:i + batch_size]
    # Prepare batch for Supabase schema
    payload = [{
        'article_no': item['article_no'],
        'part': item['part'],
        'part_title': item['part_title'],
        'article_title': item['article_title'],
        'categories': item['categories'],
        'number_of_categories': item['number_of_categories'],
        'official_source': item['official_source'],
        'official_url': item['official_url']
    } for item in batch]
    
    body = json.dumps(payload).encode('utf-8')
    req_batch = urllib.request.Request(
        f"{SUPABASE_URL}constitution_articles",
        data=body,
        headers={
            'apikey': SUPABASE_KEY,
            'Authorization': f'Bearer {SUPABASE_KEY}',
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
        },
        method='POST'
    )
    try:
        with urllib.request.urlopen(req_batch) as resp:
            if resp.status in (200, 201):
                inserted_supabase_count += len(batch)
                print(f"   Batch {i // batch_size + 1}: inserted {len(batch)} articles (Total so far: {inserted_supabase_count})")
    except urllib.error.HTTPError as err:
        print(f"   Error inserting batch {i // batch_size + 1}: {err.code} {err.reason}")
        print(f"   Detail: {err.read().decode('utf-8')}")

# Verify final Supabase count
req_final = urllib.request.Request(
    f"{SUPABASE_URL}constitution_articles?select=article_no",
    headers={
        'apikey': SUPABASE_KEY,
        'Authorization': f'Bearer {SUPABASE_KEY}',
        'Range': '0-0',
        'Prefer': 'count=exact'
    }
)
final_supabase_count = 0
try:
    with urllib.request.urlopen(req_final) as resp:
        cr = resp.headers.get('Content-Range', '*/0')
        print(f"\n4. Final Supabase Total Rows: {cr}")
        if '/' in cr:
            final_supabase_count = int(cr.split('/')[1])
except Exception as e:
    print(f"   Error fetching final count: {e}")

print("\n=== SUMMARY RESULTS ===")
print(f"Source Excel Articles: {len(articles_data)}")
print(f"SQLite Articles: {sqlite_art_count}")
print(f"SQLite Category Links: {sqlite_link_count}")
print(f"Supabase Articles: {final_supabase_count}")
