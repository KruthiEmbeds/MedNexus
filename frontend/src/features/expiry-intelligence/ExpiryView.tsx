import { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { summarizeExpiryAlerts } from './engine';
import type { ExpiryAlert } from '../../types/domain';
import { Badge, DataTable, ErrorBanner, FilterPills, KpiCard, SkeletonLoader, type TableColumn } from '../../components/ui/Primitives';

const HORIZONS = ['15', '30', '60', '90'];

const COLUMNS: TableColumn<ExpiryAlert>[] = [
  {
    key: 'severity',
    label: 'Severity',
    render: (a) => (
      <Badge
        variant={a.severity === 'CRITICAL' ? 'error' : a.severity === 'WARNING' ? 'warning' : 'status'}
        icon={a.severity === 'CRITICAL' ? 'error' : a.severity === 'WARNING' ? 'warning' : 'visibility'}
      >
        {a.severity}
      </Badge>
    ),
  },
  {
    key: 'batch',
    label: 'Batch',
    render: (a) => <span className="font-mono text-[12px] text-primary">{a.batch_number}</span>,
  },
  {
    key: 'medicine',
    label: 'Medicine',
    render: (a) => <span className="font-body text-[14px] text-on-surface">{a.medicine_name}</span>,
  },
  {
    key: 'facility',
    label: 'Facility',
    render: (a) => <span className="font-body text-[13px] text-on-surface-variant">{a.facility_name}</span>,
  },
  {
    key: 'days',
    label: 'Days Left',
    align: 'right',
    render: (a) => <span className="font-mono text-[13px] text-warning tabular-nums">{a.days_to_expiry}d</span>,
  },
  {
    key: 'units',
    label: 'Wastage Units',
    align: 'right',
    render: (a) => (
      <span className="font-mono text-[13px] text-on-surface tabular-nums">
        {a.potential_wastage_units} {a.unit}
      </span>
    ),
  },
  {
    key: 'value',
    label: 'Wastage Value',
    align: 'right',
    render: (a) => (
      <span className="font-mono text-[13px] text-error tabular-nums">
        ${a.potential_wastage_usd.toLocaleString()}
      </span>
    ),
  },
  {
    key: 'action',
    label: 'Recommended Action',
    render: (a) => <span className="font-body text-[12px] text-secondary">{a.recommended_action}</span>,
  },
];

export default function ExpiryView() {
  const [alerts, setAlerts] = useState<ExpiryAlert[]>([]);
  const [maxDays, setMaxDays] = useState('90');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (days = Number(maxDays)) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getExpiry(days);
      setAlerts(res.alerts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load expiry data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(Number(maxDays));
  }, [maxDays]);

  const summary = useMemo(() => summarizeExpiryAlerts(alerts), [alerts]);

  if (loading) return <SkeletonLoader rows={6} label="Analyzing batch expiry horizons..." />;
  if (error) return <ErrorBanner message={error} onRetry={() => load(Number(maxDays))} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard label="Expiring Batches" value={summary.totalAlerts} badge={`Within ${maxDays}d`} badgeVariant="warning" badgeIcon="schedule" icon="schedule" accentColor="text-tertiary" />
        <KpiCard label="Potential Wastage Value" value={`$${summary.totalWastageUsd.toLocaleString()}`} badge="At Risk" badgeVariant="error" badgeIcon="warning" icon="payments" accentColor="text-error" />
        <KpiCard label="Urgent (<15d) Batches" value={summary.urgent15d} badge="FEFO Priority" badgeVariant="error" badgeIcon="priority_high" icon="priority_high" accentColor="text-error" />
      </div>

      <FilterPills options={HORIZONS} value={maxDays} onChange={setMaxDays} formatLabel={(d) => `Next ${d} Days`} />

      <DataTable
        caption="Batches approaching expiry and potential wastage value"
        columns={COLUMNS}
        rows={alerts}
        rowKey={(a) => a.batch_id}
        pageSize={25}
      />
    </div>
  );
}
