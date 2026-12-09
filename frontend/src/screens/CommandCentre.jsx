import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Badge, Button, ErrorState, KpiCard, LoadingState } from '../components/UI';

export default function CommandCentre({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState label="Aggregating network command telemetry..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { kpis, top_stockouts, top_expiries, top_transfers } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Connected Facilities"
          value={kpis.total_facilities}
          badge={`${kpis.online_facilities}/${kpis.total_facilities} Online`}
          badgeVariant="success"
          subtext="Regional hospitals, trauma & specialty hubs"
          icon="domain"
          accentColor="text-secondary"
        />
        <KpiCard
          label="Tracked Medicines"
          value={kpis.total_medicines}
          badge={`${kpis.total_units.toLocaleString()} units`}
          badgeVariant="status"
          subtext={`$${kpis.inventory_value_usd.toLocaleString()} total network value`}
          icon="medication"
          accentColor="text-primary"
        />
        <KpiCard
          label="Stockout Alerts"
          value={kpis.stockout_alerts}
          badge={`${kpis.critical_stockouts} Critical`}
          badgeVariant="error"
          subtext="Facilities below lead-time or 3d threshold"
          icon="warning"
          accentColor="text-error"
        />
        <KpiCard
          label="Expiry & Redistribution"
          value={kpis.redistribution_opportunities}
          badge={`${kpis.expiry_alerts_30d} Expiring <30d`}
          badgeVariant="warning"
          subtext={`$${kpis.potential_wastage_usd.toLocaleString()} at-risk value`}
          icon="swap_horiz"
          accentColor="text-tertiary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Critical Stockouts */}
        <section className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
          <header className="px-5 py-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                Critical Stockout Watchlist
              </h2>
              <p className="font-body text-[12px] text-on-surface-variant">
                Immediate depletion risks across network facilities
              </p>
            </div>
            <Button variant="tertiary" onClick={() => onNavigate('stockouts')}>
              View All
            </Button>
          </header>
          <div className="divide-y divide-outline-variant">
            {top_stockouts.map((item, idx) => (
              <div key={idx} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-container-high transition-colors duration-state-change">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] text-primary">{item.medicine_code}</span>
                    <span className="font-title text-[14px] font-semibold text-on-surface">{item.medicine_name}</span>
                  </div>
                  <p className="font-body text-[12px] text-on-surface-variant">{item.facility_name}</p>
                </div>
                <div className="text-right flex items-center gap-3">
                  <span className="font-mono text-[13px] text-error tabular-nums">{item.days_until_stockout}d left</span>
                  <Badge variant={item.risk_level === 'CRITICAL' ? 'error' : 'warning'}>{item.risk_level}</Badge>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Top Redistribution Opportunities */}
        <section className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
          <header className="px-5 py-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
            <div>
              <h2 className="font-headline text-[16px] font-semibold text-on-surface">
                Recommended Redistributions
              </h2>
              <p className="font-body text-[12px] text-on-surface-variant">
                AI-matched surplus transfers respecting safety stock
              </p>
            </div>
            <Button variant="tertiary" onClick={() => onNavigate('redistribution')}>
              Manage Transfers
            </Button>
          </header>
          <div className="divide-y divide-outline-variant">
            {top_transfers.map((tr) => (
              <div key={tr.transfer_code} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-container-high transition-colors duration-state-change">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] text-secondary">{tr.transfer_code}</span>
                    <span className="font-title text-[14px] font-semibold text-on-surface">
                      {tr.medicine_name} · {tr.recommended_qty} {tr.unit}
                    </span>
                  </div>
                  <p className="font-body text-[12px] text-on-surface-variant">
                    {tr.donor_name} → {tr.recipient_name} ({tr.distance_km} km)
                  </p>
                </div>
                <Badge variant={tr.priority === 'URGENT' ? 'error' : 'success'}>{tr.priority}</Badge>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Near-Expiry Batches */}
      <section className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
        <header className="px-5 py-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
          <div>
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">
              Near-Expiry Batches (&lt; 30 Days)
            </h2>
            <p className="font-body text-[12px] text-on-surface-variant">
              Batches requiring FEFO prioritization or inter-facility transfer
            </p>
          </div>
          <Button variant="tertiary" onClick={() => onNavigate('expiry')}>
            Expiry Intelligence
          </Button>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <caption className="sr-only">Near-expiry medicine batches within 30 days</caption>
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Batch</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Medicine</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Facility</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Days Left</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">At-Risk Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {top_expiries.map((exp) => (
                <tr key={exp.batch_id} className="hover:bg-surface-container-high transition-colors duration-state-change">
                  <td className="px-4 py-3 font-mono text-[13px] text-primary">{exp.batch_number}</td>
                  <td className="px-4 py-3 font-body text-[14px] text-on-surface">{exp.medicine_name}</td>
                  <td className="px-4 py-3 font-body text-[13px] text-on-surface-variant">{exp.facility_name}</td>
                  <td className="px-4 py-3 font-mono text-[13px] text-warning text-right tabular-nums">{exp.days_to_expiry}d</td>
                  <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                    ${exp.potential_wastage_usd.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
