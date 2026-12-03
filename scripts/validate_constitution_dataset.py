"""
Validation Script: Validates imported Constitution dataset across Source Excel, SQLite, and Supabase.
"""

import sqlite3
import urllib.request
import json
import zipfile
import xml.etree.ElementTree as ET
import re

EXCEL_PATH = r'C:\Users\sharlie\Downloads\Articles_by_Category.xlsx'
SQLITE_PATH = r'C:\Users\sharlie\Documents\meyyurai\backend\meyyurai.db'
SUPABASE_URL = 'https://fynfbbuxafzdqmitetfq.supabase.co/rest/v1/'
SUPABASE_KEY = 'sb_publishable_k0zGHSGxlVZw6v09hOZUeA_wKSfySTS'

from import_constitution_dataset import get_sheet_data

print("=== 1. SOURCE EXCEL VALIDATION ===")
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

excel_articles = [r[0].strip() for r in sheet1_rows[1:] if len(r) > 0 and r[0].strip()]
excel_links = [(r[0].strip(), r[1].strip()) for r in sheet2_rows[1:] if len(r) > 1 and r[0].strip() and r[1].strip()]

print(f"Excel Total Articles: {len(excel_articles)}")
print(f"Excel Unique Articles: {len(set(excel_articles))}")
print(f"Excel Category Links: {len(excel_links)}")

print("\n=== 2. SQLITE DATABASE VALIDATION ===")
conn = sqlite3.connect(SQLITE_PATH)
cur = conn.cursor()

cur.execute("SELECT COUNT(*), COUNT(DISTINCT article_no) FROM constitution_articles")
sqlite_total, sqlite_unique = cur.fetchone()
print(f"SQLite Total Articles: {sqlite_total}")
print(f"SQLite Unique Articles: {sqlite_unique}")
print(f"SQLite Duplicates: {sqlite_total - sqlite_unique}")

cur.execute("SELECT COUNT(*) FROM constitution_category_mapping")
sqlite_links = cur.fetchone()[0]
print(f"SQLite Category Links: {sqlite_links}")

# Verify letter-suffixed articles
cur.execute("SELECT article_no FROM constitution_articles WHERE article_no GLOB '*[A-Za-z]*'")
suffixed_sqlite = [r[0] for r in cur.fetchall()]
print(f"SQLite Letter-Suffixed Articles: {len(suffixed_sqlite)}")

# Check repealed articles
cur.execute("SELECT article_no, article_title FROM constitution_articles WHERE article_title GLOB '*repeal*' OR article_title GLOB '*omit*' OR article_title GLOB '*.'")
omitted_sqlite = cur.fetchall()
print(f"SQLite Historical/Omitted Provisions found: {len(omitted_sqlite)}")

conn.close()

print("\n=== 3. SUPABASE DATABASE VALIDATION ===")
# Fetch all articles from Supabase in batches or with select
req = urllib.request.Request(
    f"{SUPABASE_URL}constitution_articles?select=article_no",
    headers={
        'apikey': SUPABASE_KEY,
        'Authorization': f'Bearer {SUPABASE_KEY}',
        'Range': '0-0',
        'Prefer': 'count=exact'
    }
)
with urllib.request.urlopen(req) as resp:
    cr = resp.headers.get('Content-Range', '*/0')
    print(f"Supabase Total Articles Header: {cr}")

# Fetch full article list
req_all = urllib.request.Request(
    f"{SUPABASE_URL}constitution_articles?select=article_no&limit=600",
    headers={
        'apikey': SUPABASE_KEY,
        'Authorization': f'Bearer {SUPABASE_KEY}'
    }
)
with urllib.request.urlopen(req_all) as resp:
    sb_articles = [r['article_no'] for r in json.loads(resp.read().decode('utf-8'))]

print(f"Supabase Total Articles Retrieved: {len(sb_articles)}")
print(f"Supabase Unique Articles: {len(set(sb_articles))}")
print(f"Supabase Duplicates: {len(sb_articles) - len(set(sb_articles))}")

# Check difference between Excel and Supabase
excel_set = set(excel_articles)
sb_set = set(sb_articles)
diff_missing_in_sb = excel_set - sb_set
diff_extra_in_sb = sb_set - excel_set
print(f"Articles in Excel but missing in Supabase: {len(diff_missing_in_sb)}")
print(f"Articles in Supabase but not in Excel: {len(diff_extra_in_sb)}")

print("\n=== 4. INTEGRITY CHECK VERDICT ===")
all_passed = (
    len(excel_articles) == 494 and
    sqlite_total == 494 and
    sqlite_unique == 494 and
    sqlite_links == 86 and
    len(sb_articles) == 494 and
    len(sb_set) == 494 and
    len(diff_missing_in_sb) == 0 and
    len(diff_extra_in_sb) == 0
)
print(f"ALL PHASE 2 VALIDATION CHECKS PASSED: {all_passed}")
