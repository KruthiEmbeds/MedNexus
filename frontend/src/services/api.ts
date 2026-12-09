import type {
  AIDecisionBrief,
  ApprovedTransfer,
  CreatedProcurementOrder,
  DashboardData,
  ExpiryAlert,
  Facility,
  MedicineBatch,
  ProcurementOrder,
  SimulationResult,
  StockoutPrediction,
  TransferProposal,
} from '../types/domain';

const API_BASE = '/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export interface ApproveTransferPayload {
  transfer_code: string;
  medicine_id: number;
  donor_facility_id: number;
  recipient_facility_id: number;
  quantity: number;
  distance_km: number;
  eta_hours: number;
}

export interface CreatePOPayload {
  po_code: string;
  medicine_id: number;
  facility_id: number;
  quantity: number;
  total_cost_usd: number;
  lead_time_days: number;
}

export interface SimulationPayload {
  demand_multiplier: number;
  inventory_multiplier: number;
  lead_time_delta: number;
}

export const api = {
  getDashboard: () => request<DashboardData>('/dashboard'),
  getFacilities: () => request<{ facilities: Facility[] }>('/facilities'),
  getInventory: (search = '', category = 'ALL') => {
    const params = new URLSearchParams();
    const cleanSearch = search.trim().slice(0, 100);
    if (cleanSearch) params.set('search', cleanSearch);
    if (category && category !== 'ALL') params.set('category', category);
    const qs = params.toString();
    return request<{ items: MedicineBatch[] }>(`/inventory${qs ? `?${qs}` : ''}`);
  },
  getStockouts: () => request<{ predictions: StockoutPrediction[] }>('/stockouts'),
  getExpiry: (maxDays = 90) => request<{ alerts: ExpiryAlert[]; total_potential_wastage_usd: number }>(`/expiry?max_days=${maxDays}`),
  getRedistribution: () =>
    request<{ recommendations: TransferProposal[]; approved_orders: ApprovedTransfer[] }>('/redistribution'),
  approveRedistribution: (payload: ApproveTransferPayload) =>
    request<{ status: string; transfer_code: string }>('/redistribution/approve', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getProcurement: () =>
    request<{ recommendations: ProcurementOrder[]; created_orders: CreatedProcurementOrder[] }>('/procurement'),
  createProcurement: (payload: CreatePOPayload) =>
    request<{ status: string; po_code: string }>('/procurement/create', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  askAiDecision: (question = '') =>
    request<AIDecisionBrief>('/ai-decision', {
      method: 'POST',
      body: JSON.stringify({ question: question.trim().slice(0, 500) || null }),
    }),
  runSimulation: (payload: SimulationPayload) =>
    request<SimulationResult>('/simulation', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
