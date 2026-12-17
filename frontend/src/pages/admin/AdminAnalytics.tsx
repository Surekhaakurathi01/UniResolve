import { useEffect, useState } from 'react';
import { BarChart3, Loader2, TrendingUp } from 'lucide-react';
import type { PlatformStats } from '../../types';
import { fetchPlatformStats } from '../../services/adminService';

function DonutChart({ segments }: { segments: { status: string; count: number; color: string }[] }) {
  const total = segments.reduce((s, x) => s + x.count, 0);
  let cum = 0;
  const gradient = segments.map(s => {
    const pct = (s.count / Math.max(total, 1)) * 100;
    const part = `${s.color} ${cum.toFixed(1)}% ${(cum + pct).toFixed(1)}%`;
    cum += pct;
    return part;
  }).join(', ');

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative shrink-0" style={{ width: 148, height: 148 }}>
        <div className="rounded-full" style={{ width: 148, height: 148, background: `conic-gradient(${gradient})` }} />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full bg-white">
            <span className="text-lg font-extrabold text-navy-700">{total.toLocaleString()}</span>
            <span className="text-[10px] text-navy-400">total</span>
          </div>
        </div>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2">
        {segments.map(s => (
          <div key={s.status} className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="text-xs text-navy-600">{s.status}</span>
            <span className="ml-auto text-xs font-bold text-navy-700">{s.count.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminAnalytics() {
  const [stats, setStats] = useState<PlatformStats | null>(null);

  useEffect(() => { fetchPlatformStats().then(setStats); }, []);

  if (!stats) {
    return (
      <div className="flex items-center justify-center py-20 text-navy-400">
        <Loader2 size={28} className="animate-spin mr-3" /> Loading analytics…
      </div>
    );
  }

  const maxMonthly = Math.max(...stats.monthlyTrend.map(m => m.cases), 1);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-navy-700">Platform Analytics</h2>
        <p className="mt-1 text-sm text-navy-400">Platform-wide trends, department performance and resolution metrics.</p>
      </div>

      {/* Monthly trend */}
      <div className="card p-6">
        <h3 className="mb-6 flex items-center gap-2 text-sm font-bold text-navy-700">
          <TrendingUp size={16} className="text-teal-500" /> Monthly Trend — Cases Submitted vs Resolved
        </h3>
        <div className="flex items-end gap-3 overflow-x-auto pb-2" style={{ minHeight: 140 }}>
          {stats.monthlyTrend.map(m => {
            const h = Math.round((m.cases / maxMonthly) * 100);
            const rh = Math.round((m.resolved / maxMonthly) * 100);
            return (
              <div key={m.month} className="flex min-w-[52px] flex-1 flex-col items-center gap-1">
                <span className="text-xs font-bold text-navy-700">{m.cases}</span>
                <div className="flex w-full items-end justify-center gap-1" style={{ height: 100 }}>
                  <div className="w-5 rounded-t-lg bg-navy-200 transition-all duration-700" style={{ height: h }} title={`Submitted: ${m.cases}`} />
                  <div className="w-5 rounded-t-lg bg-teal-500 transition-all duration-700" style={{ height: rh }} title={`Resolved: ${m.resolved}`} />
                </div>
                <span className="text-[10px] text-navy-400">{m.month}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-4">
          <div className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-navy-200" /><span className="text-xs text-navy-500">Submitted</span></div>
          <div className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-teal-500" /><span className="text-xs text-navy-500">Resolved</span></div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Donut chart */}
        <div className="card p-6">
          <h3 className="mb-5 text-sm font-bold text-navy-700">Request Status Breakdown</h3>
          <DonutChart segments={stats.statusBreakdown} />
        </div>

        {/* Dept distribution */}
        <div className="card p-6">
          <h3 className="mb-4 text-sm font-bold text-navy-700">Department Request Distribution</h3>
          <div className="space-y-3">
            {stats.departments.map(d => {
              const pct = Math.round((d.total / Math.max(stats.totalRequests, 1)) * 100);
              return (
                <div key={d.code}>
                  <div className="mb-1 flex justify-between text-xs font-medium text-navy-500">
                    <span className="flex items-center gap-1.5">
                      <span className="rounded bg-navy-700 px-1.5 py-0.5 font-mono text-[9px] font-bold text-teal-300">{d.code}</span>
                      {d.name}
                    </span>
                    <span className="font-bold text-navy-700">{d.total} ({pct}%)</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-navy-50">
                    <div className="h-full rounded-full bg-teal-500 transition-all duration-700" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full comparison table */}
      <div className="card">
        <div className="border-b border-navy-50 px-5 py-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
            <BarChart3 size={15} className="text-teal-500" /> Department Comparison
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-navy-50/40">
              <tr>
                {['Dept', 'Total', 'Submitted', 'Acknowledged', 'In Progress', 'Needs Info', 'Resolved', 'Rejected', 'Overdue', 'Avg Days', 'Rate'].map(h => (
                  <th key={h} className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-navy-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-50">
              {stats.departments.map(d => (
                <tr key={d.code} className="hover:bg-navy-50/30">
                  <td className="px-3 py-3"><span className="rounded bg-navy-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-teal-300">{d.code}</span></td>
                  <td className="px-3 py-3 font-bold text-navy-700">{d.total}</td>
                  <td className="px-3 py-3 text-sky-600">{d.submitted}</td>
                  <td className="px-3 py-3 text-indigo-600">{d.acknowledged}</td>
                  <td className="px-3 py-3 text-amber-600">{d.inProgress}</td>
                  <td className="px-3 py-3 text-orange-600">{d.needsInfo}</td>
                  <td className="px-3 py-3 font-semibold text-teal-600">{d.resolved}</td>
                  <td className="px-3 py-3 text-red-500">{d.rejected}</td>
                  <td className="px-3 py-3 font-semibold text-red-600">{d.overdue}</td>
                  <td className="px-3 py-3 text-navy-500">{d.avgResolutionDays}d</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1.5">
                      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-navy-50">
                        <div className="h-full rounded-full bg-teal-500" style={{ width: `${d.resolutionRate}%` }} />
                      </div>
                      <span className="text-xs font-bold text-navy-600">{d.resolutionRate}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
