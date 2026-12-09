import React from 'react';

export function Badge({ variant = 'status', children, className = '' }) {
  const styles = {
    status: 'bg-surface-container-high text-primary border border-outline-variant',
    success: 'bg-secondary-container text-on-secondary-container',
    warning: 'bg-tertiary-container text-on-tertiary-container',
    error: 'bg-error-container text-on-error-container',
    numeric: 'bg-primary-container text-on-primary-container rounded-full min-w-5 h-5 px-1.5',
  };
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm font-label text-[11px] font-semibold tracking-[0.04em] tabular-nums ${styles[variant] || styles.status} ${className}`}
    >
      {children}
    </span>
  );
}

export function Button({ variant = 'primary', icon, children, className = '', ...props }) {
  const styles = {
    primary: 'bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary',
    secondary: 'bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright',
    tertiary: 'text-primary hover:bg-surface-container-high',
    destructive: 'bg-error-container text-on-error-container hover:bg-error hover:text-on-error',
    teal: 'bg-secondary-container text-on-secondary-container hover:bg-secondary hover:text-on-secondary',
  };
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded font-label text-[13px] font-semibold transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40 disabled:pointer-events-none ${styles[variant] || styles.primary} ${className}`}
      {...props}
    >
      {icon && <span className="material-symbols-outlined text-[18px]">{icon}</span>}
      {children}
    </button>
  );
}

export function KpiCard({ label, value, subtext, badge, badgeVariant = 'success', icon, accentColor = 'text-secondary' }) {
  return (
    <article className="bg-surface-container border border-outline-variant rounded-md p-5 flex flex-col gap-3">
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-label text-[12px] font-medium text-on-surface-variant uppercase tracking-[0.04em]">
          {label}
        </h3>
        {icon && <span className={`material-symbols-outlined text-[20px] ${accentColor}`}>{icon}</span>}
      </header>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-headline text-[28px] xl:text-[30px] font-semibold leading-tight text-on-surface tabular-nums">
          {value}
        </p>
        {badge && <Badge variant={badgeVariant} className="whitespace-nowrap shrink-0">{badge}</Badge>}
      </div>
      {subtext && <p className="font-body text-[12px] text-on-surface-variant">{subtext}</p>}
    </article>
  );
}

export function LoadingState({ label = 'Loading clinical telemetry...' }) {
  return (
    <div className="bg-surface-container border border-outline-variant rounded-md p-10 flex flex-col items-center justify-center gap-3 text-on-surface-variant">
      <span className="material-symbols-outlined text-[32px] text-primary animate-spin">progress_activity</span>
      <p className="font-body text-[14px]">{label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="bg-error-container/20 border border-error/40 rounded-md p-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <span className="material-symbols-outlined text-error text-[24px]">error</span>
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
