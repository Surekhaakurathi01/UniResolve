import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, CheckCircle2, Clock,
  HelpCircle, InboxIcon, Loader2, RefreshCw, TrendingUp
} from 'lucide-react';
import type { DeptRequest } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { fetchDeptRequests } from '../../services/deptService';
import { CHILD_STATUS_META, PRIORITY_META, formatDate, timeAgo } from '../../utils/format';
import ChildStatusBadge from '../../components/ChildStatusBadge';

function StatCard({ icon: Icon, label, value, tone, hint }: {
  icon: typeof Clock; label: string; value: number; tone: 'navy'|'teal'|'amber'|'orange'|'sky'|'red'|'slate'; hint?: string;
}) {
  const tones = {
    navy: 'bg-navy-50 text-navy-600', teal: 'bg-teal-50 text-teal-600',
    amber: 'bg-amber-50 text-amber-600', orange: 'bg-orange-50 text-orange-600',
    sky: 'bg-sky-50 text-sky-600', red: 'bg-red-50 text-red-600', slate: 'bg-slate-50 text-slate-600',
  };
  return (
    <div className="card p-4 transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={18} /></div>
      <p className="mt-3 text-2xl font-extrabold text-navy-700">{value}</p>
      <p className="text-sm font-semibold text-navy-600">{label}</p>
      {hint && <p className="mt-0.5 text-xs text-navy-400">{hint}</p>}
    </div>
  );
}

/** Last 6 months of submissions + resolutions, computed from requests. */
function monthlyTrend(requests: DeptRequest[]) {
  const months: { label: string; submitted: number; resolved: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      label: d.toLocaleDateString('en-GB', { month: 'short' }),
      submitted: requests.filter(r => {
        const s = new Date(r.submittedAt);
        return s.getMonth() === d.getMonth() && s.getFullYear() === d.getFullYear();
      }).length,
      resolved: requests.filter(r => {
        const s = new Date(r.updatedAt);
        return ['RESOLVED', 'CLOSED'].includes(r.status) && s.getMonth() === d.getMonth() && s.getFullYear() === d.getFullYear();
      }).length,
    });
  }
  return months;
}

