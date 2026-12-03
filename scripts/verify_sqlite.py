import sqlite3

conn = sqlite3.connect('backend/meyyurai.db')
c = conn.cursor()
c.execute("SELECT name FROM sqlite_master WHERE type='table' AND (name LIKE 'law_%' OR name = 'constitution_articles')")
tables = c.fetchall()
print('Tables created in backend/meyyurai.db:', len(tables))
for t in tables:
    c.execute(f"SELECT count(*) FROM {t[0]}")
    print(f"  {t[0]}: {c.fetchone()[0]} rows")
conn.close()
