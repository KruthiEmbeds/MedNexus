import math
import os
from datetime import date, datetime
from typing import Any, Dict, List, Optional
from database import get_connection


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )
    return round(r * 2 * math.asin(math.sqrt(a)), 1)


def _load_base_rows() -> List[Dict[str, Any]]:
    conn = get_connection()
    rows = conn.execute(
        """
        SELECT
            ib.id AS batch_id,
            ib.batch_number,
            ib.quantity,
            ib.expiry_date,
            ib.received_date,
            ib.incoming_qty,
            ib.incoming_eta_days,
            f.id AS facility_id,
            f.code AS facility_code,
            f.name AS facility_name,
            f.type AS facility_type,
            f.region,
            f.city,
            f.lat,
            f.lng,
            f.bed_count,
            f.status AS facility_status,
            m.id AS medicine_id,
            m.code AS medicine_code,
            m.name AS medicine_name,
            m.category,
            m.unit,
            m.unit_cost_usd,
            m.safety_stock_days,
            m.lead_time_days,
            m.is_critical,
            cr.daily_avg_usage,
            cr.trend_pct
        FROM inventory_batches ib
        JOIN facilities f ON ib.facility_id = f.id
        JOIN medicines m ON ib.medicine_id = m.id
        JOIN consumption_rates cr ON cr.facility_id = f.id AND cr.medicine_id = m.id
        """
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def compute_stockout_predictions(
    demand_multiplier: float = 1.0,
    inventory_multiplier: float = 1.0,
    lead_time_delta: int = 0,
    rows: Optional[List[Dict[str, Any]]] = None,
) -> List[Dict[str, Any]]:
    if rows is None:
        rows = _load_base_rows()
    predictions = []

    for r in rows:
        adj_qty = max(0, int(round(r["quantity"] * inventory_multiplier)))
        adj_usage = max(0.1, round(r["daily_avg_usage"] * demand_multiplier, 2))
        adj_lead = max(1, r["lead_time_days"] + lead_time_delta)
        days_remaining = round(adj_qty / adj_usage, 1)

        reasons = []
        if days_remaining <= 3.0:
            risk = "CRITICAL"
            reasons.append(f"Only {days_remaining} days of supply left (< 3d threshold)")
        elif days_remaining <= adj_lead:
            risk = "HIGH"
            reasons.append(f"Supply ({days_remaining}d) is below supplier lead time ({adj_lead}d)")
        elif days_remaining <= r["safety_stock_days"]:
            risk = "MODERATE"
            reasons.append(f"Below safety stock target ({r['safety_stock_days']}d)")
        else:
            risk = "LOW"
            reasons.append("Adequate coverage above safety stock")

        if r["trend_pct"] > 8.0:
            reasons.append(f"Demand surging (+{r['trend_pct']}% 14d trend)")
        if r["incoming_qty"] > 0:
            reasons.append(f"Incoming {r['incoming_qty']} {r['unit']} in {r['incoming_eta_days']}d")
        elif risk in ("CRITICAL", "HIGH"):
            reasons.append("No incoming replenishment scheduled")

        predictions.append(
            {
                "facility_id": r["facility_id"],
                "facility_code": r["facility_code"],
                "facility_name": r["facility_name"],
                "region": r["region"],
                "medicine_id": r["medicine_id"],
                "medicine_code": r["medicine_code"],
                "medicine_name": r["medicine_name"],
                "category": r["category"],
                "unit": r["unit"],
                "is_critical": bool(r["is_critical"]),
                "current_qty": adj_qty,
                "daily_usage": adj_usage,
                "trend_pct": r["trend_pct"],
                "days_until_stockout": days_remaining,
                "lead_time_days": adj_lead,
                "safety_stock_days": r["safety_stock_days"],
                "incoming_qty": r["incoming_qty"],
                "incoming_eta_days": r["incoming_eta_days"],
                "risk_level": risk,
                "reasons": reasons,
            }
        )

    risk_order = {"CRITICAL": 0, "HIGH": 1, "MODERATE": 2, "LOW": 3}
    predictions.sort(key=lambda x: (risk_order[x["risk_level"]], x["days_until_stockout"]))
    return predictions


def compute_expiry_intelligence(
    max_days: int = 90,
    rows: Optional[List[Dict[str, Any]]] = None,
) -> List[Dict[str, Any]]:
    if rows is None:
        rows = _load_base_rows()
    today = date.today()
    alerts = []

    for r in rows:
        exp_date = date.fromisoformat(r["expiry_date"])
        days_to_expiry = (exp_date - today).days
        if days_to_expiry > max_days:
            continue

        expected_consumed = int(round(r["daily_avg_usage"] * max(0, days_to_expiry)))
        potential_wastage_units = max(0, r["quantity"] - expected_consumed)
        potential_wastage_usd = round(potential_wastage_units * r["unit_cost_usd"], 2)

        if days_to_expiry <= 15:
            severity = "CRITICAL"
            action = "Urgent Redistribution or Emergency Dispense"
        elif days_to_expiry <= 30:
            severity = "WARNING"
            action = "Prioritize FEFO & Transfer Surplus"
        else:
            severity = "WATCH"
            action = "Monitor Consumption & Tag FEFO"

        alerts.append(
            {
                "batch_id": r["batch_id"],
                "batch_number": r["batch_number"],
                "facility_id": r["facility_id"],
                "facility_code": r["facility_code"],
                "facility_name": r["facility_name"],
                "medicine_id": r["medicine_id"],
                "medicine_code": r["medicine_code"],
                "medicine_name": r["medicine_name"],
                "unit": r["unit"],
                "quantity": r["quantity"],
                "expiry_date": r["expiry_date"],
                "days_to_expiry": days_to_expiry,
                "daily_usage": r["daily_avg_usage"],
                "potential_wastage_units": potential_wastage_units,
                "potential_wastage_usd": potential_wastage_usd,
                "severity": severity,
                "recommended_action": action,
            }
        )

    alerts.sort(key=lambda x: (x["days_to_expiry"], -x["potential_wastage_usd"]))
    return alerts


def compute_redistribution_recommendations(
    demand_multiplier: float = 1.0,
    inventory_multiplier: float = 1.0,
    rows: Optional[List[Dict[str, Any]]] = None,
) -> List[Dict[str, Any]]:
    if rows is None:
        rows = _load_base_rows()
    today = date.today()

    by_med: Dict[int, List[Dict[str, Any]]] = {}
    for r in rows:
        by_med.setdefault(r["medicine_id"], []).append(r)

    recommendations = []
    idx = 1

    for med_id, items in by_med.items():
        donors = []
        recipients = []

        for r in items:
            adj_qty = max(0, int(round(r["quantity"] * inventory_multiplier)))
            adj_usage = max(0.1, round(r["daily_avg_usage"] * demand_multiplier, 2))
            safety_qty = int(math.ceil(adj_usage * r["safety_stock_days"]))
            days_cover = round(adj_qty / adj_usage, 1)
            exp_days = (date.fromisoformat(r["expiry_date"]) - today).days

            if adj_qty > safety_qty + int(adj_usage * 4):
                surplus = adj_qty - safety_qty
                donors.append({**r, "surplus": surplus, "days_cover": days_cover, "exp_days": exp_days})
            elif days_cover < r["safety_stock_days"] and r["incoming_qty"] == 0:
                deficit = max(1, safety_qty - adj_qty)
                recipients.append({**r, "deficit": deficit, "days_cover": days_cover})

        recipients.sort(key=lambda x: x["days_cover"])
        donors.sort(key=lambda x: (x["exp_days"], -x["surplus"]))

        for rec in recipients:
            if rec["deficit"] <= 0:
                continue
            best_donor = None
            best_score = float("inf")
            best_dist = 0.0

            for don in donors:
                if don["surplus"] <= 10 or don["facility_id"] == rec["facility_id"]:
                    continue
                dist = haversine_km(don["lat"], don["lng"], rec["lat"], rec["lng"])
                if dist > 160.0:
                    continue
                # Prefer closer donors and near-expiry donors
                score = dist - (30.0 if don["exp_days"] <= 35 else 0.0)
                if score < best_score:
                    best_score = score
                    best_donor = don
                    best_dist = dist

            if best_donor:
                transfer_qty = min(rec["deficit"], best_donor["surplus"])
                if transfer_qty >= 10:
                    eta_hours = round(max(0.5, best_dist / 48.0 + 0.3), 1)
                    recommendations.append(
                        {
                            "transfer_code": f"TR-{8840 + idx}",
                            "medicine_id": med_id,
                            "medicine_code": rec["medicine_code"],
                            "medicine_name": rec["medicine_name"],
                            "unit": rec["unit"],
                            "donor_facility_id": best_donor["facility_id"],
                            "donor_code": best_donor["facility_code"],
                            "donor_name": best_donor["facility_name"],
                            "donor_days_cover": best_donor["days_cover"],
                            "recipient_facility_id": rec["facility_id"],
                            "recipient_code": rec["facility_code"],
                            "recipient_name": rec["facility_name"],
                            "recipient_days_cover": rec["days_cover"],
                            "recommended_qty": transfer_qty,
                            "distance_km": best_dist,
                            "eta_hours": eta_hours,
                            "savings_usd": round(transfer_qty * rec["unit_cost_usd"], 2),
                            "priority": "URGENT" if rec["days_cover"] <= 4.0 else "RECOMMENDED",
                        }
                    )
                    best_donor["surplus"] -= transfer_qty
                    rec["deficit"] -= transfer_qty
                    idx += 1

    recommendations.sort(key=lambda x: (0 if x["priority"] == "URGENT" else 1, x["recipient_days_cover"]))
    return recommendations


def compute_procurement_recommendations(
    demand_multiplier: float = 1.0,
    inventory_multiplier: float = 1.0,
    lead_time_delta: int = 0,
    rows: Optional[List[Dict[str, Any]]] = None,
) -> List[Dict[str, Any]]:
    if rows is None:
        rows = _load_base_rows()
    orders = []
    idx = 1

    for r in rows:
        adj_qty = max(0, int(round(r["quantity"] * inventory_multiplier)))
        adj_usage = max(0.1, round(r["daily_avg_usage"] * demand_multiplier, 2))
        adj_lead = max(1, r["lead_time_days"] + lead_time_delta)

        reorder_point = int(math.ceil(adj_usage * (r["safety_stock_days"] + adj_lead)))
        net_position = adj_qty + r["incoming_qty"]

        if net_position < reorder_point:
            target_stock = int(math.ceil(adj_usage * (r["safety_stock_days"] + adj_lead + 14)))
            order_qty = max(20, target_stock - net_position)
            est_cost = round(order_qty * r["unit_cost_usd"], 2)
            urgency = "IMMEDIATE" if adj_qty / adj_usage <= adj_lead else "PLANNED"

            orders.append(
                {
                    "po_code": f"PO-{5020 + idx}",
                    "facility_id": r["facility_id"],
                    "facility_code": r["facility_code"],
                    "facility_name": r["facility_name"],
                    "medicine_id": r["medicine_id"],
                    "medicine_code": r["medicine_code"],
                    "medicine_name": r["medicine_name"],
                    "unit": r["unit"],
                    "current_qty": adj_qty,
                    "incoming_qty": r["incoming_qty"],
                    "reorder_point": reorder_point,
                    "recommended_order_qty": order_qty,
                    "estimated_cost_usd": est_cost,
                    "lead_time_days": adj_lead,
                    "urgency": urgency,
                }
            )
            idx += 1

    orders.sort(key=lambda x: (0 if x["urgency"] == "IMMEDIATE" else 1, -x["estimated_cost_usd"]))
    return orders


def generate_ai_brief(question: Optional[str] = None) -> Dict[str, Any]:
    base_rows = _load_base_rows()
    stockouts = compute_stockout_predictions(rows=base_rows)
    expiries = compute_expiry_intelligence(max_days=30, rows=base_rows)
    transfers = compute_redistribution_recommendations(rows=base_rows)
    procurements = compute_procurement_recommendations(rows=base_rows)

    crit_stockouts = [s for s in stockouts if s["risk_level"] == "CRITICAL"]
    high_stockouts = [s for s in stockouts if s["risk_level"] == "HIGH"]
    total_wastage_usd = round(sum(e["potential_wastage_usd"] for e in expiries), 2)
    top_transfers = transfers[:5]
    top_procurements = procurements[:5]

    context_summary = {
        "critical_stockouts_count": len(crit_stockouts),
        "high_stockouts_count": len(high_stockouts),
        "top_critical_stockouts": [
            f"{s['medicine_name']} at {s['facility_name']} ({s['days_until_stockout']}d left)"
            for s in crit_stockouts[:4]
        ],
        "expiring_30d_batches": len(expiries),
        "potential_wastage_usd": total_wastage_usd,
        "feasible_transfers": len(transfers),
        "top_transfers": [
            f"{t['transfer_code']}: {t['recommended_qty']} {t['unit']} {t['medicine_name']} from {t['donor_name']} -> {t['recipient_name']} ({t['distance_km']} km)"
            for t in top_transfers
        ],
        "immediate_pos": len([p for p in procurements if p["urgency"] == "IMMEDIATE"]),
    }

    gemini_key = os.environ.get("GEMINI_API_KEY")
    ai_narrative = None
    ai_source = "deterministic-engine"

    if gemini_key:
        try:
            from google import genai

            client = genai.Client(api_key=gemini_key)
            prompt = (
                "You are MEDNEXUS Clinical Supply AI. Explain the following verified backend metrics "
                "concisely in 3-4 clinical bullet points. Never invent numbers not present in the JSON.\n"
                f"Metrics: {context_summary}\n"
                f"User Question: {question or 'Provide an executive operational briefing.'}"
            )
            resp = client.models.generate_content(model="gemini-2.5-flash", contents=prompt)
            if resp and resp.text:
                ai_narrative = resp.text
                ai_source = "gemini-2.5-flash"
        except Exception:
            ai_narrative = None

    if not ai_narrative:
        lines = [
            f"• **Critical Stockout Exposure:** {len(crit_stockouts)} critical (<3d) and {len(high_stockouts)} high-risk facility-medicine pairs detected.",
            f"• **Expiry Wastage Risk:** {len(expiries)} batches expire within 30 days, representing ${total_wastage_usd:,.2f} in potential wastage.",
            f"• **Redistribution Opportunity:** {len(transfers)} feasible inter-facility transfers identified to balance surplus against immediate deficits.",
            f"• **Procurement Action:** {context_summary['immediate_pos']} immediate purchase orders recommended to cover supplier lead-time gaps.",
        ]
        if question:
            lines.append(f"• **Query Response ({question}):** Prioritize executing {top_transfers[0]['transfer_code'] if top_transfers else 'pending'} and reviewing critical stockouts first.")
        ai_narrative = "\n".join(lines)

    return {
        "source": ai_source,
        "summary": context_summary,
        "narrative": ai_narrative,
        "top_transfers": top_transfers,
        "top_procurements": top_procurements,
        "top_stockouts": crit_stockouts[:5],
    }
