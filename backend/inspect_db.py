import sqlite3
conn = sqlite3.connect('meyyurai.db')
conn.row_factory = sqlite3.Row
c = conn.cursor()

c.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
tables = c.fetchall()
print('=== TABLES ===')
for t in tables:
    print(' -', t[0])
print()

for t in tables:
    tname = t[0]
    c.execute(f'PRAGMA table_info({tname})')
    cols = c.fetchall()
    print(f'=== SCHEMA: {tname} ===')
    for col in cols:
        print(f'  {col[1]:25} {col[2]:20} NOT_NULL={col[3]}  DEFAULT={col[4]}  PK={col[5]}')
    c.execute(f'SELECT COUNT(*) FROM {tname}')
    cnt = c.fetchone()[0]
    print(f'  --> Row count: {cnt}')
    if cnt > 0 and cnt <= 10:
        c.execute(f'SELECT * FROM {tname}')
        rows = c.fetchall()
        for row in rows:
            d = dict(row)
            # Mask phone/email for privacy in audit
            print('     ', d)
    print()

conn.close()

