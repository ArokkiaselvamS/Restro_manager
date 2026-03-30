"""
RestroManager API Tests
Run with: pytest tests.py -v
Requires: pip install pytest httpx
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from database import Base, get_db
from main import app

# Test database (in-memory)
TEST_DB_URL = "sqlite:///./test_restro.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
Base.metadata.create_all(bind=engine)

client = TestClient(app)

# ── Seed test users ─────────────────────────────────────────────
from auth import hash_password
import models

def seed_test_data():
    db = TestingSession()
    if db.query(models.User).count() == 0:
        users = [
            models.User(name="Admin", username="admin", email="muthuselvik234@gmail.com", hashed_password=hash_password("admin123"), role="admin", active=True, avatar="AD"),
            models.User(name="Test Waiter", username="waiter1", hashed_password=hash_password("w123"), role="waiter", active=True, status="free", avatar="TW"),
            models.User(name="Test Chef", username="chef1", hashed_password=hash_password("c123"), role="chef", active=True, status="free", avatar="TC"),
            models.User(name="Test Cashier", username="cash1", hashed_password=hash_password("ca123"), role="cashier", active=True, avatar="TC"),
        ]
        for u in users: db.add(u)
        items = [
            models.MenuItem(name="Test Pizza", category="Pizza", price=300, description="Test item", is_veg=True, active=True),
            models.MenuItem(name="Test Burger", category="Burgers", price=250, is_veg=False, active=True),
        ]
        for i in items: db.add(i)
        db.commit()
    db.close()

seed_test_data()

def get_token(identifier, password, role):
    payload = {"password": password, "role": role}
    if role == "admin":
        payload["email"] = identifier
    else:
        payload["username"] = identifier

    r = client.post("/auth/login", json=payload)
    return r.json().get("access_token", "")

# ── Health ──────────────────────────────────────────────────────
def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

def test_root():
    r = client.get("/")
    assert r.status_code == 200
    assert "RestroManager" in r.json()["name"]

# ── Auth ────────────────────────────────────────────────────────
def test_login_success():
    r = client.post("/auth/login", json={"email":"muthuselvik234@gmail.com","password":"admin123","role":"admin"})
    assert r.status_code == 200
    data = r.json()
    assert "access_token" in data
    assert data["user"]["role"] == "admin"

def test_login_wrong_password():
    r = client.post("/auth/login", json={"email":"muthuselvik234@gmail.com","password":"wrong","role":"admin"})
    assert r.status_code == 401

def test_login_wrong_role():
    r = client.post("/auth/login", json={"username":"admin","password":"admin123","role":"waiter"})
    assert r.status_code == 401

def test_get_me():
    token = get_token("muthuselvik234@gmail.com","admin123","admin")
    r = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["username"] == "admin"

# ── Users ────────────────────────────────────────────────────────
def test_list_users_as_admin():
    token = get_token("muthuselvik234@gmail.com","admin123","admin")
    r = client.get("/users/", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert isinstance(r.json(), list)

def test_list_users_unauthorized():
    r = client.get("/users/")
    assert r.status_code == 403

def test_create_user():
    token = get_token("muthuselvik234@gmail.com","admin123","admin")
    r = client.post("/users/", json={
        "name": "New Waiter", "username": "newwaiter99",
        "password": "pass123", "role": "waiter"
    }, headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 201
    data = r.json()
    assert data["user"]["username"] == "newwaiter99"
    assert data.get("app_password") == "WANEWW004"

def test_create_duplicate_username():
    token = get_token("muthuselvik234@gmail.com","admin123","admin")
    client.post("/users/", json={"name":"X","username":"dupuser","role":"chef"},
                headers={"Authorization": f"Bearer {token}"})
    r = client.post("/users/", json={"name":"X","username":"dupuser","role":"chef"},
                    headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 400

# ── Menu ─────────────────────────────────────────────────────────
def test_list_menu():
    token = get_token("muthuselvik234@gmail.com","admin123","admin")
    r = client.get("/menu/", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert len(r.json()) >= 2

def test_create_menu_item():
    token = get_token("muthuselvik234@gmail.com","admin123","admin")
    r = client.post("/menu/", json={
        "name": "Test Salad", "category": "Salads",
        "price": 150, "description": "Fresh", "is_veg": True
    }, headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 201
    assert r.json()["name"] == "Test Salad"

def test_create_menu_waiter_forbidden():
    token = get_token("waiter1","w123","waiter")
    r = client.post("/menu/", json={"name":"X","category":"X","price":10,"is_veg":True},
                    headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 403

# ── Orders ───────────────────────────────────────────────────────
def test_place_order():
    token = get_token("waiter1","w123","waiter")
    db = TestingSession()
    menu_item = db.query(models.MenuItem).first()
    db.close()
    r = client.post("/orders/", json={
        "table_no": 5,
        "note": "No onions",
        "items": [{"menu_item_id": menu_item.id, "quantity": 2}]
    }, headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 201
    data = r.json()
    assert data["table_no"] == 5
    assert data["status"] == "pending"
    assert len(data["items"]) == 1
    return data["id"]

def test_list_my_orders():
    token = get_token("waiter1","w123","waiter")
    r = client.get("/orders/my", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200

def test_chef_start_preparing():
    token_w = get_token("waiter1","w123","waiter")
    token_c = get_token("chef1","c123","chef")
    db = TestingSession()
    item = db.query(models.MenuItem).first()
    db.close()
    # Place order
    r = client.post("/orders/", json={
        "table_no": 7, "items": [{"menu_item_id": item.id, "quantity": 1}]
    }, headers={"Authorization": f"Bearer {token_w}"})
    order_id = r.json()["id"]
    # Chef picks up
    r2 = client.put(f"/orders/{order_id}/status", json={"status": "preparing"},
                    headers={"Authorization": f"Bearer {token_c}"})
    assert r2.status_code == 200
    assert r2.json()["status"] == "preparing"

def test_chef_mark_ready():
    token_w = get_token("waiter1","w123","waiter")
    db = TestingSession()
    item = db.query(models.MenuItem).first()
    db.close()
    token_c = get_token("chef1","c123","chef")

    # Reset chef status
    r = client.get("/auth/me", headers={"Authorization": f"Bearer {token_c}"})
    chef_id = r.json()["id"]

    r = client.post("/orders/", json={
        "table_no": 8, "items": [{"menu_item_id": item.id, "quantity": 1}]
    }, headers={"Authorization": f"Bearer {token_w}"})
    order_id = r.json()["id"]

    client.put(f"/orders/{order_id}/status", json={"status":"preparing"},
               headers={"Authorization": f"Bearer {token_c}"})
    r2 = client.put(f"/orders/{order_id}/status", json={"status":"ready"},
                    headers={"Authorization": f"Bearer {token_c}"})
    assert r2.status_code == 200
    assert r2.json()["status"] == "ready"

# ── Bills ────────────────────────────────────────────────────────
def test_generate_bill():
    token_w = get_token("waiter1","w123","waiter")
    token_c_chef = get_token("chef1","c123","chef")
    token_cash = get_token("cash1","ca123","cashier")

    db = TestingSession()
    item = db.query(models.MenuItem).first()
    db.close()

    r = client.post("/orders/", json={
        "table_no": 9, "items": [{"menu_item_id": item.id, "quantity": 2}]
    }, headers={"Authorization": f"Bearer {token_w}"})
    order_id = r.json()["id"]

    client.put(f"/orders/{order_id}/status", json={"status":"preparing"},
               headers={"Authorization": f"Bearer {token_c_chef}"})
    client.put(f"/orders/{order_id}/status", json={"status":"ready"},
               headers={"Authorization": f"Bearer {token_c_chef}"})

    r_bill = client.post(f"/bills/generate/{order_id}",
                         json={"discount_pct": 10, "payment_method": "upi"},
                         headers={"Authorization": f"Bearer {token_cash}"})
    assert r_bill.status_code == 200
    bill = r_bill.json()
    assert bill["discount_pct"] == 10
    assert bill["payment_method"] == "upi"
    assert bill["grand_total"] > 0

def test_mark_order_paid():
    token_w = get_token("waiter1","w123","waiter")
    token_c_chef = get_token("chef1","c123","chef")
    token_cash = get_token("cash1","ca123","cashier")

    db = TestingSession()
    item = db.query(models.MenuItem).first()
    db.close()

    r = client.post("/orders/", json={
        "table_no": 10, "items": [{"menu_item_id": item.id, "quantity": 1}]
    }, headers={"Authorization": f"Bearer {token_w}"})
    order_id = r.json()["id"]

    client.put(f"/orders/{order_id}/status", json={"status":"preparing"},
               headers={"Authorization": f"Bearer {token_c_chef}"})
    client.put(f"/orders/{order_id}/status", json={"status":"ready"},
               headers={"Authorization": f"Bearer {token_c_chef}"})
    client.post(f"/bills/generate/{order_id}", json={"discount_pct": 0, "payment_method": "cash"},
                headers={"Authorization": f"Bearer {token_cash}"})

    r_paid = client.put(f"/orders/{order_id}/paid",
                        headers={"Authorization": f"Bearer {token_w}"})
    assert r_paid.status_code == 200
    assert r_paid.json()["status"] == "paid"

# ── Analytics ────────────────────────────────────────────────────
def test_analytics_summary():
    token = get_token("muthuselvik234@gmail.com","admin123","admin")
    r = client.get("/analytics/summary", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    data = r.json()
    assert "total_orders" in data
    assert "total_revenue" in data

def test_top_items():
    token = get_token("muthuselvik234@gmail.com","admin123","admin")
    r = client.get("/analytics/top-items", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200

def test_reservations_create():
    token = get_token("muthuselvik234@gmail.com","admin123","admin")
    r = client.post("/reservations/", json={
        "guest_name": "Test Guest", "phone": "9999999999",
        "date": "2025-12-25", "time": "19:00",
        "guests": 4, "table_no": 5
    }, headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 201
    assert r.json()["guest_name"] == "Test Guest"

# Cleanup
import os
def teardown_module():
    try: os.remove("test_restro.db")
    except: pass
