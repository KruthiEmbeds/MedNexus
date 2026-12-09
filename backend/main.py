import logging
from datetime import datetime
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from database import get_connection, init_db
from seed import seed_database
from intelligence import (
    _load_base_rows,
    compute_expiry_intelligence,
    compute_procurement_recommendations,
    compute_redistribution_recommendations,
    compute_stockout_predictions,
    generate_ai_brief,
)

logger = logging.getLogger("mednexus")
app = FastAPI(title="MEDNEXUS Intelligence API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    seed_database(force=False)


class SimulationRequest(BaseModel):
    demand_multiplier: float = Field(default=1.0, ge=0.1, le=5.0)
    inventory_multiplier: float = Field(default=1.0, ge=0.1, le=5.0)
    lead_time_delta: int = Field(default=0, ge=-10, le=30)


class AIDecisionRequest(BaseModel):
    question: Optional[str] = Field(default=None, max_length=500)


class ApproveTransferRequest(BaseModel):
    transfer_code: str = Field(min_length=2, max_length=32)
    medicine_id: int = Field(gt=0)
    donor_facility_id: int = Field(gt=0)
    recipient_facility_id: int = Field(gt=0)
    quantity: int = Field(gt=0)
    distance_km: float = Field(ge=0)
    eta_hours: float = Field(ge=0)


class CreatePORequest(BaseModel):
    po_code: str = Field(min_length=2, max_length=32)
    medicine_id: int = Field(gt=0)
    facility_id: int = Field(gt=0)
    quantity: int = Field(gt=0)
    total_cost_usd: float = Field(ge=0)
    lead_time_days: int = Field(gt=0)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "MEDNEXUS API", "timestamp": datetime.utcnow().isoformat()}


@app.get("/api/dashboard")
def get_dashboard():
    conn = get_connection()
    total_facilities = conn.execute("SELECT COUNT(*) FROM facilities").fetchone()[0]
    online_facilities = conn.execute("SELECT COUNT(*) FROM facilities WHERE status = 'ONLINE'").fetchone()[0]
    total_medicines = conn.execute("SELECT COUNT(*) FROM medicines").fetchone()[0]
    inv_value = conn.execute(
        """
        SELECT COALESCE(SUM(ib.quantity * m.unit_cost_usd), 0)
        FROM inventory_batches ib
        JOIN medicines m ON ib.medicine_id = m.id
        """
    ).fetchone()[0]
    total_units = conn.execute("SELECT COALESCE(SUM(quantity), 0) FROM inventory_batches").fetchone()[0]
    approved_transfers = conn.execute("SELECT COUNT(*) FROM redistribution_orders").fetchone()[0]
    conn.close()

    base_rows = _load_base_rows()
    stockouts = compute_stockout_predictions(rows=base_rows)
    expiries = compute_expiry_intelligence(max_days=30, rows=base_rows)
    transfers = compute_redistribution_recommendations(rows=base_rows)

    critical_alerts = [s for s in stockouts if s["risk_level"] in ("CRITICAL", "HIGH")]
    potential_wastage_usd = round(sum(e["potential_wastage_usd"] for e in expiries), 2)

    return {
        "kpis": {
            "total_facilities": total_facilities,
            "online_facilities": online_facilities,
            "total_medicines": total_medicines,
            "total_units": total_units,
            "inventory_value_usd": round(inv_value, 2),
            "stockout_alerts": len(critical_alerts),
            "critical_stockouts": len([s for s in stockouts if s["risk_level"] == "CRITICAL"]),
            "expiry_alerts_30d": len(expiries),
            "potential_wastage_usd": potential_wastage_usd,
            "redistribution_opportunities": len(transfers),
            "approved_transfers": approved_transfers,
        },
        "top_stockouts": critical_alerts[:6],
        "top_expiries": expiries[:5],
        "top_transfers": transfers[:5],
    }


