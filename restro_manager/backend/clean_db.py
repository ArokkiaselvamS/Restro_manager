import sqlite3

def clean():
    conn = sqlite3.connect('restro_manager.db')
    cur = conn.cursor()
    
    # Delete cashiers
    cur.execute("DELETE FROM users WHERE role = 'cashier'")
    deleted = cur.rowcount
    print(f"Deleted {deleted} cashier users.")
    
    # Fix housekeeping users if they have wrong roles
    # Let's see what we have first
    cur.execute("SELECT username, role FROM users")
    users = cur.fetchall()
    print("Current users after deletion:")
    for u, r in users:
        print(f"  {u}: {r}")
        if 'hk' in u and r != 'housekeeping':
            print(f"    Updating {u} to housekeeping...")
            cur.execute("UPDATE users SET role = 'housekeeping' WHERE username = ?", (u,))
            
    conn.commit()
    conn.close()
    print("Database cleanup finished.")

if __name__ == "__main__":
    clean()
