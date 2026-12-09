import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Badge, ErrorState, LoadingState } from '../components/UI';

export default function StockoutPredictor() {
  const [predictions, setPredictions] = useState([]);
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getStockouts();
      setPredictions(res.predictions);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState label="Running deterministic stockout forecasting..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const filtered = riskFilter === 'ALL' ? predictions : predictions.filter((p) => p.risk_level === riskFilter);
  const badgeFor = (risk) => {
    if (risk === 'CRITICAL') return 'error';
    if (risk === 'HIGH') return 'warning';
    if (risk === 'MODERATE') return 'status';
    return 'success';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {['ALL', 'CRITICAL', 'HIGH', 'MODERATE', 'LOW'].map((r) => (
            <button
              key={r}
              onClick={() => setRiskFilter(r)}
              className={`px-3 py-1.5 rounded-sm font-label text-[12px] font-semibold transition-colors duration-state-change ${
                riskFilter === r
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container text-on-surface-variant border border-outline-variant hover:text-on-surface'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <span className="font-body text-[13px] text-on-surface-variant">
          {filtered.length} facility-medicine forecasts
        </span>
      </div>

      <div className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <caption className="sr-only">Stockout predictions and days remaining by facility and medicine</caption>
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Risk</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Medicine</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Facility</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Stock</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Daily Usage</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Days Left</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Forecast Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filtered.slice(0, 60).map((p, idx) => (
                <tr key={idx} className="hover:bg-surface-container-high transition-colors duration-state-change">
                  <td className="px-4 py-3">
                    <Badge variant={badgeFor(p.risk_level)}>{p.risk_level}</Badge>
                  </td>
                  <td className="px-4 py-3 font-body text-[14px] text-on-surface">
                    <span className="font-mono text-[12px] text-primary mr-2">{p.medicine_code}</span>
                    {p.medicine_name}
                  </td>
                  <td className="px-4 py-3 font-body text-[13px] text-on-surface-variant">{p.facility_name}</td>
                  <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                    {p.current_qty} {p.unit}
                  </td>
                  <td className="px-4 py-3 font-mono text-[13px] text-on-surface-variant text-right tabular-nums">
                    {p.daily_usage}/d
                  </td>
                  <td className={`px-4 py-3 font-mono text-[13px] text-right tabular-nums ${p.days_until_stockout <= 3 ? 'text-error font-semibold' : 'text-on-surface'}`}>
                    {p.days_until_stockout}d
                  </td>
                  <td className="px-4 py-3 font-body text-[12px] text-on-surface-variant">
                    {p.reasons.join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
