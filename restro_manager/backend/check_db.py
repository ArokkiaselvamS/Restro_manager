import sqlite3
import os

db_path = "restro_manager.db"
if not os.path.exists(db_path):
    print(f"Database file {db_path} does not exist!")
else:
    conn = sqlite3.connect(db_path)
    try:
        cur = conn.cursor()
        cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users';")
        if not cur.fetchone():
            print("Table 'users' does not exist!")
        else:
            cur.execute("SELECT id, username, role, active FROM users;")
            rows = cur.fetchall()
            print(f"Found {len(rows)} users:")
            for row in rows:
                print(row)
    except Exception as e:
        print(f"Error: {e}")
    finally:
        conn.close()
