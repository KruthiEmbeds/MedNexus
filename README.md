# MEDNEXUS — AI-Powered Medicine Supply Intelligence Network

MEDNEXUS is an enterprise clinical supply chain intelligence platform designed for hospital network directors, pharmacy operations leads, and clinical procurement teams. It monitors multi-facility medicine inventories, forecasts stockouts, detects near-expiry wastage risks, recommends constraint-aware inter-facility redistributions, optimizes procurement, and supports network-wide what-if simulations.

## Features
1. **Command Centre:** Live network KPIs, critical stockout watchlist, recommended redistributions, and near-expiry alerts.
2. **Facility Network:** 18 simulated healthcare facilities with regional filtering, bed counts, stock units, and daily demand.
3. **Inventory Intelligence:** Medicine-wise and batch-level stock tracking with expiry dates, incoming shipments, and category/search filters.
4. **Stockout Predictor:** Deterministic consumption forecasting, days-until-stockout estimation, risk classification (`CRITICAL`, `HIGH`, `MODERATE`, `LOW`), and rationale.
5. **Expiry Intelligence:** Batch expiry horizon analysis (`15d`/`30d`/`60d`/`90d`), potential wastage in units and USD, and FEFO/transfer recommendations.
6. **Smart Redistribution:** Donor-recipient matching respecting donor safety stock, expiry priority, and haversine distance/ETA, with live transfer approval persistence.
7. **Procurement Intelligence:** Reorder-point and order-quantity calculation accounting for lead time, safety stock, and incoming stock, with PO generation persistence.
8. **AI Decision Centre:** Grounded executive intelligence brief and Q&A backed by verified backend calculations (supports Gemini API via `GEMINI_API_KEY` with deterministic fallback).
9. **Simulation Lab:** Interactive what-if sliders for demand multiplier, inventory multiplier, and supplier lead-time delta.

## Technology Stack
- **Frontend:** React 18, Vite, Tailwind CSS
- **Backend:** Python 3.12, FastAPI, Uvicorn, Pydantic
- **Database:** SQLite (`mednexus.db`, auto-seeded on startup)
- **AI Integration:** Google GenAI SDK (`google-genai`), called securely from the backend

## Architecture
- `backend/database.py`: SQLite schema and connection management.
- `backend/seed.py`: Deterministic seeder for 18 facilities, 14 medicines, and 252 inventory batches.
- `backend/intelligence.py`: Deterministic forecasting, expiry, redistribution, procurement, and AI brief engines.
- `backend/main.py`: FastAPI REST API with CORS and Pydantic input validation.
- `backend/tests/test_mednexus.py`: Unit test suite for intelligence logic and validation.
- `frontend/src/`: React SPA implementing the 9 MEDNEXUS screens.

## Installation & Local Execution

### 1. Backend
```bash
cd backend
python -m pip install -r requirements.txt
# Optional: set GEMINI_API_KEY for Gemini-powered narrative explanations
uvicorn main:app --host 127.0.0.1 --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Run Tests
```bash
cd backend
python -m unittest discover -s tests -v
```

## Simulated Data Disclaimer
All facilities, medicine inventories, batch numbers, consumption rates, and financial figures in MEDNEXUS are **simulated** for demonstration and Prompt Wars evaluation purposes.
