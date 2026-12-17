import { useEffect, useState } from 'react';
import { CheckCircle2, Search, Shield, UserCheck, UserX, X } from 'lucide-react';
import type { ManagedAccount, Role } from '../../types';
import { fetchManagedAccounts, toggleAccountStatus } from '../../services/adminService';
import { Skeleton, SpinnerButton } from '../../components/ui';
import { formatDate, timeAgo } from '../../utils/format';

const ROLE_META: Record<Role, { label: string; classes: string }> = {
  student: { label: 'Student', classes: 'bg-sky-50 text-sky-700' },
  officer: { label: 'Officer', classes: 'bg-indigo-50 text-indigo-700' },
  admin: { label: 'Admin', classes: 'bg-purple-50 text-purple-700' },
};

const STATUS_META = {
  active: { label: 'Active', classes: 'bg-teal-50 text-teal-700', Icon: CheckCircle2 },
  inactive: { label: 'Inactive', classes: 'bg-slate-50 text-slate-600', Icon: UserX },
  suspended: { label: 'Suspended', classes: 'bg-red-50 text-red-700', Icon: UserX },
};

export default function AdminAccounts() {
  const [accounts, setAccounts] = useState<ManagedAccount[] | null>(null);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'suspended'>('all');
  const [modal, setModal] = useState<{ account: ManagedAccount; newStatus: 'active' | 'inactive' | 'suspended' } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchManagedAccounts().then(setAccounts); }, []);

  const filtered = (accounts ?? []).filter(a => {
    if (roleFilter !== 'all' && a.role !== roleFilter) return false;
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (query) {
      const q = query.toLowerCase();
      return a.fullName.toLowerCase().includes(q) || a.email.toLowerCase().includes(q) || (a.department ?? '').toLowerCase().includes(q);
    }
    return true;
  });

  const doToggle = async () => {
    if (!modal) return;
    setSaving(true);
    const updated = await toggleAccountStatus(modal.account.id, modal.newStatus);
    setAccounts(prev => prev ? prev.map(a => a.id === updated.id ? updated : a) : prev);
    setModal(null);
    setSaving(false);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-700">Account Management</h2>
          <p className="mt-1 text-sm text-navy-400">
            {accounts === null ? 'Loading…' : `${filtered.length} account${filtered.length !== 1 ? 's' : ''} shown`}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
          <input className="input pl-10" placeholder="Search name, email or department…" value={query} onChange={e => setQuery(e.target.value)} />
          {query && (
            <button className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-300 hover:text-navy-500" onClick={() => setQuery('')}>
              <X size={14} />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex rounded-xl bg-navy-50 p-1 text-xs font-bold">
            {(['all', 'student', 'officer', 'admin'] as const).map(r => (
              <button key={r} onClick={() => setRoleFilter(r)}
                className={`rounded-lg px-3 py-1.5 capitalize transition-colors ${roleFilter === r ? 'bg-white text-navy-700 shadow-sm' : 'text-navy-400'}`}>
                {r === 'all' ? 'All roles' : ROLE_META[r as Role]?.label}
              </button>
            ))}
          </div>
          <select className="input text-xs" value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      {accounts === null ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="card p-4">
              <Skeleton className="mb-2 h-4 w-full" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden border-b border-navy-50 bg-navy-50/50 px-5 py-3 lg:grid lg:grid-cols-[2fr_2fr_1fr_1.5fr_1fr_1fr_auto] lg:gap-3">
            {['Name', 'Email', 'Role', 'Department', 'Status', 'Last Login', 'Actions'].map(h => (
              <span key={h} className="text-xs font-bold uppercase tracking-wider text-navy-400">{h}</span>
            ))}
          </div>
          <ul className="divide-y divide-navy-50">
            {filtered.map(a => {
              const rm = ROLE_META[a.role];
              const sm = STATUS_META[a.status];
              const StatusIcon = sm.Icon;
              return (
                <li key={a.id} className="transition-colors hover:bg-navy-50/30">
                  <div className="flex flex-col gap-2 p-4 lg:grid lg:grid-cols-[2fr_2fr_1fr_1.5fr_1fr_1fr_auto] lg:items-center lg:gap-3">
                    <div>
                      <p className="text-sm font-semibold text-navy-700">{a.fullName}</p>
                      <p className="text-xs text-navy-400">Joined {formatDate(a.createdAt)}</p>
                    </div>
                    <p className="truncate text-sm text-navy-500">{a.email}</p>
                    <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold ${rm.classes}`}>{rm.label}</span>
                    <p className="text-xs text-navy-400">{a.department ?? '—'}</p>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${sm.classes}`}>
                      <StatusIcon size={11} />{sm.label}
                    </span>
                    <p className="text-xs text-navy-400">{a.lastLogin ? timeAgo(a.lastLogin) : 'Never'}</p>
                    <div className="flex gap-1.5">
                      {a.status !== 'active' && (
                        <button title="Activate" className="rounded-lg bg-teal-50 p-1.5 text-teal-700 hover:bg-teal-100"
                          onClick={() => setModal({ account: a, newStatus: 'active' })}>
                          <UserCheck size={14} />
                        </button>
                      )}
                      {a.status !== 'suspended' && a.role !== 'admin' && (
                        <button title="Suspend" className="rounded-lg bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                          onClick={() => setModal({ account: a, newStatus: 'suspended' })}>
                          <UserX size={14} />
                        </button>
                      )}
                      {a.status !== 'inactive' && a.role !== 'admin' && (
                        <button title="Deactivate" className="rounded-lg bg-slate-50 p-1.5 text-slate-600 hover:bg-slate-100"
                          onClick={() => setModal({ account: a, newStatus: 'inactive' })}>
                          <Shield size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm card p-6 animate-slide-up">
            <h3 className="font-bold text-navy-700">Confirm account action</h3>
            <p className="mt-2 text-sm text-navy-400">
              Set <strong>{modal.account.fullName}</strong>'s status to <strong>{modal.newStatus}</strong>?
            </p>
            <div className="mt-5 flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setModal(null)} disabled={saving}>Cancel</button>
              <SpinnerButton loading={saving} className="btn-primary flex-1" onClick={doToggle}>Confirm</SpinnerButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
