import re
import json

with open('src/lib/data/legal-statutes.ts', 'r', encoding='utf-8') as f:
    text = f.read()

pattern = re.compile(
    r'id:\s*["\']([^"\']+)["\'],\s*'
    r'title:\s*["\']([^"\']+)["\'],\s*'
    r'actName:\s*["\']([^"\']+)["\'],\s*'
    r'section:\s*["\']([^"\']+)["\'],\s*'
    r'sectionTitle:\s*["\']([^"\']+)["\'],\s*'
    r'category:\s*["\']([^"\']+)["\'],\s*'
    r'categorySlug:\s*["\']([^"\']+)["\']'
)
matches = pattern.findall(text)
print(f'Total statutes found in legal-statutes.ts: {len(matches)}')
from collections import Counter
counts = Counter([m[6] for m in matches])
for slug, count in counts.items():
    print(f'  {slug}: {count}')

print("\nSample items:")
for m in matches[:5]:
    print(f"  [{m[6]}] {m[2]} - {m[3]}: {m[1]}")

import sqlite3
conn = sqlite3.connect('backend/meyyurai.db')
c = conn.cursor()
c.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
print("Tables in backend/meyyurai.db:", [r[0] for r in c.fetchall()])
conn.close()
