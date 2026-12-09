const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getDashboard: () => request('/dashboard'),
  getFacilities: () => request('/facilities'),
  getInventory: (search = '', category = 'ALL') => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category && category !== 'ALL') params.set('category', category);
    const qs = params.toString();
    return request(`/inventory${qs ? `?${qs}` : ''}`);
  },
  getStockouts: () => request('/stockouts'),
  getExpiry: (maxDays = 90) => request(`/expiry?max_days=${maxDays}`),
  getRedistribution: () => request('/redistribution'),
  approveRedistribution: (payload) =>
    request('/redistribution/approve', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getProcurement: () => request('/procurement'),
  createProcurement: (payload) =>
    request('/procurement/create', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  askAiDecision: (question = '') =>
    request('/ai-decision', {
      method: 'POST',
      body: JSON.stringify({ question: question || null }),
    }),
  runSimulation: (payload) =>
    request('/simulation', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
