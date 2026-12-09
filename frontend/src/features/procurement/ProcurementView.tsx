import { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { summarizeProcurementOrders } from './engine';
import type { CreatedProcurementOrder, ProcurementOrder } from '../../types/domain';
import { Badge, Button, DataTable, ErrorBanner, KpiCard, SkeletonLoader, type TableColumn } from '../../components/ui/Primitives';

export default function ProcurementView() {
  const [recs, setRecs] = useState<ProcurementOrder[]>([]);
  const [created, setCreated] = useState<CreatedProcurementOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyCode, setBusyCode] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getProcurement();
      setRecs(res.recommendations);
      setCreated(res.created_orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load procurement data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const summary = useMemo(() => summarizeProcurementOrders(recs), [recs]);

  const handleCreatePO = async (po: ProcurementOrder) => {
    setBusyCode(po.po_code);
    setConfirmation('');
    try {
      await api.createProcurement({
        po_code: po.po_code,
        medicine_id: po.medicine_id,
        facility_id: po.facility_id,
        quantity: po.recommended_order_qty,
        total_cost_usd: po.estimated_cost_usd,
        lead_time_days: po.lead_time_days,
      });
      setConfirmation(`Purchase Order ${po.po_code} submitted (${po.recommended_order_qty} ${po.unit} ${po.medicine_name}).`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit PO');
    } finally {
      setBusyCode('');
    }
  };

  const columns: TableColumn<ProcurementOrder>[] = useMemo(
    () => [
      {
        key: 'po',
        label: 'PO #',
        render: (po) => <span className="font-mono text-[12px] text-primary whitespace-nowrap">{po.po_code}</span>,
      },
      {
        key: 'urgency',
        label: 'Urgency',
        render: (po) => (
          <Badge variant={po.urgency === 'IMMEDIATE' ? 'error' : 'status'} icon={po.urgency === 'IMMEDIATE' ? 'priority_high' : 'schedule'}>
            {po.urgency}
          </Badge>
        ),
      },
      {
        key: 'medicine',
        label: 'Medicine',
        render: (po) => <span className="font-body text-[14px] text-on-surface">{po.medicine_name}</span>,
      },
      {
        key: 'facility',
        label: 'Facility',
        render: (po) => <span className="font-body text-[13px] text-on-surface-variant">{po.facility_name}</span>,
      },
      {
        key: 'net',
        label: 'Net / Reorder Pt',
        align: 'right',
        render: (po) => (
          <span className="font-mono text-[13px] text-on-surface-variant tabular-nums">
            {po.current_qty + po.incoming_qty} / {po.reorder_point}
          </span>
        ),
      },
      {
        key: 'qty',
        label: 'Order Qty',
        align: 'right',
        render: (po) => (
          <span className="font-mono text-[13px] text-secondary tabular-nums">
            {po.recommended_order_qty} {po.unit}
          </span>
        ),
      },
      {
        key: 'cost',
        label: 'Est. Cost',
        align: 'right',
        render: (po) => <span className="font-mono text-[13px] text-on-surface tabular-nums">${po.estimated_cost_usd.toLocaleString()}</span>,
      },
      {
        key: 'action',
        label: 'Action',
        align: 'right',
        render: (po) => (
          <Button variant="primary" disabled={busyCode === po.po_code} onClick={() => handleCreatePO(po)} className="px-3 py-1.5 text-[12px]">
            {busyCode === po.po_code ? 'Submitting...' : 'Generate PO'}
          </Button>
        ),
      },
    ],
    [busyCode]
  );

  if (loading) return <SkeletonLoader rows={8} label="Calculating reorder points and lead-time buffers..." />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Recommended POs" value={summary.total} badge="Below Reorder Pt" badgeVariant="status" badgeIcon="shopping_cart" icon="shopping_cart" accentColor="text-primary" />
        <KpiCard label="Immediate POs" value={summary.immediate} badge="Lead-Time Gap" badgeVariant="error" badgeIcon="priority_high" icon="warning" accentColor="text-error" />
        <KpiCard label="Projected PO Spend" value={`$${summary.totalCostUsd.toLocaleString()}`} badge="Network Total" badgeVariant="success" badgeIcon="payments" icon="payments" accentColor="text-secondary" />
      </div>

      {confirmation && (
        <div role="status" className="bg-secondary-container/20 border border-secondary/40 rounded-md px-4 py-3 text-[13px] text-secondary flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">check_circle</span>
          <span>{confirmation}</span>
        </div>
      )}

      <DataTable
        caption="Recommended purchase orders based on reorder points and lead times"
        columns={columns}
        rows={recs}
        rowKey={(po) => po.po_code}
        pageSize={25}
      />

      {created.length > 0 && (
        <section className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
          <header className="px-5 py-3 border-b border-outline-variant bg-surface-container-low">
            <h3 className="font-headline text-[15px] font-semibold text-on-surface">Submitted Purchase Orders ({created.length})</h3>
          </header>
          <div className="divide-y divide-outline-variant">
            {created.map((c) => (
              <div key={c.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <div>
                  <span className="font-mono text-secondary mr-2">{c.po_code}</span>
                  <span className="text-on-surface font-medium">{c.medicine_name} ({c.quantity} {c.unit})</span>
                  <span className="text-on-surface-variant ml-2">for {c.facility_name}</span>
                </div>
                <Badge variant="success" icon="check_circle">{c.status}</Badge>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
