import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, AlertTriangle, ArrowRight, BarChart3, Building2,
  CheckCircle2, Clock, FolderOpen, Loader2, RefreshCw,
  Shield, TrendingUp, Users,
} from 'lucide-react';
import type { ActivityLog, PlatformStats } from '../../types';
import { fetchActivityLogs, fetchPlatformStats } from '../../services/adminService';
import { timeAgo } from '../../utils/format';

function KPI({
  icon: Icon, label, value, sub, tone,
}: {
  icon: typeof Clock; label: string; value: string | number; sub?: string;
  tone: 'navy' | 'teal' | 'amber' | 'red' | 'sky' | 'indigo' | 'slate';
}) {
  const tones: Record<string, string> = {
    navy: 'bg-navy-50 text-navy-600', teal: 'bg-teal-50 text-teal-600',
    amber: 'bg-amber-50 text-amber-600', red: 'bg-red-50 text-red-600',
    sky: 'bg-sky-50 text-sky-600', indigo: 'bg-indigo-50 text-indigo-600',
    slate: 'bg-slate-50 text-slate-600',
  };
  return (
    <div className="card p-5 transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}><Icon size={18} /></div>
      <p className="mt-3 text-2xl font-extrabold text-navy-700">
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      <p className="text-sm font-semibold text-navy-600">{label}</p>
      {sub && <p className="mt-0.5 text-xs text-navy-400">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    const [s, l] = await Promise.all([fetchPlatformStats(), fetchActivityLogs()]);
    setStats(s); setLogs(l); setLoading(false);
  };
  useEffect(() => { refresh(); }, []);

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center py-20 text-navy-400">
        <Loader2 size={28} className="animate-spin mr-3" /> Loading platform data…
      </div>
    );
  }

  const resolutionRate = Math.round((stats.resolvedCases / Math.max(stats.totalCases, 1)) * 100);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-700">Platform Overview</h2>
          <p className="mt-1 text-sm text-navy-400">Real-time statistics across all departments and student cases.</p>
        </div>
        <button className="btn-secondary" onClick={refresh}><RefreshCw size={15} /> Refresh</button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-7">
        <KPI icon={Users} label="Students" value={stats.totalStudents} sub="Registered accounts" tone="navy" />
        <KPI icon={Shield} label="Officers" value={stats.totalOfficers} sub="Across all departments" tone="indigo" />
        <KPI icon={FolderOpen} label="Total Cases" value={stats.totalCases} tone="sky" />
        <KPI icon={TrendingUp} label="Requests" value={stats.totalRequests} sub="Dept requests raised" tone="amber" />
        <KPI icon={CheckCircle2} label="Resolved" value={stats.resolvedCases} sub={`${resolutionRate}% rate`} tone="teal" />
        <KPI icon={Clock} label="Pending" value={stats.pendingCases} tone="slate" />
        <KPI icon={AlertTriangle} label="Overdue" value={stats.overdueRequests} sub="Past target date" tone="red" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Department performance */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-navy-50 px-5 py-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
              <Building2 size={15} className="text-teal-500" /> Department Performance
            </h3>
            <Link to="/admin/analytics" className="text-xs font-semibold text-teal-600 hover:text-teal-700">
              Full analytics <ArrowRight size={12} className="inline" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-navy-50/40">
                <tr>
                  {['Department', 'Total', 'Active', 'Resolved', 'Avg Days', 'Rate'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-navy-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-50">
                {stats.departments.map(d => (
                  <tr key={d.code} className="hover:bg-navy-50/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-navy-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-teal-300">{d.code}</span>
                        <span className="whitespace-nowrap text-sm font-medium text-navy-700">{d.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-navy-700">{d.total}</td>
                    <td className="px-4 py-3 font-semibold text-amber-600">{d.inProgress + d.submitted + d.acknowledged}</td>
                    <td className="px-4 py-3 font-semibold text-teal-600">{d.resolved}</td>
                    <td className="px-4 py-3 text-navy-500">{d.avgResolutionDays}d</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-navy-50">
                          <div className="h-full rounded-full bg-teal-500 transition-all duration-500" style={{ width: `${d.resolutionRate}%` }} />
                        </div>
                        <span className="text-xs font-semibold text-navy-500">{d.resolutionRate}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent activity */}
        <div className="card">
          <div className="flex items-center justify-between border-b border-navy-50 px-5 py-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
              <Activity size={15} className="text-teal-500" /> Recent Activity
            </h3>
            <Link to="/admin/activity" className="text-xs font-semibold text-teal-600 hover:text-teal-700">View all</Link>
          </div>
          <ul className="divide-y divide-navy-50">
            {logs.slice(0, 8).map(log => (
              <li key={log.id} className="px-4 py-3">
                <div className="flex items-start gap-2.5">
                  <div className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    log.actorRole === 'admin' ? 'bg-indigo-100 text-indigo-700'
                      : log.actorRole === 'officer' ? 'bg-teal-100 text-teal-700'
                      : 'bg-sky-100 text-sky-700'
                  }`}>
                    {log.actor.split(' ').map(w => w[0]).slice(0, 2).join('')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-xs font-medium text-navy-700">{log.action}</p>
                    <p className="text-xs text-navy-400">{log.actor} · {timeAgo(log.timestamp)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Quick nav */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: BarChart3, label: 'Full Analytics', desc: 'Charts, trends and comparisons', to: '/admin/analytics', tone: 'bg-indigo-50 text-indigo-600' },
          { icon: Users, label: 'Manage Accounts', desc: 'Students, officers and admins', to: '/admin/accounts', tone: 'bg-sky-50 text-sky-600' },
          { icon: Activity, label: 'Activity Log', desc: 'All platform actions', to: '/admin/activity', tone: 'bg-amber-50 text-amber-600' },
          { icon: Building2, label: 'Routing Rules', desc: 'Department routing config', to: '/admin/routing', tone: 'bg-teal-50 text-teal-600' },
        ].map(({ icon: Icon, label, desc, to, tone }) => (
          <Link key={to} to={to} className="card group flex items-center gap-4 p-4 transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={20} /></div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-navy-700">{label}</p>
              <p className="text-xs text-navy-400">{desc}</p>
            </div>
            <ArrowRight size={15} className="shrink-0 text-navy-300 transition-colors group-hover:text-teal-500" />
          </Link>
        ))}
      </div>
    </div>
  );
}
