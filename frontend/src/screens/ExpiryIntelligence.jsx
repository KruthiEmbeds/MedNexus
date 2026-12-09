import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Badge, ErrorState, KpiCard, LoadingState } from '../components/UI';

export default function ExpiryIntelligence() {
  const [alerts, setAlerts] = useState([]);
  const [totalWastage, setTotalWastage] = useState(0);
  const [maxDays, setMaxDays] = useState(90);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (days = maxDays) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getExpiry(days);
      setAlerts(res.alerts);
      setTotalWastage(res.total_potential_wastage_usd);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(maxDays);
  }, [maxDays]);

  if (loading) return <LoadingState label="Analyzing batch expiry horizons..." />;
  if (error) return <ErrorState message={error} onRetry={() => load(maxDays)} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard
          label="Expiring Batches"
          value={alerts.length}
          badge={`Within ${maxDays}d`}
          badgeVariant="warning"
          icon="schedule"
          accentColor="text-tertiary"
        />
        <KpiCard
          label="Potential Wastage Value"
          value={`$${totalWastage.toLocaleString()}`}
          badge="At Risk"
          badgeVariant="error"
          icon="payments"
          accentColor="text-error"
        />
        <KpiCard
          label="Urgent (<15d) Batches"
          value={alerts.filter((a) => a.days_to_expiry <= 15).length}
          badge="FEFO Priority"
          badgeVariant="error"
          icon="priority_high"
          accentColor="text-error"
        />
      </div>

      <div className="flex items-center gap-2">
        {[15, 30, 60, 90].map((d) => (
          <button
            key={d}
            onClick={() => setMaxDays(d)}
            className={`px-3 py-1.5 rounded-sm font-label text-[12px] font-semibold transition-colors duration-state-change ${
              maxDays === d
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-surface-container text-on-surface-variant border border-outline-variant hover:text-on-surface'
            }`}
          >
            Next {d} Days
          </button>
        ))}
      </div>

      <div className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <caption className="sr-only">Batches approaching expiry and potential wastage value</caption>
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Severity</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Batch</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Medicine</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Facility</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Days Left</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Wastage Units</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Wastage Value</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {alerts.map((a) => (
                <tr key={a.batch_id} className="hover:bg-surface-container-high transition-colors duration-state-change">
                  <td className="px-4 py-3">
                    <Badge variant={a.severity === 'CRITICAL' ? 'error' : a.severity === 'WARNING' ? 'warning' : 'status'}>
                      {a.severity}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-primary">{a.batch_number}</td>
                  <td className="px-4 py-3 font-body text-[14px] text-on-surface">{a.medicine_name}</td>
                  <td className="px-4 py-3 font-body text-[13px] text-on-surface-variant">{a.facility_name}</td>
                  <td className="px-4 py-3 font-mono text-[13px] text-warning text-right tabular-nums">{a.days_to_expiry}d</td>
                  <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                    {a.potential_wastage_units} {a.unit}
                  </td>
                  <td className="px-4 py-3 font-mono text-[13px] text-error text-right tabular-nums">
                    ${a.potential_wastage_usd.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-body text-[12px] text-secondary">{a.recommended_action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
