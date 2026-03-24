import sqlite3
import os

db_path = r"c:\Users\sehas\.gemini\antigravity\scratch\Ar\mastermind.db"

if not os.path.exists(db_path):
     db_path = r"c:\Users\sehas\.gemini\antigravity\scratch\Ar\backend\mastermind.db"

print(f"Connecting to {db_path}...")
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

try:
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS user_memory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT,
        place TEXT,
        fact TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
    );
    """)
    cursor.execute("CREATE INDEX IF NOT EXISTS ix_user_memory_user_id ON user_memory (user_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS ix_user_memory_place ON user_memory (place);")
    print("✅ Created user_memory table and indexes.")
except sqlite3.OperationalError as e:
    print(f"❌ Error creating table: {e}")

conn.commit()
conn.close()
print("Migration done! 🎉")
