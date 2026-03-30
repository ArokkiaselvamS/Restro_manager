# RestroManager — Hotel Management System

A full-stack Hotel & Restaurant Management System built with **React 18 + Vite** (Frontend) and **FastAPI + SQLite** (Backend).

---

## Quick Start

### Option A — Standalone (No Installation)
Open `standalone/RestroManager_Standalone.html` in any modern browser. Everything works offline.

### Option B — One Command

**Mac/Linux:** `bash start.sh`  
**Windows:** Double-click `start.bat`

### Option C — Manual

```bash
# Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install && npm run dev
```

### Option D — Docker
```bash
docker-compose up --build
```

**URLs:** Frontend `http://localhost:5173` · API `http://localhost:8000` · Docs `http://localhost:8000/docs`

---

## Demo Credentials

Admin login is hidden on the main login screen. To sign in as admin, open the frontend with `?admin=1` (example: `http://localhost:5173/?admin=1`).

| Role | Login | Password |
|------|----------|----------|
| Admin | muthuselvik234@gmail.com | admin123 |
| Waiter | waiter1 | w123 |
| Chef | chef1 | c123 |
| Cashier | cash1 | ca123 |

---

## Features

### Admin
- Dashboard with live pipeline, chef/waiter status, revenue
- Analytics: top items, revenue by category, payment breakdown, hourly orders
- Staff CRUD with password reset
- Menu management (veg/non-veg, categories, descriptions)
- Interactive floor plan (20 tables)
- All orders with full details
- Reservation management
- Printable shift reports (Today/Week/Month/Custom)

### Waiter
- Take orders (table number + menu + special notes)
- Live order status tracking (Pending → Preparing → Ready → Billed)
- Bill view with full tax breakdown
- Print thermal receipts
- Auto Free/Busy status

### Chef
- Kitchen queue with incoming orders
- Start Preparing / Mark Ready workflow
- Full-screen Kitchen Display System (KDS) board
- Personal order history and stats

### Cashier
- Generate bills with discount (0-25%) + payment method (Cash/Card/UPI)
- Live bill preview before sending
- Standalone bill calculator with split-bill support
- Revenue and payment analytics

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 5, CSS Variables |
| Backend | FastAPI 0.111, Python 3.11 |
| Database | SQLite via SQLAlchemy 2.0 |
| Auth | JWT (python-jose) + bcrypt |
| Container | Docker + nginx |
| Testing | pytest + httpx |

---

## Order Flow

```
Waiter → takes order → Kitchen (Pending)
Chef → Start Preparing → Ready
Cashier → Generate Bill (with discount + payment method)
Waiter → receives bill → Customer Paid → Order complete
```

---

## Bill Breakdown

Subtotal → Discount (0-25%) → Service Charge (10%) → CGST (2.5%) + SGST (2.5%) = **Grand Total**

---

## Tests

```bash
cd backend
pip install pytest httpx
pytest tests.py -v
```

Covers: auth, users, menu, full order lifecycle, billing, analytics, reservations.