@app.get("/api/facilities")
def get_facilities():
    conn = get_connection()
    rows = conn.execute(
        """
        SELECT
            f.*,
            COALESCE(SUM(ib.quantity), 0) AS total_units,
            COALESCE(ROUND(SUM(ib.quantity * m.unit_cost_usd), 2), 0) AS inventory_value_usd,
            COALESCE(ROUND(SUM(cr.daily_avg_usage), 1), 0) AS total_daily_demand
        FROM facilities f
        LEFT JOIN inventory_batches ib ON ib.facility_id = f.id
        LEFT JOIN medicines m ON ib.medicine_id = m.id
        LEFT JOIN consumption_rates cr ON cr.facility_id = f.id AND cr.medicine_id = m.id
        GROUP BY f.id
        ORDER BY f.code
        """
    ).fetchall()
    conn.close()

    stockouts = compute_stockout_predictions()
    alert_counts = {}
    for s in stockouts:
        if s["risk_level"] in ("CRITICAL", "HIGH"):
            alert_counts[s["facility_id"]] = alert_counts.get(s["facility_id"], 0) + 1

    result = []
    for r in rows:
        d = dict(r)
        d["critical_alerts"] = alert_counts.get(d["id"], 0)
        result.append(d)
    return {"facilities": result}


@app.get("/api/inventory")
def get_inventory(search: Optional[str] = None, category: Optional[str] = None):
    conn = get_connection()
    query = """
        SELECT
            ib.id AS batch_id,
            ib.batch_number,
            ib.quantity,
            ib.expiry_date,
            ib.received_date,
            ib.incoming_qty,
            ib.incoming_eta_days,
            f.code AS facility_code,
            f.name AS facility_name,
            f.region,
            m.code AS medicine_code,
            m.name AS medicine_name,
            m.category,
            m.unit,
            m.unit_cost_usd,
            m.is_critical,
            cr.daily_avg_usage
        FROM inventory_batches ib
        JOIN facilities f ON ib.facility_id = f.id
        JOIN medicines m ON ib.medicine_id = m.id
        JOIN consumption_rates cr ON cr.facility_id = f.id AND cr.medicine_id = m.id
        WHERE 1=1
    """
    params = []
    if search:
        query += " AND (LOWER(m.name) LIKE ? OR LOWER(m.code) LIKE ? OR LOWER(ib.batch_number) LIKE ? OR LOWER(f.name) LIKE ?)"
        s = f"%{search.lower()}%"
        params.extend([s, s, s, s])
    if category and category != "ALL":
        query += " AND m.category = ?"
        params.append(category)

    query += " ORDER BY ib.expiry_date ASC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return {"items": [dict(r) for r in rows]}


@app.get("/api/stockouts")
def get_stockouts():
    return {"predictions": compute_stockout_predictions()}


@app.get("/api/expiry")
def get_expiry(max_days: int = 90):
    alerts = compute_expiry_intelligence(max_days=max_days)
    total_wastage = round(sum(a["potential_wastage_usd"] for a in alerts), 2)
    return {"alerts": alerts, "total_potential_wastage_usd": total_wastage}


@app.get("/api/redistribution")
def get_redistribution():
    conn = get_connection()
    history = conn.execute(
        """
        SELECT ro.*, m.name AS medicine_name, m.unit,
               df.name AS donor_name, rf.name AS recipient_name
        FROM redistribution_orders ro
        JOIN medicines m ON ro.medicine_id = m.id
        JOIN facilities df ON ro.donor_facility_id = df.id
        JOIN facilities rf ON ro.recipient_facility_id = rf.id
        ORDER BY ro.id DESC
        """
    ).fetchall()
    conn.close()
    return {
        "recommendations": compute_redistribution_recommendations(),
        "approved_orders": [dict(h) for h in history],
    }


