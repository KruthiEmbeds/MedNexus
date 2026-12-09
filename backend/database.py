import os
import sqlite3
from pathlib import Path

DB_PATH = (
    Path("/tmp/mednexus.db")
    if os.environ.get("VERCEL")
    else Path(__file__).parent / "mednexus.db"
)


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    conn = get_connection()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS facilities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            type TEXT NOT NULL,
            region TEXT NOT NULL,
            city TEXT NOT NULL,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            bed_count INTEGER NOT NULL,
            status TEXT NOT NULL DEFAULT 'ONLINE',
            daily_demand_multiplier REAL NOT NULL DEFAULT 1.0
        );

        CREATE TABLE IF NOT EXISTS medicines (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            unit TEXT NOT NULL,
            unit_cost_usd REAL NOT NULL,
            safety_stock_days INTEGER NOT NULL,
            lead_time_days INTEGER NOT NULL,
            is_critical INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS inventory_batches (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            facility_id INTEGER NOT NULL,
            medicine_id INTEGER NOT NULL,
            batch_number TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            expiry_date TEXT NOT NULL,
            received_date TEXT NOT NULL,
            incoming_qty INTEGER NOT NULL DEFAULT 0,
            incoming_eta_days INTEGER NOT NULL DEFAULT 0,
            FOREIGN KEY (facility_id) REFERENCES facilities(id),
            FOREIGN KEY (medicine_id) REFERENCES medicines(id)
        );

        CREATE TABLE IF NOT EXISTS consumption_rates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            facility_id INTEGER NOT NULL,
            medicine_id INTEGER NOT NULL,
            daily_avg_usage REAL NOT NULL,
            trend_pct REAL NOT NULL DEFAULT 0.0,
            UNIQUE(facility_id, medicine_id),
            FOREIGN KEY (facility_id) REFERENCES facilities(id),
            FOREIGN KEY (medicine_id) REFERENCES medicines(id)
        );

        CREATE TABLE IF NOT EXISTS redistribution_orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            transfer_code TEXT UNIQUE NOT NULL,
            medicine_id INTEGER NOT NULL,
            donor_facility_id INTEGER NOT NULL,
            recipient_facility_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            distance_km REAL NOT NULL,
            eta_hours REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'PENDING',
            created_at TEXT NOT NULL,
            FOREIGN KEY (medicine_id) REFERENCES medicines(id),
            FOREIGN KEY (donor_facility_id) REFERENCES facilities(id),
            FOREIGN KEY (recipient_facility_id) REFERENCES facilities(id)
        );

        CREATE TABLE IF NOT EXISTS procurement_orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            po_code TEXT UNIQUE NOT NULL,
            medicine_id INTEGER NOT NULL,
            facility_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            total_cost_usd REAL NOT NULL,
            lead_time_days INTEGER NOT NULL,
            status TEXT NOT NULL DEFAULT 'DRAFT',
            created_at TEXT NOT NULL,
            FOREIGN KEY (medicine_id) REFERENCES medicines(id),
            FOREIGN KEY (facility_id) REFERENCES facilities(id)
        );

        CREATE INDEX IF NOT EXISTS idx_ib_facility_med ON inventory_batches(facility_id, medicine_id);
        CREATE INDEX IF NOT EXISTS idx_ib_expiry ON inventory_batches(expiry_date);
        """
    )
    conn.commit()
    conn.close()
