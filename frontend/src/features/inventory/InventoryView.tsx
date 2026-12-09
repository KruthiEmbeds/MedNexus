import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useDebounce } from '../../utils/hooks';
import type { MedicineBatch } from '../../types/domain';
import { Badge, DataTable, ErrorBanner, FilterPills, SkeletonLoader, type TableColumn } from '../../components/ui/Primitives';

const CATEGORIES = ['ALL', 'Antibiotic', 'Emergency', 'Endocrine', 'Anticoagulant', 'Anesthetic', 'Vasopressor'];

const COLUMNS: TableColumn<MedicineBatch>[] = [
  {
    key: 'code',
    label: 'Medicine ID',
    render: (item) => <span className="font-mono text-[13px] text-primary">{item.medicine_code}</span>,
  },
  {
    key: 'name',
    label: 'Medicine Name',
    render: (item) => (
      <div className="flex items-center gap-2">
        <span className="font-body text-[14px] text-on-surface">{item.medicine_name}</span>
        {Boolean(item.is_critical) && (
          <Badge variant="error" icon="priority_high">
            Critical
          </Badge>
        )}
      </div>
    ),
  },
  {
    key: 'facility',
    label: 'Facility',
    render: (item) => <span className="font-body text-[13px] text-on-surface-variant">{item.facility_name}</span>,
  },
  {
    key: 'batch',
    label: 'Batch',
    render: (item) => <span className="font-mono text-[12px] text-on-surface-variant">{item.batch_number}</span>,
  },
  {
    key: 'expiry',
    label: 'Expiry Date',
    render: (item) => <span className="font-mono text-[13px] text-on-surface tabular-nums">{item.expiry_date}</span>,
  },
  {
    key: 'qty',
    label: 'Available Qty',
    align: 'right',
    render: (item) => (
      <span className="font-mono text-[13px] text-on-surface tabular-nums">
        {item.quantity} {item.unit}
      </span>
    ),
  },
  {
    key: 'incoming',
    label: 'Incoming',
    align: 'right',
    render: (item) => (
      <span className="font-mono text-[12px] text-secondary tabular-nums">
        {item.incoming_qty > 0 ? `+${item.incoming_qty} (${item.incoming_eta_days}d)` : '—'}
      </span>
    ),
  },
];

export default function InventoryView() {
  const [items, setItems] = useState<MedicineBatch[]>([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (q = debouncedSearch, cat = category) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getInventory(q, cat);
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(debouncedSearch, category);
  }, [debouncedSearch, category]);

  return (
    <div className="space-y-4">
      <div className="bg-surface-container border border-outline-variant rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            aria-label="Search medicine, batch, or facility"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search medicine, batch, or facility..."
            className="w-full pl-9 pr-3 py-2 rounded bg-surface-container-lowest border border-outline-variant text-[14px] text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
          />
        </div>
        <FilterPills options={CATEGORIES} value={category} onChange={setCategory} />
      </div>

      {loading ? (
        <SkeletonLoader rows={8} label="Loading medicine batch inventory..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={() => load()} />
      ) : (
        <DataTable
          caption="Medicine batch inventory across network facilities"
          columns={COLUMNS}
          rows={items}
          rowKey={(r) => r.batch_id}
          pageSize={25}
        />
      )}
    </div>
  );
}
