import sqlite3
import os

print("=== INSPECTING SQLITE DATABASES ===")
for p in ['database/sqlite/meyyurai.db', 'backend/meyyurai.db']:
    if os.path.exists(p):
        conn = sqlite3.connect(p)
        c = conn.cursor()
        c.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = [r[0] for r in c.fetchall()]
        print(f"{p} contains {len(tables)} tables: {tables}")
        for t in tables:
            c.execute(f"SELECT COUNT(*) FROM {t}")
            print(f"  - {t}: {c.fetchone()[0]} rows")
        conn.close()
    else:
        print(f"{p} does not exist.")
