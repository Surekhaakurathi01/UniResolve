import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, Calendar, ChevronRight, FolderOpen, Search, SlidersHorizontal, X
} from 'lucide-react';
import type { DeptRequest, ChildRequestStatus, CasePriority } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { fetchDeptRequests } from '../../services/deptService';
import { CHILD_STATUS_META, PRIORITY_META, formatDate, timeAgo } from '../../utils/format';
import ChildStatusBadge from '../../components/ChildStatusBadge';
import { EmptyState, Pagination, Skeleton } from '../../components/ui';

const PAGE_SIZE = 8;
const STATUS_OPTIONS: (ChildRequestStatus | 'all')[] = ['all', 'SUBMITTED', 'ACKNOWLEDGED', 'IN_PROGRESS', 'NEEDS_INFORMATION', 'RESOLVED', 'REJECTED', 'CLOSED'];
const PRIORITY_OPTIONS: (CasePriority | 'all')[] = ['all', 'urgent', 'high', 'medium', 'low'];
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'priority', label: 'Priority (high first)' },
  { value: 'updated', label: 'Recently updated' },
  { value: 'target', label: 'Target date (soonest)' },
];
const PRIORITY_ORDER: Record<CasePriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

export default function DeptRequests() {
  const { user } = useAuth();
  const [all, setAll] = useState<DeptRequest[] | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<ChildRequestStatus | 'all'>('all');
  const [priority, setPriority] = useState<CasePriority | 'all'>('all');
  const [sort, setSort] = useState('newest');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!user?.departmentCode) return;
    fetchDeptRequests(user.departmentCode).then(setAll);
  }, [user]);
  useEffect(() => setPage(1), [query, status, priority, sort, from, to]);

  const filtered = useMemo(() => {
    if (!all) return [];
    let list = all;
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(r =>
        r.requestNumber.toLowerCase().includes(q) ||
        r.concernTitle.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentId.toLowerCase().includes(q)
      );
    }
    if (status !== 'all') list = list.filter(r => r.status === status);
    if (priority !== 'all') list = list.filter(r => r.priority === priority);
    if (from) list = list.filter(r => r.submittedAt >= new Date(from).toISOString());
    if (to) { const end = new Date(to); end.setHours(23,59,59); list = list.filter(r => r.submittedAt <= end.toISOString()); }
    list = [...list].sort((a, b) => {
      if (sort === 'oldest') return +new Date(a.submittedAt) - +new Date(b.submittedAt);
      if (sort === 'priority') return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      if (sort === 'updated') return +new Date(b.updatedAt) - +new Date(a.updatedAt);
      if (sort === 'target') return +new Date(a.targetDate) - +new Date(b.targetDate);
      return +new Date(b.submittedAt) - +new Date(a.submittedAt);
    });
    return list;
  }, [all, query, status, priority, sort, from, to]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters = query || status !== 'all' || priority !== 'all' || from || to;

  const reset = () => { setQuery(''); setStatus('all'); setPriority('all'); setFrom(''); setTo(''); setSort('newest'); };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-700">Requests</h2>
          <p className="mt-1 text-sm text-navy-400">
            {all === null ? 'Loading…' : `${filtered.length} request${filtered.length !== 1 ? 's' : ''} shown`}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-5 p-4 space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
            <input className="input pl-10" placeholder="Search request number, student or concern…" value={query} onChange={e => setQuery(e.target.value)} />
            {query && <button className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-300 hover:text-navy-500" onClick={() => setQuery('')}><X size={14} /></button>}
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <SlidersHorizontal size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy-300" />
              <select className="input pl-9 min-w-[9rem]" value={status} onChange={e => setStatus(e.target.value as ChildRequestStatus | 'all')}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s === 'all' ? 'All statuses' : CHILD_STATUS_META[s as ChildRequestStatus]?.label}</option>)}
              </select>
            </div>
            <select className="input min-w-[7.5rem]" value={priority} onChange={e => setPriority(e.target.value as CasePriority | 'all')}>
              {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p === 'all' ? 'All priorities' : PRIORITY_META[p as CasePriority]?.label}</option>)}
            </select>
            <select className="input min-w-[9rem]" value={sort} onChange={e => setSort(e.target.value)}>
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" className="input" value={from} onChange={e => setFrom(e.target.value)} aria-label="From date" />
          <span className="text-xs text-navy-400">to</span>
          <input type="date" className="input" value={to} onChange={e => setTo(e.target.value)} aria-label="To date" />
          {hasFilters && <button className="ml-auto text-xs font-semibold text-teal-600 hover:text-teal-700 inline-flex items-center gap-1" onClick={reset}><X size={12} /> Reset</button>}
        </div>
      </div>

      {/* Table */}
      {all === null ? (
        <div className="space-y-3">{[0,1,2,3].map(i => <div key={i} className="card p-4"><Skeleton className="h-4 w-full mb-2" /><Skeleton className="h-3 w-2/3" /></div>)}</div>
      ) : filtered.length === 0 ? (
        <div className="card"><EmptyState icon={<FolderOpen size={22} />} title="No requests match your filters" message="Try adjusting the search or filters." action={hasFilters ? <button className="btn-secondary" onClick={reset}>Reset filters</button> : undefined} /></div>
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="hidden lg:grid grid-cols-[1fr_1.5fr_1.5fr_1fr_1fr_1fr_auto] gap-4 border-b border-navy-50 bg-navy-50/50 px-5 py-3 text-xs font-bold uppercase tracking-wider text-navy-400">
              <span>Ref</span><span>Concern</span><span>Student</span><span>Submitted</span><span>Status</span><span>Priority</span><span>Action</span>
            </div>
            <ul className="divide-y divide-navy-50">
              {paged.map(r => {
                const isOverdue = new Date(r.targetDate) < new Date() && !['RESOLVED','CLOSED','REJECTED'].includes(r.status);
                return (
                  <li key={r.id} className="group hover:bg-navy-50/30 transition-colors">
                    <div className="flex flex-col gap-2 p-4 lg:grid lg:grid-cols-[1fr_1.5fr_1.5fr_1fr_1fr_1fr_auto] lg:items-center lg:gap-4">
                      <div>
                        <span className="font-mono text-xs font-bold text-teal-600">{r.requestNumber}</span>
                        {isOverdue && <span className="ml-1.5 rounded bg-red-50 px-1.5 py-0.5 text-[9px] font-bold text-red-600">OVERDUE</span>}
                        {r.status === 'NEEDS_INFORMATION' && <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-600">ACTION</span>}
                      </div>
                      <p className="text-sm font-medium text-navy-700 line-clamp-1">{r.concernTitle}</p>
                      <div>
                        <p className="text-sm font-medium text-navy-600">{r.studentName}</p>
                        <p className="text-xs text-navy-400">{r.studentId}</p>
                      </div>
                      <p className="text-xs text-navy-400">{formatDate(r.submittedAt)}</p>
                      <ChildStatusBadge status={r.status} />
                      <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_META[r.priority].classes}`}>{PRIORITY_META[r.priority].label}</span>
                      <Link to={`/dept/requests/${r.id}`} className="inline-flex items-center gap-1 rounded-xl bg-navy-50 px-3 py-1.5 text-xs font-bold text-navy-700 transition-colors group-hover:bg-teal-500 group-hover:text-white whitespace-nowrap">
                        View <ChevronRight size={13} />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mt-6"><Pagination page={page} pageCount={pageCount} onChange={setPage} /></div>
        </>
      )}
    </div>
  );
}
