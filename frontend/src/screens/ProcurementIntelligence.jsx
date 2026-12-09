import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Badge, Button, ErrorState, LoadingState } from '../components/UI';

export default function ProcurementIntelligence() {
  const [recs, setRecs] = useState([]);
  const [created, setCreated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyCode, setBusyCode] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getProcurement();
      setRecs(res.recommendations);
      setCreated(res.created_orders);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreatePO = async (po) => {
    setBusyCode(po.po_code);
    try {
      await api.createProcurement({
        po_code: po.po_code,
        medicine_id: po.medicine_id,
        facility_id: po.facility_id,
        quantity: po.recommended_order_qty,
        total_cost_usd: po.estimated_cost_usd,
        lead_time_days: po.lead_time_days,
      });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyCode('');
    }
  };

  if (loading) return <LoadingState label="Calculating reorder points and lead-time buffers..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <caption className="sr-only">Recommended purchase orders based on reorder points and lead times</caption>
            <thead className="bg-surface-container-low border-b border-outline-variant">
              <tr>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">PO #</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Urgency</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Medicine</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Facility</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Net / Reorder Pt</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Order Qty</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Est. Cost</th>
                <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {recs.slice(0, 40).map((po) => (
                <tr key={po.po_code} className="hover:bg-surface-container-high transition-colors duration-state-change">
                  <td className="px-4 py-3 font-mono text-[12px] text-primary whitespace-nowrap">{po.po_code}</td>
                  <td className="px-4 py-3">
                    <Badge variant={po.urgency === 'IMMEDIATE' ? 'error' : 'status'}>{po.urgency}</Badge>
                  </td>
                  <td className="px-4 py-3 font-body text-[14px] text-on-surface">{po.medicine_name}</td>
                  <td className="px-4 py-3 font-body text-[13px] text-on-surface-variant">{po.facility_name}</td>
                  <td className="px-4 py-3 font-mono text-[13px] text-on-surface-variant text-right tabular-nums">
                    {po.current_qty + po.incoming_qty} / {po.reorder_point}
                  </td>
                  <td className="px-4 py-3 font-mono text-[13px] text-secondary text-right tabular-nums">
                    {po.recommended_order_qty} {po.unit}
                  </td>
                  <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                    ${po.estimated_cost_usd.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="primary"
                      disabled={busyCode === po.po_code}
                      onClick={() => handleCreatePO(po)}
                      className="px-3 py-1.5 text-[12px] whitespace-nowrap"
                    >
                      {busyCode === po.po_code ? 'Submitting...' : 'Generate PO'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {created.length > 0 && (
        <section className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
          <header className="px-5 py-3 border-b border-outline-variant bg-surface-container-low">
            <h3 className="font-headline text-[15px] font-semibold text-on-surface">
              Submitted Purchase Orders ({created.length})
            </h3>
          </header>
          <div className="divide-y divide-outline-variant">
            {created.map((c) => (
              <div key={c.id} className="px-5 py-3 flex items-center justify-between text-[13px]">
                <div>
                  <span className="font-mono text-secondary mr-2">{c.po_code}</span>
                  <span className="text-on-surface font-medium">{c.medicine_name} ({c.quantity} {c.unit})</span>
                  <span className="text-on-surface-variant ml-2">for {c.facility_name}</span>
                </div>
                <Badge variant="success">{c.status}</Badge>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
