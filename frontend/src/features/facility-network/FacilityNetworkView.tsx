import { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import type { Facility } from '../../types/domain';
import { Badge, ErrorBanner, FilterPills, SkeletonLoader } from '../../components/ui/Primitives';

export default function FacilityNetworkView() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [region, setRegion] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getFacilities();
      setFacilities(res.facilities);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load facilities');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const regions = useMemo(() => ['ALL', ...new Set(facilities.map((f) => f.region))], [facilities]);
  const filtered = useMemo(
    () => (region === 'ALL' ? facilities : facilities.filter((f) => f.region === region)),
    [facilities, region]
  );

  if (loading) return <SkeletonLoader rows={6} label="Loading facility network..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterPills options={regions} value={region} onChange={setRegion} />
        <span aria-live="polite" className="font-body text-[13px] text-on-surface-variant tabular-nums">
          Showing {filtered.length} of {facilities.length} facilities
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((f) => (
          <article
            key={f.id}
            className="bg-surface-container border border-outline-variant rounded-md p-5 flex flex-col gap-3 hover:border-primary transition-colors duration-state-change"
          >
            <header className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[12px] text-primary">{f.code}</span>
                  <Badge variant={f.status === 'ONLINE' ? 'success' : 'warning'} icon={f.status === 'ONLINE' ? 'check_circle' : 'warning'}>
                    {f.status}
                  </Badge>
                </div>
                <h3 className="font-title text-[16px] font-semibold text-on-surface mt-1">{f.name}</h3>
                <p className="font-body text-[12px] text-on-surface-variant">
                  {f.type} · {f.city}, {f.region}
                </p>
              </div>
              {f.critical_alerts > 0 && (
                <Badge variant="error" icon="error">
                  {f.critical_alerts} Alerts
                </Badge>
              )}
            </header>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-outline-variant text-center">
              <div className="bg-surface-container-low rounded p-2">
                <p className="font-label text-[10px] text-on-surface-variant uppercase">Beds</p>
                <p className="font-mono text-[14px] font-semibold text-on-surface tabular-nums">{f.bed_count}</p>
              </div>
              <div className="bg-surface-container-low rounded p-2">
                <p className="font-label text-[10px] text-on-surface-variant uppercase">Stock Units</p>
                <p className="font-mono text-[14px] font-semibold text-on-surface tabular-nums">
                  {f.total_units.toLocaleString()}
                </p>
              </div>
              <div className="bg-surface-container-low rounded p-2">
                <p className="font-label text-[10px] text-on-surface-variant uppercase">Daily Demand</p>
                <p className="font-mono text-[14px] font-semibold text-secondary tabular-nums">
                  {f.total_daily_demand}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
