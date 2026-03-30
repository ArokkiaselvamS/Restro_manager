"""
Offline seed script that uses only sqlite3 (no SQLAlchemy/FastAPI/Pydantic).

Why this exists:
- Some environments block pip downloads, causing dependency installs to fail.
- The app still needs demo users/menu data to log in and use the UI.

It seeds:
- users (with plaintext passwords stored as `plain$<password>`; see auth.verify_password fallback)
- menu_items
"""

from __future__ import annotations

import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).with_name("restro_manager.db")


USERS = [
    {"name": "Admin User", "username": "admin", "email": "muthuselvik234@gmail.com", "password": "admin123", "role": "admin", "avatar": "AD", "status": None},
    {"name": "John Smith", "username": "waiter1", "password": "w123", "role": "waiter", "avatar": "JS", "status": "free"},
    {"name": "Maria Garcia", "username": "waiter2", "password": "w456", "role": "waiter", "avatar": "MG", "status": "free"},
    {"name": "Chef Marco", "username": "chef1", "password": "c123", "role": "chef", "avatar": "CM", "status": "free"},
    {"name": "Chef Lisa", "username": "chef2", "password": "c456", "role": "chef", "avatar": "CL", "status": "free"},
]

MENU_ITEMS = [
    {"name": "Margherita Pizza", "category": "Pizza", "price": 320, "description": "Classic tomato & mozzarella", "is_veg": 1},
    {"name": "Chicken Burger", "category": "Burgers", "price": 280, "description": "Crispy chicken patty", "is_veg": 0},
    {"name": "Caesar Salad", "category": "Salads", "price": 180, "description": "Romaine, croutons, parmesan", "is_veg": 1},
    {"name": "Pasta Carbonara", "category": "Pasta", "price": 350, "description": "Creamy egg & pancetta", "is_veg": 0},
    {"name": "Grilled Salmon", "category": "Mains", "price": 520, "description": "With lemon butter sauce", "is_veg": 0},
    {"name": "Veg Biryani", "category": "Rice", "price": 240, "description": "Fragrant basmati rice", "is_veg": 1},
    {"name": "Garlic Bread", "category": "Starters", "price": 120, "description": "Herb butter toasted", "is_veg": 1},
    {"name": "Masala Chai", "category": "Beverages", "price": 60, "description": "Spiced Indian tea", "is_veg": 1},
    {"name": "Cold Coffee", "category": "Beverages", "price": 120, "description": "Blended with ice cream", "is_veg": 1},
    {"name": "Choco Lava Cake", "category": "Desserts", "price": 220, "description": "Warm chocolate fondant", "is_veg": 1},
    {"name": "Paneer Tikka", "category": "Starters", "price": 280, "description": "Spiced grilled paneer", "is_veg": 1},
    {"name": "Dal Makhani", "category": "Mains", "price": 200, "description": "Slow cooked black lentils", "is_veg": 1},
    {"name": "Chicken Tikka Masala", "category": "Mains", "price": 380, "description": "Rich tomato gravy", "is_veg": 0},
    {"name": "Mango Lassi", "category": "Beverages", "price": 90, "description": "Fresh mango yogurt", "is_veg": 1},
    {"name": "Brownie Sundae", "category": "Desserts", "price": 190, "description": "With vanilla ice cream", "is_veg": 1},
]


def main() -> int:
    if not DB_PATH.exists():
        raise SystemExit(f"Database not found at {DB_PATH}. Start the backend once to create tables.")

    con = sqlite3.connect(str(DB_PATH))
    try:
        cur = con.cursor()
        cur.execute("PRAGMA foreign_keys=ON")

        # Ensure `email` column exists for older DB files.
        cur.execute("PRAGMA table_info(users)")
        user_cols = {row[1] for row in cur.fetchall()}
        if "email" not in user_cols:
            cur.execute("ALTER TABLE users ADD COLUMN email VARCHAR(255)")
            cur.execute("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email)")

        cur.execute("SELECT COUNT(*) FROM users")
        users_count = int(cur.fetchone()[0])
        cur.execute("SELECT COUNT(*) FROM menu_items")
        menu_count = int(cur.fetchone()[0])

        if users_count > 0 and menu_count > 0:
            print("Database already seeded. Skipping.")
            return 0

        if users_count == 0:
            cur.executemany(
                """
                INSERT INTO users (name, username, email, hashed_password, role, active, status, avatar)
                VALUES (?, ?, ?, ?, ?, 1, ?, ?)
                """.strip(),
                [
                    (
                        u["name"],
                        u["username"],
                        u.get("email"),
                        f"plain${u['password']}",
                        u["role"],
                        u["status"],
                        u["avatar"],
                    )
                    for u in USERS
                ],
            )

        if menu_count == 0:
            cur.executemany(
                """
                INSERT INTO menu_items (name, category, price, description, is_veg, active)
                VALUES (?, ?, ?, ?, ?, 1)
                """.strip(),
                [
                    (m["name"], m["category"], m["price"], m["description"], m["is_veg"])
                    for m in MENU_ITEMS
                ],
            )

        con.commit()
        print("Offline seeding complete.")
        print("\nDemo credentials:")
        print("  Admin   - muthuselvik234@gmail.com / admin123")
        print("  Waiter  - waiter1 / w123")
        print("  Chef    - chef1   / c123")
        return 0
    finally:
        con.close()


if __name__ == "__main__":
    raise SystemExit(main())