export default function DeptDashboard() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<DeptRequest[] | null>(null);

  useEffect(() => {
    if (!user?.departmentCode) return;
    fetchDeptRequests(user.departmentCode).then(setRequests);
  }, [user]);

  if (!user) return null;
  const deptCode = user.departmentCode ?? '';
  const loading = requests === null;

  const count = (status: string) => (requests ?? []).filter(r => r.status === status).length;
  const overdue = (requests ?? []).filter(r => new Date(r.targetDate) < new Date() && !['RESOLVED','CLOSED','REJECTED'].includes(r.status)).length;
  const pendingActions = (requests ?? []).filter(r => r.status === 'NEEDS_INFORMATION' || (new Date(r.targetDate) < new Date() && !['RESOLVED','CLOSED','REJECTED'].includes(r.status)));
  const recent = (requests ?? []).slice(0, 5);

  // Status distribution data
  const statusDist = [
    { label: 'Submitted', count: count('SUBMITTED'), color: 'bg-sky-400' },
    { label: 'Acknowledged', count: count('ACKNOWLEDGED'), color: 'bg-indigo-400' },
    { label: 'In Progress', count: count('IN_PROGRESS'), color: 'bg-amber-400' },
    { label: 'Needs Info', count: count('NEEDS_INFORMATION'), color: 'bg-orange-400' },
    { label: 'Resolved', count: count('RESOLVED'), color: 'bg-teal-500' },
    { label: 'Rejected', count: count('REJECTED'), color: 'bg-red-400' },
    { label: 'Closed', count: count('CLOSED'), color: 'bg-slate-400' },
  ];
  const maxCount = Math.max(...statusDist.map(s => s.count), 1);

  const trend = monthlyTrend(requests ?? []);
  const maxTrend = Math.max(...trend.map(m => Math.max(m.submitted, m.resolved)), 1);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Welcome */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-teal-600">Department Workspace</p>
          <h2 className="mt-0.5 text-2xl font-extrabold text-navy-700">
            {user.department}
          </h2>
          <p className="mt-1 text-sm text-navy-400">
            {loading ? 'Loading…' : `${(requests ?? []).length} total requests · ${overdue} overdue`}
          </p>
        </div>
        <button className="btn-secondary" onClick={() => { setRequests(null); fetchDeptRequests(deptCode).then(setRequests); }} aria-label="Refresh">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-navy-400"><Loader2 size={24} className="animate-spin mr-2" /> Loading…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-7">
            <StatCard icon={InboxIcon} label="Total" value={(requests ?? []).length} tone="navy" />
            <StatCard icon={TrendingUp} label="New" value={count('SUBMITTED')} tone="sky" hint="Awaiting acknowledgement" />
            <StatCard icon={CheckCircle2} label="Acknowledged" value={count('ACKNOWLEDGED')} tone="slate" />
            <StatCard icon={Clock} label="In Progress" value={count('IN_PROGRESS')} tone="amber" />
            <StatCard icon={HelpCircle} label="Needs Info" value={count('NEEDS_INFORMATION')} tone="orange" hint="Student to respond" />
            <StatCard icon={CheckCircle2} label="Resolved" value={count('RESOLVED') + count('CLOSED')} tone="teal" />
            <StatCard icon={AlertTriangle} label="Overdue" value={overdue} tone="red" hint="Past target date" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent requests */}
            <div className="card lg:col-span-2">
              <div className="flex items-center justify-between border-b border-navy-50 px-5 py-4">
                <h3 className="text-sm font-bold text-navy-700">Recent Requests</h3>
                <Link to="/dept/requests" className="text-xs font-semibold text-teal-600 hover:text-teal-700">View all <ArrowRight size={12} className="inline" /></Link>
              </div>
              <ul className="divide-y divide-navy-50">
                {recent.map(r => {
                  const isOverdue = new Date(r.targetDate) < new Date() && !['RESOLVED','CLOSED','REJECTED'].includes(r.status);
                  return (
                    <li key={r.id} className="group hover:bg-navy-50/40 transition-colors">
                      <Link to={`/dept/requests/${r.id}`} className="flex items-center gap-3 p-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-teal-600">{r.requestNumber}</span>
                            <ChildStatusBadge status={r.status} />
                            {isOverdue && <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-600">OVERDUE</span>}
                          </div>
                          <p className="mt-1 text-xs text-navy-500 line-clamp-1">{r.concernTitle}</p>
                          <p className="mt-0.5 text-xs text-navy-400">{r.studentName} · {timeAgo(r.updatedAt)}</p>
                        </div>
                        <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${PRIORITY_META[r.priority].classes}`}>{PRIORITY_META[r.priority].label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Status distribution */}
            <div className="card p-5">
              <h3 className="text-sm font-bold text-navy-700 mb-4">Status Distribution</h3>
              <div className="space-y-3">
                {statusDist.map(s => (
                  <div key={s.label}>
                    <div className="flex justify-between text-xs font-medium text-navy-500 mb-1">
                      <span>{s.label}</span><span className="font-bold text-navy-700">{s.count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-navy-50">
                      <div className={`h-full rounded-full ${s.color} transition-all duration-500`} style={{ width: `${(s.count / maxCount) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Monthly trend */}
          <div className="card p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-700">Monthly Trend</h3>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-navy-400">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-navy-400" /> Submitted</span>
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-teal-500" /> Resolved</span>
              </div>
            </div>
            <div className="flex items-end gap-4 sm:gap-8">
              {trend.map(m => (
                <div key={m.label} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-32 w-full items-end justify-center gap-2">
                    <div className="w-6 rounded-t-md bg-navy-400 transition-all duration-500" style={{ height: `${Math.max((m.submitted / maxTrend) * 100, m.submitted > 0 ? 6 : 2)}%` }} title={`${m.submitted} submitted`} />
                    <div className="w-6 rounded-t-md bg-teal-500 transition-all duration-500" style={{ height: `${Math.max((m.resolved / maxTrend) * 100, m.resolved > 0 ? 6 : 2)}%` }} title={`${m.resolved} resolved`} />
                  </div>
                  <span className="text-xs font-semibold text-navy-500">{m.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pending actions */}
          {pendingActions.length > 0 && (
            <div className="card border-l-4 border-l-amber-400 p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700 mb-3">
                <AlertTriangle size={16} className="text-amber-500" /> Pending Actions ({pendingActions.length})
              </h3>
              <div className="space-y-2">
                {pendingActions.slice(0, 5).map(r => {
                  const isOverdue = new Date(r.targetDate) < new Date() && !['RESOLVED','CLOSED','REJECTED'].includes(r.status);
                  return (
                    <Link key={r.id} to={`/dept/requests/${r.id}`}
                      className="flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/50 p-3 hover:bg-amber-50 transition-colors">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-teal-600">{r.requestNumber}</span>
                          <ChildStatusBadge status={r.status} />
                          {isOverdue && <span className="rounded-md bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600">OVERDUE</span>}
                        </div>
                        <p className="mt-0.5 text-xs text-navy-500 line-clamp-1">{r.concernTitle} · {r.studentName}</p>
                      </div>
                      <span className="text-xs font-semibold text-amber-700">
                        {r.status === 'NEEDS_INFORMATION' ? 'Awaiting student' : 'Past deadline'}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
