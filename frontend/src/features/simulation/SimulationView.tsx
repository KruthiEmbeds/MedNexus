import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useThrottleCallback } from '../../utils/hooks';
import type { SimulationResult } from '../../types/domain';
import { Badge, Button, ErrorBanner, KpiCard, SkeletonLoader } from '../../components/ui/Primitives';

export default function SimulationView() {
  const [demandMult, setDemandMult] = useState(1.0);
  const [invMult, setInvMult] = useState(1.0);
  const [leadDelta, setLeadDelta] = useState(0);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const runSim = async (d = demandMult, inv = invMult, lt = leadDelta) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.runSimulation({
        demand_multiplier: d,
        inventory_multiplier: inv,
        lead_time_delta: lt,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run simulation');
    } finally {
      setLoading(false);
    }
  };

  const throttledRun = useThrottleCallback((d: number, inv: number, lt: number) => {
    runSim(d, inv, lt);
  }, 200);

  useEffect(() => {
    runSim(1.0, 1.0, 0);
  }, []);

  const reset = () => {
    setDemandMult(1.0);
    setInvMult(1.0);
    setLeadDelta(0);
    runSim(1.0, 1.0, 0);
  };

  return (
    <div className="space-y-6">
      <section className="bg-surface-container border border-outline-variant rounded-md p-6 space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-[18px] font-semibold text-on-surface">Scenario Stress-Test Parameters</h2>
            <p className="font-body text-[12px] text-on-surface-variant">
              Adjust demand surge, inventory shock, and supplier lead-time delays
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={reset}>
              Reset Baseline
            </Button>
            <Button variant="teal" icon="play_arrow" onClick={() => runSim()}>
              Run Simulation
            </Button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-container-low border border-outline-variant rounded p-4 space-y-2">
            <div className="flex justify-between text-[13px]">
              <span className="font-label text-on-surface-variant">Demand Multiplier</span>
              <span className="font-mono text-primary font-semibold tabular-nums">{demandMult.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              aria-label="Demand Multiplier"
              min="0.5"
              max="2.5"
              step="0.1"
              value={demandMult}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setDemandMult(v);
                throttledRun(v, invMult, leadDelta);
              }}
              className="w-full accent-[#4D8EFF]"
            />
          </div>

          <div className="bg-surface-container-low border border-outline-variant rounded p-4 space-y-2">
            <div className="flex justify-between text-[13px]">
              <span className="font-label text-on-surface-variant">Inventory Multiplier</span>
              <span className="font-mono text-secondary font-semibold tabular-nums">{invMult.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              aria-label="Inventory Multiplier"
              min="0.3"
              max="1.8"
              step="0.1"
              value={invMult}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setInvMult(v);
                throttledRun(demandMult, v, leadDelta);
              }}
              className="w-full accent-[#4FDBC8]"
            />
          </div>

          <div className="bg-surface-container-low border border-outline-variant rounded p-4 space-y-2">
            <div className="flex justify-between text-[13px]">
              <span className="font-label text-on-surface-variant">Lead Time Delta</span>
              <span className="font-mono text-tertiary font-semibold tabular-nums">
                {leadDelta >= 0 ? `+${leadDelta}d` : `${leadDelta}d`}
              </span>
            </div>
            <input
              type="range"
              aria-label="Lead Time Delta"
              min="-3"
              max="10"
              step="1"
              value={leadDelta}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                setLeadDelta(v);
                throttledRun(demandMult, invMult, v);
              }}
              className="w-full accent-[#FFB786]"
            />
          </div>
        </div>
      </section>

      {loading ? (
        <SkeletonLoader rows={5} label="Recalculating network resilience..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={() => runSim()} />
      ) : result ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiCard label="Critical Stockouts" value={result.summary.critical_stockouts} badge={`${result.summary.high_stockouts} High`} badgeVariant="error" badgeIcon="error" icon="warning" accentColor="text-error" />
            <KpiCard label="Feasible Transfers" value={result.summary.feasible_transfers} badge="Redistribution" badgeVariant="success" badgeIcon="swap_horiz" icon="swap_horiz" accentColor="text-secondary" />
            <KpiCard label="Immediate POs" value={result.summary.immediate_pos} badge="Procurement" badgeVariant="warning" badgeIcon="shopping_cart" icon="shopping_cart" accentColor="text-tertiary" />
            <KpiCard label="Projected PO Spend" value={`$${result.summary.total_po_cost_usd.toLocaleString()}`} badge="Total Impact" badgeVariant="status" badgeIcon="payments" icon="payments" accentColor="text-primary" />
          </div>

          <div className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
            <header className="px-5 py-3 border-b border-outline-variant bg-surface-container-low">
              <h3 className="font-headline text-[15px] font-semibold text-on-surface">Simulated Top Stockout Risks</h3>
            </header>
            <div className="divide-y divide-outline-variant">
              {result.top_stockouts.map((s, idx) => (
                <div key={`${s.facility_id}-${s.medicine_id}-${idx}`} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                  <div>
                    <span className="font-mono text-primary mr-2">{s.medicine_code}</span>
                    <span className="text-on-surface font-medium">{s.medicine_name}</span>
                    <span className="text-on-surface-variant ml-2">· {s.facility_name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-error tabular-nums">{s.days_until_stockout}d left</span>
                    <Badge variant={s.risk_level === 'CRITICAL' ? 'error' : 'warning'} icon={s.risk_level === 'CRITICAL' ? 'error' : 'warning'}>
                      {s.risk_level}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
