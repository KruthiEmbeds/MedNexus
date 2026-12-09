import random
from datetime import date, timedelta
from database import get_connection, init_db


FACILITIES = [
    ("FAC-101", "St. Jude Central Medical Center", "Tertiary Hub", "North Metro", "Boston", 42.3601, -71.0589, 680, "ONLINE", 1.25),
    ("FAC-102", "Mercy North Medical Center", "Regional Hospital", "North Metro", "Cambridge", 42.3736, -71.1097, 340, "ONLINE", 1.15),
    ("FAC-103", "Beacon Hill General", "Regional Hospital", "North Metro", "Somerville", 42.3876, -71.0995, 290, "ONLINE", 1.05),
    ("FAC-104", "Harborview Trauma Institute", "Trauma Center", "East Coast", "Quincy", 42.2529, -71.0023, 420, "ONLINE", 1.30),
    ("FAC-105", "Baystate Clinical Pavilion", "Regional Hospital", "West Valley", "Worcester", 42.2626, -71.8023, 380, "ONLINE", 1.10),
    ("FAC-106", "Riverbend Community Hospital", "Community Clinic", "West Valley", "Framingham", 42.2793, -71.4162, 160, "ONLINE", 0.85),
    ("FAC-107", "Oakridge Specialty Clinic", "Specialty Center", "South Shore", "Brockton", 42.0834, -71.0184, 190, "ONLINE", 0.90),
    ("FAC-108", "MetroWest Regional Medical", "Regional Hospital", "West Valley", "Natick", 42.2834, -71.3495, 260, "ONLINE", 1.00),
    ("FAC-109", "Coastal Health & Pharmacy Hub", "Distribution Hub", "East Coast", "Lynn", 42.4668, -70.9495, 120, "ONLINE", 0.70),
    ("FAC-110", "Merrimack Valley Hospital", "Regional Hospital", "North Border", "Lowell", 42.6334, -71.3162, 310, "ONLINE", 1.08),
    ("FAC-111", "Andover Clinical Care", "Community Clinic", "North Border", "Andover", 42.6583, -71.1368, 140, "ONLINE", 0.80),
    ("FAC-112", "Cape Cod Memorial", "Regional Hospital", "South Shore", "Hyannis", 41.6525, -70.2881, 240, "ONLINE", 0.95),
    ("FAC-113", "Plymouth Bay Medical", "Community Clinic", "South Shore", "Plymouth", 41.9584, -70.6673, 150, "ONLINE", 0.88),
    ("FAC-114", "Pioneer Valley Central", "Tertiary Hub", "West Valley", "Springfield", 42.1015, -72.5898, 520, "ONLINE", 1.20),
    ("FAC-115", "Berkshire Mountain Clinic", "Community Clinic", "West Valley", "Pittsfield", 42.4501, -73.2454, 110, "DEGRADED", 0.75),
    ("FAC-116", "New Bedford General", "Regional Hospital", "South Shore", "New Bedford", 41.6362, -70.9342, 275, "ONLINE", 1.02),
    ("FAC-117", "Salem Harbor Medical", "Regional Hospital", "East Coast", "Salem", 42.5195, -70.8967, 220, "ONLINE", 0.95),
    ("FAC-118", "Waltham Surgical Center", "Specialty Center", "North Metro", "Waltham", 42.3765, -71.2356, 180, "ONLINE", 0.92),
]

MEDICINES = [
    ("MED-4092", "Meropenem 1g IV", "Antibiotic", "vials", 28.50, 14, 7, 1),
    ("MED-1044", "Epinephrine 1mg/mL", "Emergency", "ampoules", 12.00, 21, 5, 1),
    ("MED-2081", "Insulin Glargine 100U/mL", "Endocrine", "pens", 42.00, 14, 6, 1),
    ("MED-3310", "Vancomycin 1g IV", "Antibiotic", "vials", 19.75, 14, 7, 1),
    ("MED-5120", "Heparin Sodium 5000U/mL", "Anticoagulant", "vials", 9.40, 18, 5, 1),
    ("MED-6015", "Propofol 10mg/mL", "Anesthetic", "vials", 16.20, 10, 4, 1),
    ("MED-7022", "Norepinephrine 4mg/4mL", "Vasopressor", "ampoules", 24.00, 14, 6, 1),
    ("MED-8034", "Ceftriaxone 2g IV", "Antibiotic", "vials", 11.50, 14, 5, 0),
    ("MED-9041", "Ondansetron 4mg/2mL", "Antiemetic", "ampoules", 4.80, 10, 4, 0),
    ("MED-1158", "Furosemide 20mg/2mL", "Diuretic", "ampoules", 3.90, 12, 4, 0),
    ("MED-2267", "Albuterol 2.5mg/3mL", "Respiratory", "nebulizers", 5.20, 14, 5, 0),
    ("MED-3379", "Morphine Sulfate 10mg/mL", "Analgesic", "ampoules", 14.50, 15, 7, 1),
    ("MED-4480", "Amiodarone 150mg/3mL", "Antiarrhythmic", "ampoules", 18.00, 14, 6, 1),
    ("MED-5591", "Dexamethasone 4mg/mL", "Corticosteroid", "vials", 6.10, 12, 4, 0),
]


