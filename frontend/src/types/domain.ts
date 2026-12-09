export type RiskLevel = 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
export type ExpirySeverity = 'CRITICAL' | 'WARNING' | 'WATCH';
export type TransferPriority = 'URGENT' | 'RECOMMENDED';
export type ProcurementUrgency = 'IMMEDIATE' | 'PLANNED';
export type FacilityStatus = 'ONLINE' | 'DEGRADED';

export interface Facility {
  id: number;
  code: string;
  name: string;
  type: string;
  region: string;
  city: string;
  lat: number;
  lng: number;
  bed_count: number;
  status: FacilityStatus;
  daily_demand_multiplier: number;
  total_units: number;
  inventory_value_usd: number;
  total_daily_demand: number;
  critical_alerts: number;
}

export interface MedicineBatch {
  batch_id: number;
  batch_number: string;
  quantity: number;
  expiry_date: string;
  received_date: string;
  incoming_qty: number;
  incoming_eta_days: number;
  facility_code: string;
  facility_name: string;
  region: string;
  medicine_code: string;
  medicine_name: string;
  category: string;
  unit: string;
  unit_cost_usd: number;
  is_critical: number | boolean;
  daily_avg_usage: number;
}

export interface ConsumptionRecord {
  facility_id: number;
  medicine_id: number;
  daily_avg_usage: number;
  trend_pct: number;
}

export interface StockoutPrediction {
  facility_id: number;
  facility_code: string;
  facility_name: string;
  region: string;
  medicine_id: number;
  medicine_code: string;
  medicine_name: string;
  category: string;
  unit: string;
  is_critical: boolean;
  current_qty: number;
  daily_usage: number;
  trend_pct: number;
  days_until_stockout: number;
  lead_time_days: number;
  safety_stock_days: number;
  incoming_qty: number;
  incoming_eta_days: number;
  risk_level: RiskLevel;
  reasons: string[];
}

export interface ExpiryAlert {
  batch_id: number;
  batch_number: string;
  facility_id: number;
  facility_code: string;
  facility_name: string;
  medicine_id: number;
  medicine_code: string;
  medicine_name: string;
  unit: string;
  quantity: number;
  expiry_date: string;
  days_to_expiry: number;
  daily_usage: number;
  potential_wastage_units: number;
  potential_wastage_usd: number;
  severity: ExpirySeverity;
  recommended_action: string;
}

export interface TransferProposal {
  transfer_code: string;
  medicine_id: number;
  medicine_code: string;
  medicine_name: string;
  unit: string;
  donor_facility_id: number;
  donor_code: string;
  donor_name: string;
  donor_days_cover: number;
  recipient_facility_id: number;
  recipient_code: string;
  recipient_name: string;
  recipient_days_cover: number;
  recommended_qty: number;
  distance_km: number;
  eta_hours: number;
  savings_usd: number;
  priority: TransferPriority;
}

export interface ApprovedTransfer {
  id: number;
  transfer_code: string;
  medicine_name: string;
  unit: string;
  donor_name: string;
  recipient_name: string;
  quantity: number;
  distance_km: number;
  eta_hours: number;
  status: string;
  created_at: string;
}

export interface ProcurementOrder {
  po_code: string;
  facility_id: number;
  facility_code: string;
  facility_name: string;
  medicine_id: number;
  medicine_code: string;
  medicine_name: string;
  unit: string;
  current_qty: number;
  incoming_qty: number;
  reorder_point: number;
  recommended_order_qty: number;
  estimated_cost_usd: number;
  lead_time_days: number;
  urgency: ProcurementUrgency;
}

export interface CreatedProcurementOrder {
  id: number;
  po_code: string;
  medicine_name: string;
  unit: string;
  facility_name: string;
  quantity: number;
  total_cost_usd: number;
  status: string;
  created_at: string;
}

export interface AIDecisionBrief {
  source: string;
  summary: {
    critical_stockouts_count: number;
    high_stockouts_count: number;
    top_critical_stockouts: string[];
    expiring_30d_batches: number;
    potential_wastage_usd: number;
    feasible_transfers: number;
    top_transfers: string[];
    immediate_pos: number;
  };
  narrative: string;
  top_transfers: TransferProposal[];
  top_procurements: ProcurementOrder[];
  top_stockouts: StockoutPrediction[];
}

export interface DashboardKPIs {
  total_facilities: number;
  online_facilities: number;
  total_medicines: number;
  total_units: number;
  inventory_value_usd: number;
  stockout_alerts: number;
  critical_stockouts: number;
  expiry_alerts_30d: number;
  potential_wastage_usd: number;
  redistribution_opportunities: number;
  approved_transfers: number;
}

export interface DashboardData {
  kpis: DashboardKPIs;
  top_stockouts: StockoutPrediction[];
  top_expiries: ExpiryAlert[];
  top_transfers: TransferProposal[];
}

export interface SimulationResult {
  parameters: {
    demand_multiplier: number;
    inventory_multiplier: number;
    lead_time_delta: number;
  };
  summary: {
    critical_stockouts: number;
    high_stockouts: number;
    feasible_transfers: number;
    immediate_pos: number;
    total_po_cost_usd: number;
  };
  top_stockouts: StockoutPrediction[];
  top_transfers: TransferProposal[];
}
