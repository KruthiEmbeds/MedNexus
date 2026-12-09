import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import type { DashboardData, ExpiryAlert } from '../../types/domain';
import { Badge, Button, DataTable, ErrorBanner, KpiCard, SkeletonLoader, type TableColumn } from '../../components/ui/Primitives';

const EXPIRY_COLUMNS: TableColumn<ExpiryAlert>[] = [
  {
    key: 'batch',
    label: 'Batch',
    render: (exp) => <span className="font-mono text-[13px] text-primary">{exp.batch_number}</span>,
  },
  {
    key: 'medicine',
    label: 'Medicine',
    render: (exp) => <span className="font-body text-[14px] text-on-surface">{exp.medicine_name}</span>,
  },
  {
    key: 'facility',
    label: 'Facility',
    render: (exp) => <span className="font-body text-[13px] text-on-surface-variant">{exp.facility_name}</span>,
  },
  {
    key: 'days',
    label: 'Days Left',
    align: 'right',
    render: (exp) => <span className="font-mono text-[13px] text-warning tabular-nums">{exp.days_to_expiry}d</span>,
  },
  {
    key: 'value',
    label: 'At-Risk Value',
    align: 'right',
    render: (exp) => (
      <span className="font-mono text-[13px] text-on-surface tabular-nums">
        ${exp.potential_wastage_usd.toLocaleString()}
      </span>
    ),
  },
];

export default function CommandCentreView({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <SkeletonLoader rows={6} label="Aggregating network command telemetry..." />;
  if (error || !data) return <ErrorBanner message={error || 'No data'} onRetry={load} />;

  const { kpis, top_stockouts, top_expiries, top_transfers } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Connected Facilities"
          value={kpis.total_facilities}
          badge={`${kpis.online_facilities}/${kpis.total_facilities} Online`}
          badgeVariant="success"
          badgeIcon="check_circle"
          subtext="Regional hospitals, trauma & specialty hubs"
          icon="domain"
          accentColor="text-secondary"
        />
        <KpiCard
          label="Tracked Medicines"
          value={kpis.total_medicines}
          badge={`${kpis.total_units.toLocaleString()} units`}
          badgeVariant="status"
          badgeIcon="inventory_2"
          subtext={`$${kpis.inventory_value_usd.toLocaleString()} total network value`}
          icon="medication"
          accentColor="text-primary"
        />
        <KpiCard
          label="Stockout Alerts"
          value={kpis.stockout_alerts}
          badge={`${kpis.critical_stockouts} Critical`}
          badgeVariant="error"
          badgeIcon="error"
          subtext="Facilities below lead-time or 3d threshold"
          icon="warning"
          accentColor="text-error"
        />
        <KpiCard
          label="Expiry & Redistribution"
          value={kpis.redistribution_opportunities}
          badge={`${kpis.expiry_alerts_30d} Expiring <30d`}
          badgeVariant="warning"
          badgeIcon="schedule"
          subtext={`$${kpis.potential_wastage_usd.toLocaleString()} at-risk value`}
          icon="swap_horiz"
          accentColor="text-tertiary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
              <div key={`${item.facility_id}-${item.medicine_id}-${idx}`} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-container-high transition-colors duration-state-change">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] text-primary">{item.medicine_code}</span>
                    <span className="font-title text-[14px] font-semibold text-on-surface">{item.medicine_name}</span>
                  </div>
                  <p className="font-body text-[12px] text-on-surface-variant">{item.facility_name}</p>
                </div>
                <div className="text-right flex items-center gap-3">
                  <span className="font-mono text-[13px] text-error tabular-nums">{item.days_until_stockout}d left</span>
                  <Badge variant={item.risk_level === 'CRITICAL' ? 'error' : 'warning'} icon={item.risk_level === 'CRITICAL' ? 'error' : 'warning'}>
                    {item.risk_level}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </section>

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
                <Badge variant={tr.priority === 'URGENT' ? 'error' : 'success'} icon={tr.priority === 'URGENT' ? 'priority_high' : 'check_circle'}>
                  {tr.priority}
                </Badge>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-headline text-[16px] font-semibold text-on-surface">Near-Expiry Batches (&lt; 30 Days)</h2>
            <p className="font-body text-[12px] text-on-surface-variant">Batches requiring FEFO prioritization or inter-facility transfer</p>
          </div>
          <Button variant="tertiary" onClick={() => onNavigate('expiry')}>
            Expiry Intelligence
          </Button>
        </div>
        <DataTable
          caption="Near-expiry medicine batches within 30 days"
          columns={EXPIRY_COLUMNS}
          rows={top_expiries}
          rowKey={(r) => r.batch_id}
          pageSize={10}
        />
      </section>
    </div>
  );
}
