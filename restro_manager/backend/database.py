from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import sqlite3
from pathlib import Path

SQLALCHEMY_DATABASE_URL = "sqlite:///./restro_manager.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_sqlite_schema():
    """
    Lightweight SQLite migrations for demo environments (no alembic).
    Safe to call multiple times.
    """
    if not SQLALCHEMY_DATABASE_URL.startswith("sqlite:///"):
        return

    db_path = Path(__file__).with_name("restro_manager.db")
    if not db_path.exists():
        return

    con = sqlite3.connect(str(db_path))
    try:
        cur = con.cursor()

        # ── orders table ─────────────────────────────────────────────
        cur.execute("PRAGMA table_info(orders)")
        order_cols = {row[1] for row in cur.fetchall()}
        if "sent_to_cashier" not in order_cols:
            cur.execute("ALTER TABLE orders ADD COLUMN sent_to_cashier BOOLEAN DEFAULT 0")
        if "started_at" not in order_cols:
            cur.execute("ALTER TABLE orders ADD COLUMN started_at DATETIME")
        if "completed_at" not in order_cols:
            cur.execute("ALTER TABLE orders ADD COLUMN completed_at DATETIME")

        # ── order_items table ─────────────────────────────────────────
        cur.execute("PRAGMA table_info(order_items)")
        item_cols = {row[1] for row in cur.fetchall()}
        if "status" not in item_cols:
            cur.execute(
                "ALTER TABLE order_items ADD COLUMN status VARCHAR DEFAULT 'pending'"
            )
        if "chef_id" not in item_cols:
            cur.execute("ALTER TABLE order_items ADD COLUMN chef_id INTEGER")
        if "started_at" not in item_cols:
            cur.execute("ALTER TABLE order_items ADD COLUMN started_at DATETIME")
        if "completed_at" not in item_cols:
            cur.execute("ALTER TABLE order_items ADD COLUMN completed_at DATETIME")

        # ── users table ───────────────────────────────────────────────
        cur.execute("PRAGMA table_info(users)")
        user_cols = {row[1] for row in cur.fetchall()}
        if "avatar" not in user_cols:
            cur.execute("ALTER TABLE users ADD COLUMN avatar VARCHAR(5) DEFAULT 'U'")
        if "assigned_tables" not in user_cols:
            cur.execute("ALTER TABLE users ADD COLUMN assigned_tables VARCHAR(100)")
        if "email" not in user_cols:
            cur.execute("ALTER TABLE users ADD COLUMN email VARCHAR(255)")
        cur.execute("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email)")

        # backfill admin email for demo DBs (safe / idempotent)
        cur.execute(
            """
            UPDATE users
            SET email = username
            WHERE role = 'admin'
              AND (email IS NULL OR TRIM(email) = '')
              AND username LIKE '%@%'
            """.strip()
        )
        cur.execute(
            """
            UPDATE users
            SET email = 'muthuselvik234@gmail.com'
            WHERE role = 'admin'
              AND (email IS NULL OR TRIM(email) = '')
              AND username = 'admin'
            """.strip()
        )
        cur.execute(
            """
            UPDATE users
            SET email = 'muthuselvik234@gmail.com'
            WHERE role = 'admin'
              AND username = 'admin'
              AND email = 'admin@restromanager.local'
            """.strip()
        )
        cur.execute(
            """
            UPDATE users
            SET email = 'muthuselvik234@gmail.com'
            WHERE role = 'admin'
              AND username = 'admin'
              AND email = 'muthuselvik234@gmail.com.local'
            """.strip()
        )

        # ── tables table ──────────────────────────────────────────────
        cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='tables'")
        if not cur.fetchone():
            cur.execute("""
                CREATE TABLE tables (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    number INTEGER UNIQUE NOT NULL,
                    capacity INTEGER NOT NULL,
                    size VARCHAR(20) NOT NULL,
                    is_active BOOLEAN DEFAULT 1,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            """)
            # Index on number
            cur.execute("CREATE INDEX ix_tables_number ON tables (number)")

        con.commit()
    finally:
        con.close()
