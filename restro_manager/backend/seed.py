"""
Seed script — run once to populate the database with demo data.
Usage: python seed.py
"""
from database import SessionLocal, engine, Base
import models
from auth import hash_password

Base.metadata.create_all(bind=engine)
db = SessionLocal()


def seed():
    if db.query(models.User).count() > 0:
        print("Database already seeded. Skipping.")
        return

    print("Seeding database...")

    # ── Users ────────────────────────────────────────
    users_data = [
        {"name": "Admin User",    "username": "admin",   "email": "muthuselvik234@gmail.com", "password": "admin123", "role": "admin",    "avatar": "AD"},
        {"name": "John Smith",    "username": "waiter1", "password": "w123",     "role": "waiter",   "avatar": "JS", "status": "free"},
        {"name": "Maria Garcia",  "username": "waiter2", "password": "w456",     "role": "waiter",   "avatar": "MG", "status": "free"},
        {"name": "Chef Marco",    "username": "chef1",   "password": "c123",     "role": "chef",     "avatar": "CM", "status": "free"},
        {"name": "Chef Lisa",     "username": "chef2",   "password": "c456",     "role": "chef",     "avatar": "CL", "status": "free"},
        {"name": "Sam Cashier",   "username": "cash1",   "password": "ca123",    "role": "cashier",  "avatar": "SC"},
    ]
    for u in users_data:
        pw = u.pop("password")
        user = models.User(**u, hashed_password=hash_password(pw), active=True)
        db.add(user)

    # ── Menu Items ────────────────────────────────────
    menu_data = [
        {"name": "Margherita Pizza",      "category": "Pizza",     "price": 320, "description": "Classic tomato & mozzarella",     "is_veg": True},
        {"name": "Chicken Burger",        "category": "Burgers",   "price": 280, "description": "Crispy chicken patty",             "is_veg": False},
        {"name": "Caesar Salad",          "category": "Salads",    "price": 180, "description": "Romaine, croutons, parmesan",      "is_veg": True},
        {"name": "Pasta Carbonara",       "category": "Pasta",     "price": 350, "description": "Creamy egg & pancetta",            "is_veg": False},
        {"name": "Grilled Salmon",        "category": "Mains",     "price": 520, "description": "With lemon butter sauce",          "is_veg": False},
        {"name": "Veg Biryani",           "category": "Rice",      "price": 240, "description": "Fragrant basmati rice",            "is_veg": True},
        {"name": "Garlic Bread",          "category": "Starters",  "price": 120, "description": "Herb butter toasted",             "is_veg": True},
        {"name": "Masala Chai",           "category": "Beverages", "price":  60, "description": "Spiced Indian tea",               "is_veg": True},
        {"name": "Cold Coffee",           "category": "Beverages", "price": 120, "description": "Blended with ice cream",           "is_veg": True},
        {"name": "Choco Lava Cake",       "category": "Desserts",  "price": 220, "description": "Warm chocolate fondant",          "is_veg": True},
        {"name": "Paneer Tikka",          "category": "Starters",  "price": 280, "description": "Spiced grilled paneer",           "is_veg": True},
        {"name": "Dal Makhani",           "category": "Mains",     "price": 200, "description": "Slow cooked black lentils",        "is_veg": True},
        {"name": "Chicken Tikka Masala",  "category": "Mains",     "price": 380, "description": "Rich tomato gravy",               "is_veg": False},
        {"name": "Mango Lassi",           "category": "Beverages", "price":  90, "description": "Fresh mango yogurt",              "is_veg": True},
        {"name": "Brownie Sundae",        "category": "Desserts",  "price": 190, "description": "With vanilla ice cream",          "is_veg": True},
    ]
    for m in menu_data:
        db.add(models.MenuItem(**m, active=True))

    db.commit()
    print("✅ Seeding complete!")
    print("\nDemo credentials:")
    print("  Admin    → muthuselvik234@gmail.com / admin123")
    print("  Waiter   → waiter1 / w123")
    print("  Chef     → chef1   / c123")
    print("  Cashier  → cash1   / ca123")


if __name__ == "__main__":
    seed()
    db.close()
