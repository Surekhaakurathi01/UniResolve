import type { ReactNode, ButtonHTMLAttributes } from 'react';
import { AlertCircle, CheckCircle2, Inbox, Loader2 } from 'lucide-react';
import type { CasePriority, CaseStatus } from '../types';
import { PRIORITY_META, STATUS_META } from '../utils/format';

/* ---------- Status & priority badges ---------- */

export function StatusBadge({ status }: { status: CaseStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${meta.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: CasePriority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${meta.classes}`}>
      {meta.label} priority
    </span>
  );
}

/* ---------- Form helpers ---------- */

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="field-error" role="alert">
      <AlertCircle size={13} /> {message}
    </p>
  );
}

/* ---------- States ---------- */

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon?: ReactNode;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center animate-fade-in">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-50 text-navy-300">
        {icon ?? <Inbox size={24} />}
      </div>
      <h3 className="text-base font-semibold text-navy-700">{title}</h3>
      <p className="max-w-sm text-sm text-navy-400">{message}</p>
      {action}
    </div>
  );
}

export function LoadingBlock({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm font-medium text-navy-400">
      <Loader2 size={18} className="animate-spin" /> {label}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton rounded-lg ${className}`} />;
}

export function SuccessBanner({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-4 animate-slide-up">
      <CheckCircle2 className="mt-0.5 shrink-0 text-teal-600" size={20} />
      <div>
        <p className="text-sm font-semibold text-teal-800">{title}</p>
        <p className="mt-0.5 text-sm text-teal-700">{message}</p>
      </div>
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 animate-slide-up" role="alert">
      <AlertCircle className="mt-0.5 shrink-0 text-red-500" size={20} />
      <p className="text-sm font-medium text-red-700">{message}</p>
    </div>
  );
}

/* ---------- Buttons ---------- */

export function SpinnerButton({
  loading,
  children,
  className = 'btn-primary',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean; className?: string }) {
  return (
    <button className={className} disabled={loading || rest.disabled} {...rest}>
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

/* ---------- Pagination ---------- */

export function Pagination({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (p: number) => void;
}) {
  if (pageCount <= 1) return null;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);
  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        className="btn-ghost px-3 py-1.5"
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        aria-label="Previous page"
      >
        Prev
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold transition-colors ${
            p === page
              ? 'bg-navy-700 text-white'
              : 'text-navy-500 hover:bg-navy-50'
          }`}
        >
          {p}
        </button>
      ))}
      <button
        className="btn-ghost px-3 py-1.5"
        onClick={() => onChange(Math.min(pageCount, page + 1))}
        disabled={page === pageCount}
        aria-label="Next page"
      >
        Next
      </button>
    </nav>
  );
}
