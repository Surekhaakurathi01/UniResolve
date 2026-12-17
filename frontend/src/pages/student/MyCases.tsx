import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Calendar, ChevronRight, FolderOpen, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Case, CaseStatus } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { fetchFilteredCases } from '../../services/caseService';
import { EmptyState, Pagination, PriorityBadge, Skeleton, StatusBadge } from '../../components/ui';
import { STATUS_META, formatDate } from '../../utils/format';

const PAGE_SIZE = 6;
const STATUS_OPTIONS: (CaseStatus | 'all')[] = [
  'all',
  'submitted',
  'in_review',
  'assigned',
  'in_progress',
  'resolved',
  'closed',
];

const RANGES = [
  { label: 'All time', days: 0 },
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
  { label: 'Last 90 days', days: 90 },
];

export default function MyCases() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<CaseStatus | 'all'>('all');
  const [rangeIndex, setRangeIndex] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [cases, setCases] = useState<Case[] | null>(null);

  useEffect(() => {
    if (!user) return;
    setCases(null);
    const handler = setTimeout(() => {
      const range = RANGES[rangeIndex];
      let fromDate = from;
      let toDate = to;
      if (range.days > 0) {
        const d = new Date();
        d.setDate(d.getDate() - range.days);
        fromDate = d.toISOString().slice(0, 10);
        toDate = '';
      }
      fetchFilteredCases(user, { query, status, from: fromDate, to: toDate }).then(setCases);
    }, 250);
    return () => clearTimeout(handler);
  }, [user, query, status, rangeIndex, from, to]);

  useEffect(() => setPage(1), [query, status, rangeIndex, from, to]);

  const pageCount = Math.max(1, Math.ceil((cases?.length ?? 0) / PAGE_SIZE));
  const pageCases = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return (cases ?? []).slice(start, start + PAGE_SIZE);
  }, [cases, page]);

  const hasFilters = query || status !== 'all' || from || to || rangeIndex !== 0;

  const resetFilters = () => {
    setQuery('');
    setStatus('all');
    setRangeIndex(0);
    setFrom('');
    setTo('');
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-navy-700">My Cases</h2>
          <p className="mt-1 text-sm text-navy-400">
            {cases === null
              ? 'Loading your cases…'
              : `${cases.length} case${cases.length !== 1 ? 's' : ''} found`}
          </p>
        </div>
        <Link to="/new-concern" className="btn-primary sm:w-auto">
          Raise a New Concern
        </Link>
      </div>

      {/* Filters */}
      <div className="card mt-6 space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
            <input
              className="input pl-10"
              placeholder="Search by case number or keyword…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search cases"
            />
            {query && (
              <button
                className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-300 hover:text-navy-500"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="relative">
              <SlidersHorizontal size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
              <select
                className="input min-w-[9.5rem] pl-10"
                value={status}
                onChange={(e) => setStatus(e.target.value as CaseStatus | 'all')}
                aria-label="Filter by status"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s === 'all' ? 'All statuses' : STATUS_META[s as CaseStatus].label}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="date"
              className="input"
              value={from}
              max={to || undefined}
              onChange={(e) => {
                setFrom(e.target.value);
                setRangeIndex(0);
              }}
              aria-label="From date"
            />
            <input
              type="date"
              className="input"
              value={to}
              min={from || undefined}
              onChange={(e) => {
                setTo(e.target.value);
                setRangeIndex(0);
              }}
              aria-label="To date"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {RANGES.map((r, i) => (
            <button
              key={r.label}
              onClick={() => {
                setRangeIndex(i);
                setFrom('');
                setTo('');
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                rangeIndex === i
                  ? 'bg-navy-700 text-white'
                  : 'bg-navy-50 text-navy-500 hover:bg-navy-100'
              }`}
            >
              {r.label}
            </button>
          ))}
          {hasFilters && (
            <button
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 hover:text-teal-700"
            >
              <X size={13} /> Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {cases === null ? (
        <div className="mt-6 space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card p-5">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
              <Skeleton className="mt-3 h-3.5 w-3/4" />
              <Skeleton className="mt-2 h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : cases.length === 0 ? (
        <div className="card mt-6">
          <EmptyState
            icon={<FolderOpen size={24} />}
            title={hasFilters ? 'No cases match your filters' : 'No cases yet'}
            message={
              hasFilters
                ? 'Try widening the date range, clearing the search, or picking a different status.'
                : 'When you raise a concern through UniResolve it will be listed here with live status.'
            }
            action={
              hasFilters ? (
                <button className="btn-secondary" onClick={resetFilters}>Clear all filters</button>
              ) : (
                <button className="btn-primary" onClick={() => navigate('/new-concern')}>
                  Raise a New Concern
                </button>
              )
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4">
            {pageCases.map((c) => (
              <div
                key={c.id}
                className="card group p-5 transition-all hover:-translate-y-0.5 hover:shadow-card-hover"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-teal-600">{c.reference}</span>
                  <StatusBadge status={c.status} />
                  <PriorityBadge priority={c.priority} />
                  <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-navy-400">
                    <Calendar size={13} /> {formatDate(c.createdAt)}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-navy-600">{c.summary}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-navy-400">
                      <Building2 size={13} className="text-navy-300" />
                      {c.departments.length} linked department{c.departments.length !== 1 && 's'}
                    </span>
                    <div className="hidden items-center gap-1.5 sm:flex">
                      {c.departments.slice(0, 3).map((d) => (
                        <span
                          key={d.code}
                          className="rounded-md bg-navy-50 px-2 py-0.5 text-[10px] font-bold text-navy-500"
                          title={d.name}
                        >
                          {d.code}
                        </span>
                      ))}
                    </div>
                  </div>
                  <Link
                    to={`/cases/${c.reference}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-navy-50 px-4 py-2 text-xs font-bold text-navy-700 transition-colors group-hover:bg-teal-500 group-hover:text-white"
                  >
                    View details <ChevronRight size={14} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <Pagination page={page} pageCount={pageCount} onChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}