@app.post("/api/redistribution/approve")
def approve_redistribution(req: ApproveTransferRequest):
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO redistribution_orders
            (transfer_code, medicine_id, donor_facility_id, recipient_facility_id, quantity, distance_km, eta_hours, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'APPROVED', ?)
            """,
            (
                req.transfer_code,
                req.medicine_id,
                req.donor_facility_id,
                req.recipient_facility_id,
                req.quantity,
                req.distance_km,
                req.eta_hours,
                datetime.utcnow().isoformat(),
            ),
        )
        conn.execute(
            """
            UPDATE inventory_batches
            SET quantity = MAX(0, quantity - ?)
            WHERE facility_id = ? AND medicine_id = ?
            """,
            (req.quantity, req.donor_facility_id, req.medicine_id),
        )
        conn.execute(
            """
            UPDATE inventory_batches
            SET quantity = quantity + ?
            WHERE facility_id = ? AND medicine_id = ?
            """,
            (req.quantity, req.recipient_facility_id, req.medicine_id),
        )
        conn.commit()
    except Exception:
        conn.rollback()
        logger.exception("Failed to approve redistribution order %s", req.transfer_code)
        raise HTTPException(status_code=400, detail="Unable to approve redistribution order.")
    finally:
        conn.close()
    return {"status": "approved", "transfer_code": req.transfer_code}


@app.get("/api/procurement")
def get_procurement():
    conn = get_connection()
    pos = conn.execute(
        """
        SELECT po.*, m.name AS medicine_name, m.unit, f.name AS facility_name
        FROM procurement_orders po
        JOIN medicines m ON po.medicine_id = m.id
        JOIN facilities f ON po.facility_id = f.id
        ORDER BY po.id DESC
        """
    ).fetchall()
    conn.close()
    return {
        "recommendations": compute_procurement_recommendations(),
        "created_orders": [dict(p) for p in pos],
    }


@app.post("/api/procurement/create")
def create_procurement_order(req: CreatePORequest):
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO procurement_orders
            (po_code, medicine_id, facility_id, quantity, total_cost_usd, lead_time_days, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'SUBMITTED', ?)
            """,
            (
                req.po_code,
                req.medicine_id,
                req.facility_id,
                req.quantity,
                req.total_cost_usd,
                req.lead_time_days,
                datetime.utcnow().isoformat(),
            ),
        )
        conn.execute(
            """
            UPDATE inventory_batches
            SET incoming_qty = incoming_qty + ?, incoming_eta_days = ?
            WHERE facility_id = ? AND medicine_id = ?
            """,
            (req.quantity, req.lead_time_days, req.facility_id, req.medicine_id),
        )
        conn.commit()
    except Exception:
        conn.rollback()
        logger.exception("Failed to create purchase order %s", req.po_code)
        raise HTTPException(status_code=400, detail="Unable to create purchase order.")
    finally:
        conn.close()
    return {"status": "created", "po_code": req.po_code}


@app.post("/api/ai-decision")
def ai_decision(req: AIDecisionRequest):
    return generate_ai_brief(question=req.question)


@app.post("/api/simulation")
def run_simulation(req: SimulationRequest):
    base_rows = _load_base_rows()
    stockouts = compute_stockout_predictions(
        demand_multiplier=req.demand_multiplier,
        inventory_multiplier=req.inventory_multiplier,
        lead_time_delta=req.lead_time_delta,
        rows=base_rows,
    )
    transfers = compute_redistribution_recommendations(
        demand_multiplier=req.demand_multiplier,
        inventory_multiplier=req.inventory_multiplier,
        rows=base_rows,
    )
    procurements = compute_procurement_recommendations(
        demand_multiplier=req.demand_multiplier,
        inventory_multiplier=req.inventory_multiplier,
        lead_time_delta=req.lead_time_delta,
        rows=base_rows,
    )
    return {
        "parameters": req.model_dump(),
        "summary": {
            "critical_stockouts": len([s for s in stockouts if s["risk_level"] == "CRITICAL"]),
            "high_stockouts": len([s for s in stockouts if s["risk_level"] == "HIGH"]),
            "feasible_transfers": len(transfers),
            "immediate_pos": len([p for p in procurements if p["urgency"] == "IMMEDIATE"]),
            "total_po_cost_usd": round(sum(p["estimated_cost_usd"] for p in procurements), 2),
        },
        "top_stockouts": stockouts[:10],
        "top_transfers": transfers[:6],
    }
