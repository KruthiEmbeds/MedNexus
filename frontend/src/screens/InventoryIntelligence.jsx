import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Badge, ErrorState, LoadingState } from '../components/UI';

export default function InventoryIntelligence() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (q = search, cat = category) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getInventory(q, cat);
      setItems(res.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [category]);

  const categories = ['ALL', 'Antibiotic', 'Emergency', 'Endocrine', 'Anticoagulant', 'Anesthetic', 'Vasopressor'];

  return (
    <div className="space-y-4">
      <div className="bg-surface-container border border-outline-variant rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
            search
          </span>
          <input
            type="search"
            aria-label="Search medicine, batch, or facility"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load(search, category)}
            placeholder="Search medicine, batch, or facility (press Enter)..."
            className="w-full pl-9 pr-3 py-2 rounded bg-surface-container-lowest border border-outline-variant text-[14px] text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-sm font-label text-[12px] font-semibold transition-colors duration-state-change ${
                category === c
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading medicine batch inventory..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => load()} />
      ) : (
        <div className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <caption className="sr-only">Medicine batch inventory across network facilities</caption>
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Medicine ID</th>
                  <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Medicine Name</th>
                  <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Facility</th>
                  <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Batch</th>
                  <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant">Expiry Date</th>
                  <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Available Qty</th>
                  <th className="px-4 py-3 font-label text-[12px] text-on-surface-variant text-right">Incoming</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {items.slice(0, 60).map((item) => (
                  <tr key={item.batch_id} className="hover:bg-surface-container-high transition-colors duration-state-change">
                    <td className="px-4 py-3 font-mono text-[13px] text-primary">{item.medicine_code}</td>
                    <td className="px-4 py-3 font-body text-[14px] text-on-surface">
                      {item.medicine_name}
                      {item.is_critical ? <Badge variant="error" className="ml-2">Critical</Badge> : null}
                    </td>
                    <td className="px-4 py-3 font-body text-[13px] text-on-surface-variant">{item.facility_name}</td>
                    <td className="px-4 py-3 font-mono text-[12px] text-on-surface-variant">{item.batch_number}</td>
                    <td className="px-4 py-3 font-mono text-[13px] text-on-surface tabular-nums">{item.expiry_date}</td>
                    <td className="px-4 py-3 font-mono text-[13px] text-on-surface text-right tabular-nums">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-secondary text-right tabular-nums">
                      {item.incoming_qty > 0 ? `+${item.incoming_qty} (${item.incoming_eta_days}d)` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-outline-variant bg-surface-container-low text-[12px] text-on-surface-variant">
            Showing {Math.min(items.length, 60)} of {items.length} inventory batches
          </div>
        </div>
      )}
    </div>
  );
}
