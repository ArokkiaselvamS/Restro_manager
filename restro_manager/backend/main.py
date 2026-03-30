from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base, ensure_sqlite_schema
from routers import auth, users, menu, orders, bills, reservations, analytics, notifications, kitchen, attendance, tables

# Create all tables
Base.metadata.create_all(bind=engine)
ensure_sqlite_schema()

app = FastAPI(
    title="RestroManager API",
    description="Hotel & Restaurant Management System — REST API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(menu.router)
app.include_router(orders.router)
app.include_router(bills.router)
app.include_router(reservations.router)
app.include_router(analytics.router)
app.include_router(notifications.router)
app.include_router(kitchen.router)
app.include_router(attendance.router)
app.include_router(tables.router)


@app.get("/", tags=["Health"])
def root():
    return {
        "name": "RestroManager API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}
