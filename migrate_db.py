import sqlite3
import os

db_path = r"c:\Users\sehas\.gemini\antigravity\scratch\Ar\vortex_ar.db" # Adjusted path based on logs

if not os.path.exists(db_path):
    # Try alternate location
    db_path = r"c:\Users\sehas\.gemini\antigravity\scratch\Ar\backend\vortex_ar.db"

print(f"Connecting to {db_path}...")
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

columns = [
    ("trigger_type", "TEXT DEFAULT 'none'"),
    ("gps_lat", "REAL"),
    ("gps_lon", "REAL"),
    ("gps_radius", "REAL DEFAULT 100.0"),
    ("image_marker_id", "TEXT")
]

for col_name, col_type in columns:
    try:
        cursor.execute(f"ALTER TABLE jobs ADD COLUMN {col_name} {col_type}")
        print(f"✅ Added {col_name} to jobs table.")
    except sqlite3.OperationalError as e:
        if "duplicate column name" in str(e).lower():
            print(f"⚠️ {col_name} already exists.")
        else:
            print(f"❌ Error adding {col_name}: {e}")

conn.commit()
conn.close()
print("Migration done! 🎉")
