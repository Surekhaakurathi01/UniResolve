import { useEffect, useState } from 'react';
import { Activity, Building2, Loader2, Shield, User } from 'lucide-react';
import type { ActivityLog } from '../../types';
import { fetchActivityLogs } from '../../services/adminService';
import { formatDateTime } from '../../utils/format';

export default function AdminActivity() {
  const [logs, setLogs] = useState<ActivityLog[] | null>(null);

  useEffect(() => { fetchActivityLogs().then(setLogs); }, []);

  if (!logs) {
    return (
      <div className="flex items-center justify-center py-20 text-navy-400">
        <Loader2 size={24} className="animate-spin mr-2" /> Loading activity log…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold text-navy-700">Activity Log</h2>
        <p className="mt-1 text-sm text-navy-400">All platform actions recorded with actor, timestamp and entity.</p>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-navy-50 px-5 py-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
            <Activity size={15} className="text-teal-500" /> Platform Activity
          </h3>
          <span className="text-xs text-navy-400">{logs.length} entries</span>
        </div>
        <ul className="divide-y divide-navy-50">
          {logs.map(log => {
            const Icon = log.actorRole === 'admin' ? Shield : log.actorRole === 'officer' ? Building2 : User;
            const color = log.actorRole === 'admin'
              ? 'bg-purple-100 text-purple-700'
              : log.actorRole === 'officer'
              ? 'bg-indigo-100 text-indigo-700'
              : 'bg-sky-100 text-sky-700';
            return (
              <li key={log.id} className="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-navy-50/30">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${color}`}>
                  <Icon size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-navy-700">{log.action}</p>
                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${color}`}>{log.actorRole}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-navy-500">
                    By <span className="font-semibold">{log.actor}</span> · {log.entity} #{log.entityId}
                  </p>
                  <p className="mt-0.5 text-xs text-navy-400">{formatDateTime(log.timestamp)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
