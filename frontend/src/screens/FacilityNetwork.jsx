import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Badge, ErrorState, LoadingState } from '../components/UI';

export default function FacilityNetwork() {
  const [facilities, setFacilities] = useState([]);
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
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState label="Loading facility network..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const regions = ['ALL', ...new Set(facilities.map((f) => f.region))];
  const filtered = region === 'ALL' ? facilities : facilities.filter((f) => f.region === region);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {regions.map((r) => (
            <button
              key={r}
              onClick={() => setRegion(r)}
              className={`px-3 py-1.5 rounded-sm font-label text-[12px] font-semibold transition-colors duration-state-change ${
                region === r
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container text-on-surface-variant border border-outline-variant hover:text-on-surface'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        <span className="font-body text-[13px] text-on-surface-variant">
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
                  <Badge variant={f.status === 'ONLINE' ? 'success' : 'warning'}>{f.status}</Badge>
                </div>
                <h3 className="font-title text-[16px] font-semibold text-on-surface mt-1">{f.name}</h3>
                <p className="font-body text-[12px] text-on-surface-variant">
                  {f.type} · {f.city}, {f.region}
                </p>
              </div>
              {f.critical_alerts > 0 && (
                <Badge variant="error">{f.critical_alerts} Alerts</Badge>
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
