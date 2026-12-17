import type { CasePriority, CaseStatus, ChildRequestStatus } from '../types';

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export const timeAgo = (iso: string) => {
  const seconds = Math.floor((Date.now() - +new Date(iso)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
};

export const STATUS_META: Record<
  CaseStatus,
  { label: string; classes: string; dot: string; progress: number }
> = {
  submitted: {
    label: 'Submitted',
    classes: 'bg-sky-50 text-sky-700 ring-sky-200',
    dot: 'bg-sky-500',
    progress: 15,
  },
  in_review: {
    label: 'In Review',
    classes: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    dot: 'bg-indigo-500',
    progress: 35,
  },
  assigned: {
    label: 'Assigned',
    classes: 'bg-violet-50 text-violet-700 ring-violet-200',
    dot: 'bg-violet-500',
    progress: 45,
  },
  in_progress: {
    label: 'In Progress',
    classes: 'bg-amber-50 text-amber-700 ring-amber-200',
    dot: 'bg-amber-500',
    progress: 65,
  },
  resolved: {
    label: 'Resolved',
    classes: 'bg-teal-50 text-teal-700 ring-teal-200',
    dot: 'bg-teal-500',
    progress: 100,
  },
  closed: {
    label: 'Closed',
    classes: 'bg-navy-50 text-navy-500 ring-navy-200',
    dot: 'bg-navy-400',
    progress: 100,
  },
};

export const PRIORITY_META: Record<CasePriority, { label: string; classes: string }> = {
  low: { label: 'Low', classes: 'bg-slate-100 text-slate-600' },
  medium: { label: 'Medium', classes: 'bg-sky-100 text-sky-700' },
  high: { label: 'High', classes: 'bg-orange-100 text-orange-700' },
  urgent: { label: 'Urgent', classes: 'bg-red-100 text-red-600' },
};

export const DEPT_STATUS_META: Record<string, { label: string; classes: string }> = {
  pending: { label: 'Pending', classes: 'bg-slate-100 text-slate-600' },
  action_required: { label: 'Awaiting You', classes: 'bg-amber-100 text-amber-700' },
  in_progress: { label: 'In Progress', classes: 'bg-sky-100 text-sky-700' },
  responded: { label: 'Responded', classes: 'bg-teal-100 text-teal-700' },
  closed: { label: 'Closed', classes: 'bg-navy-50 text-navy-500' },
};

export const CHILD_STATUS_META: Record<
  ChildRequestStatus,
  { label: string; classes: string; dot: string; progress: number; icon: string }
> = {
  SUBMITTED: {
    label: 'Submitted',
    classes: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
    dot: 'bg-sky-500',
    progress: 10,
    icon: '📤',
  },
  ACKNOWLEDGED: {
    label: 'Acknowledged',
    classes: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
    dot: 'bg-indigo-500',
    progress: 25,
    icon: '👁️',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    dot: 'bg-amber-500',
    progress: 55,
    icon: '⚙️',
  },
  NEEDS_INFORMATION: {
    label: 'Needs Info',
    classes: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
    dot: 'bg-orange-500',
    progress: 40,
    icon: '❓',
  },
  RESOLVED: {
    label: 'Resolved',
    classes: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200',
    dot: 'bg-teal-500',
    progress: 100,
    icon: '✅',
  },
  REJECTED: {
    label: 'Rejected',
    classes: 'bg-red-50 text-red-700 ring-1 ring-red-200',
    dot: 'bg-red-500',
    progress: 100,
    icon: '❌',
  },
  CLOSED: {
    label: 'Closed',
    classes: 'bg-slate-50 text-slate-600 ring-1 ring-slate-200',
    dot: 'bg-slate-400',
    progress: 100,
    icon: '🔒',
  },
};
