import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Calendar, CheckCircle2, ChevronRight, Clock } from 'lucide-react';
import type { DeptRequest } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { fetchDeptRequests } from '../../services/deptService';
import ChildStatusBadge from '../../components/ChildStatusBadge';
import { LoadingBlock } from '../../components/ui';
import { PRIORITY_META, formatDate } from '../../utils/format';

function daysUntil(iso: string): number {
  return Math.ceil((+new Date(iso) - Date.now()) / 86400000);
}

function DeadlineBadge({ days, status }: { days: number; status: string }) {
  const done = ['RESOLVED','CLOSED','REJECTED'].includes(status);
  if (done) return <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 ring-1 ring-teal-200"><CheckCircle2 size={11} className="inline mr-1" />Done</span>;
  if (days < 0) return <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200"><AlertTriangle size={11} className="inline mr-1" />Overdue {Math.abs(days)}d</span>;
  if (days === 0) return <span className="rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-700 ring-1 ring-orange-200"><AlertTriangle size={11} className="inline mr-1" />Due today</span>;
  if (days <= 2) return <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200"><Clock size={11} className="inline mr-1" />{days}d left</span>;
  return <span className="rounded-full bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-500 ring-1 ring-navy-200">{days}d remaining</span>;
}

export default function DeptDeadlines() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<DeptRequest[] | null>(null);

  useEffect(() => {
    if (!user?.departmentCode) return;
    fetchDeptRequests(user.departmentCode).then(setRequests);
  }, [user]);

  if (requests === null) return <LoadingBlock label="Loading deadlines…" />;

  const active = requests.filter(r => !['RESOLVED','CLOSED','REJECTED'].includes(r.status));
  const overdue = active.filter(r => daysUntil(r.targetDate) < 0);
  const dueToday = active.filter(r => daysUntil(r.targetDate) === 0);
  const dueWeek = active.filter(r => { const d = daysUntil(r.targetDate); return d > 0 && d <= 7; });
  const upcoming = active.filter(r => daysUntil(r.targetDate) > 7);

  const sorted = [...requests].sort((a, b) => +new Date(a.targetDate) - +new Date(b.targetDate));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-navy-700">Deadlines & Alerts</h2>
        <p className="text-sm text-navy-400 mt-1">Monitor target dates and escalation status for all requests.</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Overdue', value: overdue.length, icon: AlertTriangle, tone: 'bg-red-50 text-red-600' },
          { label: 'Due Today', value: dueToday.length, icon: Clock, tone: 'bg-orange-50 text-orange-600' },
          { label: 'Due This Week', value: dueWeek.length, icon: Calendar, tone: 'bg-amber-50 text-amber-600' },
          { label: 'Upcoming', value: upcoming.length, icon: CheckCircle2, tone: 'bg-teal-50 text-teal-600' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="card p-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon size={18} /></div>
            <p className="mt-3 text-2xl font-extrabold text-navy-700">{value}</p>
            <p className="text-sm font-semibold text-navy-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Full table */}
      <div className="card overflow-hidden">
        <div className="border-b border-navy-50 px-5 py-4">
          <h3 className="text-sm font-bold text-navy-700">All Requests by Target Date</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-navy-50/50">
              <tr>{['Request', 'Concern', 'Student', 'Status', 'Priority', 'Target Date', 'Deadline', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-navy-400">{h}</th>
              ))}</tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {sorted.map(r => {
                const days = daysUntil(r.targetDate);
                const done = ['RESOLVED','CLOSED','REJECTED'].includes(r.status);
                return (
                  <tr key={r.id} className={`hover:bg-navy-50/30 transition-colors ${!done && days < 0 ? 'bg-red-50/20' : !done && days <= 2 ? 'bg-amber-50/20' : ''}`}>
                    <td className="px-4 py-3"><span className="font-mono text-xs font-bold text-teal-600">{r.requestNumber}</span></td>
                    <td className="px-4 py-3 max-w-[200px]"><p className="line-clamp-1 text-navy-700 font-medium">{r.concernTitle}</p></td>
                    <td className="px-4 py-3"><p className="text-navy-600">{r.studentName}</p></td>
                    <td className="px-4 py-3"><ChildStatusBadge status={r.status} /></td>
                    <td className="px-4 py-3"><span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_META[r.priority].classes}`}>{PRIORITY_META[r.priority].label}</span></td>
                    <td className="px-4 py-3 text-xs text-navy-500">{formatDate(r.targetDate)}</td>
                    <td className="px-4 py-3"><DeadlineBadge days={days} status={r.status} /></td>
                    <td className="px-4 py-3">
                      <Link to={`/dept/requests/${r.id}`} className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 hover:text-teal-700">View <ChevronRight size={12} /></Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
