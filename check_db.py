import sqlite3
import os

db_path = r"c:\Users\sehas\.gemini\antigravity\scratch\Ar\backend\vortex_ar.db"
conn = sqlite3.connect(db_path)
cursor = conn.cursor()
cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
tables = [row[0] for row in cursor.fetchall()]
print(f"Tables in {db_path}: {tables}")
conn.close()
