import os
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import database
from fastapi import HTTPException
from fastapi.testclient import TestClient
from seed import seed_database
from intelligence import (
    compute_expiry_intelligence,
    compute_procurement_recommendations,
    compute_redistribution_recommendations,
    compute_stockout_predictions,
    generate_ai_brief,
    haversine_km,
)
from main import (
    app,
    SimulationRequest,
    ApproveTransferRequest,
    CreatePORequest,
    approve_redistribution,
    create_procurement_order,
    get_dashboard,
    get_expiry,
    get_facilities,
    get_inventory,
    get_procurement,
    get_redistribution,
    get_stockouts,
    health_check,
    run_simulation,
)
from pydantic import ValidationError


class TestMedNexusIntelligence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        seed_database(force=True)

    def test_stockout_prediction_math_and_risk_levels(self):
        preds = compute_stockout_predictions()
        self.assertGreater(len(preds), 200)
        for p in preds:
            expected_days = round(p["current_qty"] / p["daily_usage"], 1)
            self.assertAlmostEqual(p["days_until_stockout"], expected_days, places=1)
            if p["days_until_stockout"] <= 3.0:
                self.assertEqual(p["risk_level"], "CRITICAL")

    def test_expiry_intelligence_wastage_calculation(self):
        alerts = compute_expiry_intelligence(max_days=30)
        self.assertGreater(len(alerts), 0)
        for a in alerts:
            self.assertLessEqual(a["days_to_expiry"], 30)
            self.assertGreaterEqual(a["potential_wastage_units"], 0)
            self.assertGreaterEqual(a["potential_wastage_usd"], 0.0)

    def test_redistribution_respects_donor_safety_stock(self):
        recs = compute_redistribution_recommendations()
        self.assertGreater(len(recs), 0)
        for r in recs:
            self.assertNotEqual(r["donor_facility_id"], r["recipient_facility_id"])
            self.assertGreaterEqual(r["recommended_qty"], 10)
            self.assertGreater(r["donor_days_cover"], r["recipient_days_cover"])
            self.assertLessEqual(r["distance_km"], 160.0)

    def test_procurement_accounts_for_incoming_and_reorder_point(self):
        pos = compute_procurement_recommendations()
        self.assertGreater(len(pos), 0)
        for po in pos:
            net = po["current_qty"] + po["incoming_qty"]
            self.assertLess(net, po["reorder_point"])
            self.assertGreaterEqual(po["recommended_order_qty"], 20)

    def test_simulation_recalculation(self):
        base = run_simulation(SimulationRequest(demand_multiplier=1.0, inventory_multiplier=1.0, lead_time_delta=0))
        stress = run_simulation(SimulationRequest(demand_multiplier=2.0, inventory_multiplier=0.5, lead_time_delta=5))
        self.assertGreater(stress["summary"]["critical_stockouts"], base["summary"]["critical_stockouts"])

    def test_ai_brief_grounded(self):
        brief = generate_ai_brief("What is urgent?")
        self.assertIn("summary", brief)
        self.assertIn("narrative", brief)
        self.assertNotEqual(brief["narrative"].strip(), "")

    def test_input_validation_rejects_invalid_values(self):
        with self.assertRaises(ValidationError):
            SimulationRequest(demand_multiplier=-1.0)
        with self.assertRaises(ValidationError):
            ApproveTransferRequest(
                transfer_code="TR-1",
                medicine_id=0,
                donor_facility_id=1,
                recipient_facility_id=2,
                quantity=-5,
                distance_km=10.0,
                eta_hours=1.0,
            )
        with self.assertRaises(ValidationError):
            CreatePORequest(
                po_code="PO-1",
                medicine_id=1,
                facility_id=1,
                quantity=0,
                total_cost_usd=100.0,
                lead_time_days=5,
            )

    def test_haversine_distance(self):
        self.assertEqual(haversine_km(42.3601, -71.0589, 42.3601, -71.0589), 0.0)
        self.assertGreater(haversine_km(42.3601, -71.0589, 42.2626, -71.8023), 50.0)

    def test_dashboard_aggregation(self):
        d = get_dashboard()
        self.assertEqual(d["kpis"]["total_facilities"], 18)
        self.assertEqual(d["kpis"]["total_medicines"], 14)

    def test_redistribution_and_procurement_persistence_isolated_db(self):
        orig_db = database.DB_PATH
        with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as tmp:
            tmp_path = Path(tmp.name)
        try:
            database.DB_PATH = tmp_path
            seed_database(force=True)

            # 1. Approve redistribution & verify persistence
            res = approve_redistribution(
                ApproveTransferRequest(
                    transfer_code="TR-TEST-01",
                    medicine_id=1,
                    donor_facility_id=1,
                    recipient_facility_id=2,
                    quantity=15,
                    distance_km=12.5,
                    eta_hours=0.6,
                )
            )
            self.assertEqual(res["status"], "approved")

            # Duplicate transfer_code should fail safely without exposing SQLite internals
            with self.assertRaises(HTTPException) as ctx:
                approve_redistribution(
                    ApproveTransferRequest(
                        transfer_code="TR-TEST-01",
                        medicine_id=1,
                        donor_facility_id=1,
                        recipient_facility_id=2,
                        quantity=15,
                        distance_km=12.5,
                        eta_hours=0.6,
                    )
                )
            self.assertEqual(ctx.exception.status_code, 400)
            self.assertEqual(ctx.exception.detail, "Unable to approve redistribution order.")

            # 2. Create PO & verify persistence
            po_res = create_procurement_order(
                CreatePORequest(
                    po_code="PO-TEST-01",
                    medicine_id=1,
                    facility_id=2,
                    quantity=50,
                    total_cost_usd=1425.0,
                    lead_time_days=7,
                )
            )
            self.assertEqual(po_res["status"], "created")

            # Duplicate po_code should fail safely
            with self.assertRaises(HTTPException) as po_ctx:
                create_procurement_order(
                    CreatePORequest(
                        po_code="PO-TEST-01",
                        medicine_id=1,
                        facility_id=2,
                        quantity=50,
                        total_cost_usd=1425.0,
                        lead_time_days=7,
                    )
                )
            self.assertEqual(po_ctx.exception.status_code, 400)
            self.assertEqual(po_ctx.exception.detail, "Unable to create purchase order.")
        finally:
            database.DB_PATH = orig_db
            if tmp_path.exists():
                os.unlink(tmp_path)

    def test_all_api_endpoints_and_filters(self):
        self.assertEqual(health_check()["status"], "ok")
        self.assertEqual(len(get_facilities()["facilities"]), 18)
        self.assertGreater(len(get_inventory(search="Meropenem")["items"]), 0)
        self.assertGreater(len(get_inventory(category="Antibiotic")["items"]), 0)
        self.assertGreater(len(get_stockouts()["predictions"]), 200)
        self.assertGreater(len(get_expiry(max_days=90)["alerts"]), 0)
        self.assertGreater(len(get_redistribution()["recommendations"]), 0)
        self.assertGreater(len(get_procurement()["recommendations"]), 0)

    def test_http_integration_with_testclient_and_isolated_db(self):
        orig_db = database.DB_PATH
        with tempfile.NamedTemporaryFile(suffix=".db", delete=False) as tmp:
            tmp_path = Path(tmp.name)
        try:
            database.DB_PATH = tmp_path
            seed_database(force=True)
            client = TestClient(app)

            for path in ["/api/health", "/api/dashboard", "/api/facilities", "/api/inventory", "/api/stockouts", "/api/expiry", "/api/redistribution", "/api/procurement"]:
                resp = client.get(path)
                self.assertEqual(resp.status_code, 200, f"GET {path} failed")

            # Invalid body -> 422 Unprocessable Entity
            bad_sim = client.post("/api/simulation", json={"demand_multiplier": -2.0})
            self.assertEqual(bad_sim.status_code, 422)

            # Valid approval & persistence across requests
            recs = client.get("/api/redistribution").json()["recommendations"]
            tr = recs[0]
            app_resp = client.post(
                "/api/redistribution/approve",
                json={
                    "transfer_code": tr["transfer_code"],
                    "medicine_id": tr["medicine_id"],
                    "donor_facility_id": tr["donor_facility_id"],
                    "recipient_facility_id": tr["recipient_facility_id"],
                    "quantity": tr["recommended_qty"],
                    "distance_km": tr["distance_km"],
                    "eta_hours": tr["eta_hours"],
                },
            )
            self.assertEqual(app_resp.status_code, 200)
            history = client.get("/api/redistribution").json()["approved_orders"]
            self.assertTrue(any(o["transfer_code"] == tr["transfer_code"] for o in history))
        finally:
            database.DB_PATH = orig_db
            if tmp_path.exists():
                os.unlink(tmp_path)


if __name__ == "__main__":
    unittest.main()
