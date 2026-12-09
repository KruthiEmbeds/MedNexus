import { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { summarizeTransfers, validateTransferProposal } from './engine';
import type { ApprovedTransfer, TransferProposal } from '../../types/domain';
import { Badge, Button, ErrorBanner, KpiCard, SkeletonLoader } from '../../components/ui/Primitives';

export default function RedistributionView() {
  const [recs, setRecs] = useState<TransferProposal[]>([]);
  const [approved, setApproved] = useState<ApprovedTransfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyCode, setBusyCode] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getRedistribution();
      setRecs(res.recommendations);
      setApproved(res.approved_orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load redistributions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const summary = useMemo(() => summarizeTransfers(recs), [recs]);

  const handleApprove = async (tr: TransferProposal) => {
    const check = validateTransferProposal(tr);
    if (!check.valid) {
      setError(check.reason || 'Invalid transfer proposal');
      return;
    }
    setBusyCode(tr.transfer_code);
    setConfirmation('');
    try {
      await api.approveRedistribution({
        transfer_code: tr.transfer_code,
        medicine_id: tr.medicine_id,
        donor_facility_id: tr.donor_facility_id,
        recipient_facility_id: tr.recipient_facility_id,
        quantity: tr.recommended_qty,
        distance_km: tr.distance_km,
        eta_hours: tr.eta_hours,
      });
      setConfirmation(`Transfer ${tr.transfer_code} approved (${tr.recommended_qty} ${tr.unit} ${tr.medicine_name}).`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve transfer');
    } finally {
      setBusyCode('');
    }
  };

  if (loading) return <SkeletonLoader rows={6} label="Computing optimal donor-recipient transfer matches..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Feasible Transfers" value={summary.total} badge="Safety-Stock Protected" badgeVariant="success" badgeIcon="verified" icon="swap_horiz" accentColor="text-secondary" />
        <KpiCard label="Urgent Transfers" value={summary.urgentCount} badge="<4d Recipient Cover" badgeVariant="error" badgeIcon="priority_high" icon="local_shipping" accentColor="text-error" />
        <KpiCard label="Projected Savings" value={`$${summary.totalSavingsUsd.toLocaleString()}`} badge="Avoided Wastage" badgeVariant="status" badgeIcon="savings" icon="payments" accentColor="text-primary" />
      </div>

      {confirmation && (
        <div role="status" className="bg-secondary-container/20 border border-secondary/40 rounded-md px-4 py-3 text-[13px] text-secondary flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">check_circle</span>
          <span>{confirmation}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {recs.map((tr) => (
          <article key={tr.transfer_code} className="bg-surface-container border border-outline-variant rounded-md p-5 flex flex-col justify-between gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[13px] text-primary font-semibold">{tr.transfer_code}</span>
                  <Badge variant={tr.priority === 'URGENT' ? 'error' : 'success'} icon={tr.priority === 'URGENT' ? 'priority_high' : 'check_circle'}>
                    {tr.priority}
                  </Badge>
                </div>
                <h3 className="font-title text-[16px] font-semibold text-on-surface mt-1">
                  {tr.medicine_name} · {tr.recommended_qty} {tr.unit}
                </h3>
              </div>
              <span className="font-mono text-[13px] text-secondary tabular-nums">${tr.savings_usd.toLocaleString()} saved</span>
            </header>

            <div className="grid grid-cols-2 gap-3 bg-surface-container-low rounded p-3 text-[12px]">
              <div>
                <p className="font-label text-on-surface-variant uppercase text-[10px]">Donor (Surplus)</p>
                <p className="font-body text-on-surface font-medium">{tr.donor_name}</p>
                <p className="font-mono text-secondary tabular-nums">{tr.donor_days_cover}d cover</p>
              </div>
              <div>
                <p className="font-label text-on-surface-variant uppercase text-[10px]">Recipient (Deficit)</p>
                <p className="font-body text-on-surface font-medium">{tr.recipient_name}</p>
                <p className="font-mono text-error tabular-nums">{tr.recipient_days_cover}d cover</p>
              </div>
            </div>

            <footer className="flex items-center justify-between pt-3 border-t border-outline-variant">
              <span className="font-mono text-[12px] text-on-surface-variant tabular-nums">
                {tr.distance_km} km · ETA {tr.eta_hours} hrs
              </span>
              <Button variant="primary" icon="local_shipping" disabled={busyCode === tr.transfer_code} onClick={() => handleApprove(tr)}>
                {busyCode === tr.transfer_code ? 'Approving...' : 'Approve Transfer'}
              </Button>
            </footer>
          </article>
        ))}
      </div>

      {approved.length > 0 && (
        <section className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
          <header className="px-5 py-3 border-b border-outline-variant bg-surface-container-low">
            <h3 className="font-headline text-[15px] font-semibold text-on-surface">Approved Transfers ({approved.length})</h3>
          </header>
          <div className="divide-y divide-outline-variant">
            {approved.map((a) => (
              <div key={a.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <div>
                  <span className="font-mono text-secondary mr-2">{a.transfer_code}</span>
                  <span className="text-on-surface font-medium">{a.medicine_name} ({a.quantity} {a.unit})</span>
                  <span className="text-on-surface-variant ml-2">{a.donor_name} → {a.recipient_name}</span>
                </div>
                <Badge variant="success" icon="check_circle">{a.status}</Badge>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
