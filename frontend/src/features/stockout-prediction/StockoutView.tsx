import { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { summarizeStockoutPredictions } from './engine';
import type { StockoutPrediction } from '../../types/domain';
import { Badge, DataTable, ErrorBanner, FilterPills, KpiCard, SkeletonLoader, type TableColumn } from '../../components/ui/Primitives';

const RISK_OPTIONS = ['ALL', 'CRITICAL', 'HIGH', 'MODERATE', 'LOW'];

const COLUMNS: TableColumn<StockoutPrediction>[] = [
  {
    key: 'risk',
    label: 'Risk',
    render: (p) => {
      const variant = p.risk_level === 'CRITICAL' ? 'error' : p.risk_level === 'HIGH' ? 'warning' : p.risk_level === 'MODERATE' ? 'status' : 'success';
      const icon = p.risk_level === 'CRITICAL' ? 'error' : p.risk_level === 'HIGH' ? 'warning' : p.risk_level === 'MODERATE' ? 'info' : 'check_circle';
      return (
        <Badge variant={variant} icon={icon}>
          {p.risk_level}
        </Badge>
      );
    },
  },
  {
    key: 'medicine',
    label: 'Medicine',
    render: (p) => (
      <span className="font-body text-[14px] text-on-surface">
        <span className="font-mono text-[12px] text-primary mr-2">{p.medicine_code}</span>
        {p.medicine_name}
      </span>
    ),
  },
  {
    key: 'facility',
    label: 'Facility',
    render: (p) => <span className="font-body text-[13px] text-on-surface-variant">{p.facility_name}</span>,
  },
  {
    key: 'stock',
    label: 'Stock',
    align: 'right',
    render: (p) => (
      <span className="font-mono text-[13px] text-on-surface tabular-nums">
        {p.current_qty} {p.unit}
      </span>
    ),
  },
  {
    key: 'usage',
    label: 'Daily Usage',
    align: 'right',
    render: (p) => <span className="font-mono text-[13px] text-on-surface-variant tabular-nums">{p.daily_usage}/d</span>,
  },
  {
    key: 'days',
    label: 'Days Left',
    align: 'right',
    render: (p) => (
      <span className={`font-mono text-[13px] tabular-nums ${p.days_until_stockout <= 3 ? 'text-error font-semibold' : 'text-on-surface'}`}>
        {p.days_until_stockout}d
      </span>
    ),
  },
  {
    key: 'reasons',
    label: 'Forecast Rationale',
    render: (p) => <span className="font-body text-[12px] text-on-surface-variant">{p.reasons.join(' · ')}</span>,
  },
];

export default function StockoutView() {
  const [predictions, setPredictions] = useState<StockoutPrediction[]>([]);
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
      setError(err instanceof Error ? err.message : 'Failed to load stockouts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const summary = useMemo(() => summarizeStockoutPredictions(predictions), [predictions]);
  const filtered = useMemo(
    () => (riskFilter === 'ALL' ? predictions : predictions.filter((p) => p.risk_level === riskFilter)),
    [predictions, riskFilter]
  );

  if (loading) return <SkeletonLoader rows={8} label="Running deterministic stockout forecasting..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Critical (<3d)" value={summary.critical} badge="Immediate" badgeVariant="error" badgeIcon="error" icon="warning" accentColor="text-error" />
        <KpiCard label="High Risk (<Lead Time)" value={summary.high} badge="Action Needed" badgeVariant="warning" badgeIcon="warning" icon="trending_down" accentColor="text-tertiary" />
        <KpiCard label="Healthy Coverage" value={summary.low} badge="Optimal" badgeVariant="success" badgeIcon="check_circle" icon="verified" accentColor="text-secondary" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterPills options={RISK_OPTIONS} value={riskFilter} onChange={setRiskFilter} />
        <span aria-live="polite" className="font-body text-[13px] text-on-surface-variant tabular-nums">
          {filtered.length} facility-medicine forecasts
        </span>
      </div>

      <DataTable
        caption="Stockout predictions and days remaining by facility and medicine"
        columns={COLUMNS}
        rows={filtered}
        rowKey={(p, idx) => `${p.facility_id}-${p.medicine_id}-${idx}`}
        pageSize={25}
      />
    </div>
  );
}
