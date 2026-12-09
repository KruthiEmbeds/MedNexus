import React, { Component, type ErrorInfo, type ReactNode, useState } from 'react';

export type BadgeVariant = 'status' | 'success' | 'warning' | 'error' | 'numeric';

export function Badge({
  variant = 'status',
  icon,
  children,
  className = '',
}: {
  variant?: BadgeVariant;
  icon?: string;
  children: ReactNode;
  className?: string;
}) {
  const styles: Record<BadgeVariant, string> = {
    status: 'bg-surface-container-high text-primary border border-outline-variant',
    success: 'bg-secondary-container text-on-secondary-container',
    warning: 'bg-tertiary-container text-on-tertiary-container',
    error: 'bg-error-container text-on-error-container',
    numeric: 'bg-primary-container text-on-primary-container rounded-full min-w-5 h-5 px-1.5',
  };
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm font-label text-[11px] font-semibold tracking-[0.04em] tabular-nums whitespace-nowrap shrink-0 ${styles[variant]} ${className}`}
    >
      {icon && (
        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'teal';

export function Button({
  variant = 'primary',
  icon,
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  icon?: string;
}) {
  const styles: Record<ButtonVariant, string> = {
    primary: 'bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary',
    secondary: 'bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright',
    tertiary: 'text-primary hover:bg-surface-container-high',
    destructive: 'bg-error-container text-on-error-container hover:bg-error hover:text-on-error',
    teal: 'bg-secondary-container text-on-secondary-container hover:bg-secondary hover:text-on-secondary',
  };
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded font-label text-[13px] font-semibold transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap ${styles[variant]} ${className}`}
      {...props}
    >
      {icon && (
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </button>
  );
}

export function KpiCard({
  label,
  value,
  subtext,
  badge,
  badgeVariant = 'success',
  badgeIcon,
  icon,
  accentColor = 'text-secondary',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  badge?: string;
  badgeVariant?: BadgeVariant;
  badgeIcon?: string;
  icon?: string;
  accentColor?: string;
}) {
  return (
    <article className="bg-surface-container border border-outline-variant rounded-md p-5 flex flex-col gap-3">
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-label text-[12px] font-medium text-on-surface-variant uppercase tracking-[0.04em]">
          {label}
        </h3>
        {icon && (
          <span className={`material-symbols-outlined text-[20px] ${accentColor}`} aria-hidden="true">
            {icon}
          </span>
        )}
      </header>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-headline text-[clamp(1.5rem,2vw,1.875rem)] font-semibold leading-tight text-on-surface tabular-nums">
          {value}
        </p>
        {badge && (
          <Badge variant={badgeVariant} icon={badgeIcon}>
            {badge}
          </Badge>
        )}
      </div>
      {subtext && <p className="font-body text-[12px] text-on-surface-variant">{subtext}</p>}
    </article>
  );
}

export function SkeletonLoader({ rows = 4, label = 'Loading clinical telemetry...' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="bg-surface-container border border-outline-variant rounded-md p-6 space-y-3 animate-pulse">
      <div className="h-4 w-48 bg-surface-container-highest rounded" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 bg-surface-container-high rounded" />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="bg-error-container/20 border border-error/40 rounded-md p-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <span className="material-symbols-outlined text-error text-[24px]" aria-hidden="true">
          error
        </span>
        <div>
          <h4 className="font-title text-[15px] font-semibold text-error">Backend Connection Error</h4>
          <p className="font-body text-[13px] text-on-surface-variant">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" icon="refresh" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function FilterPills({
  options,
  value,
  onChange,
  formatLabel = (v: string) => v,
}: {
  options: string[];
  value: string;
  onChange: (val: string) => void;
  formatLabel?: (v: string) => string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          aria-pressed={value === opt}
          onClick={() => onChange(opt)}
          className={`px-3 py-1.5 rounded-sm font-label text-[12px] font-semibold transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
            value === opt
              ? 'bg-primary-container text-on-primary-container'
              : 'bg-surface-container text-on-surface-variant border border-outline-variant hover:text-on-surface'
          }`}
        >
          {formatLabel(opt)}
        </button>
      ))}
    </div>
  );
}

export interface TableColumn<T> {
  key: string;
  label: string;
  align?: 'left' | 'right';
  className?: string;
  render: (row: T) => ReactNode;
}

export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  pageSize = 25,
  emptyMessage = 'No records match the current filter.',
}: {
  caption: string;
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T, idx: number) => string | number;
  pageSize?: number;
  emptyMessage?: string;
}) {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const start = safePage * pageSize;
  const visibleRows = rows.slice(start, start + pageSize);

  return (
    <div className="bg-surface-container border border-outline-variant rounded-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-surface-container-low border-b border-outline-variant">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3 font-label text-[12px] text-on-surface-variant ${col.align === 'right' ? 'text-right' : ''}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center font-body text-[13px] text-on-surface-variant">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              visibleRows.map((row, idx) => (
                <tr key={rowKey(row, idx)} className="hover:bg-surface-container-high transition-colors duration-state-change">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 py-3 ${col.align === 'right' ? 'text-right' : ''} ${col.className || ''}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {rows.length > pageSize && (
        <div className="px-4 py-3 border-t border-outline-variant bg-surface-container-low flex items-center justify-between text-[12px] text-on-surface-variant">
          <span className="tabular-nums">
            Showing {start + 1}–{Math.min(start + pageSize, rows.length)} of {rows.length}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" disabled={safePage === 0} onClick={() => setPage((p) => Math.max(0, p - 1))} className="px-2.5 py-1 text-[12px]">
              Prev
            </Button>
            <Button variant="secondary" disabled={safePage >= totalPages - 1} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} className="px-2.5 py-1 text-[12px]">
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled via UI state
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorBanner
          message={this.state.message || 'An unexpected rendering error occurred.'}
          onRetry={() => this.setState({ hasError: false, message: '' })}
        />
      );
    }
    return this.props.children;
  }
}
