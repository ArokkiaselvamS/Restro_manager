from database import SessionLocal
import models

db = SessionLocal()

def seed_tables():
    if db.query(models.Table).count() > 0:
        print("Tables already seeded. Skipping.")
        return

    print("Seeding tables...")
    tables_data = [
        {"number": 1, "capacity": 2, "size": "small"},
        {"number": 2, "capacity": 2, "size": "small"},
        {"number": 3, "capacity": 4, "size": "medium"},
        {"number": 4, "capacity": 4, "size": "medium"},
        {"name": "5", "number": 5, "capacity": 6, "size": "queen"}, # Wait, I don't have name in Table model
        {"number": 6, "capacity": 8, "size": "king"},
    ]
    # Fixed data
    tables_data = [
        {"number": 1, "capacity": 2, "size": "small"},
        {"number": 2, "capacity": 4, "size": "medium"},
        {"number": 3, "capacity": 4, "size": "medium"},
        {"number": 4, "capacity": 6, "size": "queen"},
        {"number": 5, "capacity": 8, "size": "king"},
    ]
    for t in tables_data:
        db.add(models.Table(**t))
    
    db.commit()
    print("✅ Tables seeded!")

if __name__ == "__main__":
    seed_tables()
    db.close()