def seed_database(force: bool = False) -> None:
    init_db()
    conn = get_connection()
    cur = conn.cursor()

    existing = cur.execute("SELECT COUNT(*) FROM facilities").fetchone()[0]
    if existing > 0 and not force:
        conn.close()
        return

    if force:
        cur.executescript(
            """
            DELETE FROM procurement_orders;
            DELETE FROM redistribution_orders;
            DELETE FROM consumption_rates;
            DELETE FROM inventory_batches;
            DELETE FROM medicines;
            DELETE FROM facilities;
            """
        )

    cur.executemany(
        """
        INSERT INTO facilities (code, name, type, region, city, lat, lng, bed_count, status, daily_demand_multiplier)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        FACILITIES,
    )

    cur.executemany(
        """
        INSERT INTO medicines (code, name, category, unit, unit_cost_usd, safety_stock_days, lead_time_days, is_critical)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        MEDICINES,
    )

    fac_rows = cur.execute("SELECT id, code, daily_demand_multiplier FROM facilities").fetchall()
    med_rows = cur.execute("SELECT id, code, safety_stock_days FROM medicines").fetchall()

    rng = random.Random(42)
    today = date.today()

    batches = []
    rates = []

    for f_idx, fac in enumerate(fac_rows):
        for m_idx, med in enumerate(med_rows):
            base_usage = rng.uniform(8.0, 38.0) * fac["daily_demand_multiplier"]
            trend = round(rng.uniform(-8.0, 18.0), 1)
            rates.append((fac["id"], med["id"], round(base_usage, 2), trend))

            # Create deliberate realistic scenarios:
            # 1) Critical stockout risk at some facilities
            if (f_idx + m_idx) % 11 == 0:
                days_cover = rng.uniform(1.5, 4.5)
                qty = max(12, int(base_usage * days_cover))
                exp_days = rng.randint(120, 360)
                incoming = rng.choice([0, 0, int(base_usage * 10)])
                eta = rng.randint(3, 8) if incoming > 0 else 0
            # 2) Near-expiry surplus at some facilities (great for Expiry Intelligence & Redistribution)
            elif (f_idx + m_idx) % 7 == 0:
                days_cover = rng.uniform(28.0, 52.0)
                qty = int(base_usage * days_cover)
                exp_days = rng.randint(12, 28)
                incoming = 0
                eta = 0
            # 3) Healthy / Surplus donor stock
            elif (f_idx + m_idx) % 3 == 0:
                days_cover = rng.uniform(24.0, 45.0)
                qty = int(base_usage * days_cover)
                exp_days = rng.randint(90, 320)
                incoming = 0
                eta = 0
            # 4) Normal / Moderate stock
            else:
                days_cover = rng.uniform(9.0, 22.0)
                qty = int(base_usage * days_cover)
                exp_days = rng.randint(45, 280)
                incoming = rng.choice([0, int(base_usage * 7)])
                eta = rng.randint(2, 6) if incoming > 0 else 0

            batch_num = f"BN-{2026}-{(f_idx + 1):02d}{(m_idx + 1):02d}"
            exp_date = (today + timedelta(days=exp_days)).isoformat()
            rec_date = (today - timedelta(days=rng.randint(15, 90))).isoformat()

            batches.append((fac["id"], med["id"], batch_num, qty, exp_date, rec_date, incoming, eta))

    cur.executemany(
        """
        INSERT INTO inventory_batches
        (facility_id, medicine_id, batch_number, quantity, expiry_date, received_date, incoming_qty, incoming_eta_days)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        batches,
    )

    cur.executemany(
        """
        INSERT INTO consumption_rates (facility_id, medicine_id, daily_avg_usage, trend_pct)
        VALUES (?, ?, ?, ?)
        """,
        rates,
    )

    conn.commit()
    conn.close()


if __name__ == "__main__":
    seed_database(force=True)
    print("Seeded MEDNEXUS SQLite database successfully.")
