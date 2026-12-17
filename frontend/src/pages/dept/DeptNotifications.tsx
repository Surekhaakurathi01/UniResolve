import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellOff, Check, CheckCheck } from 'lucide-react';
import type { OfficerNotification } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { fetchOfficerNotifications, markOfficerNotificationRead } from '../../services/deptService';
import { EmptyState, Skeleton } from '../../components/ui';
import { timeAgo } from '../../utils/format';

const CAT_META: Record<OfficerNotification['category'], { label: string; classes: string }> = {
  new_request: { label: 'New Request', classes: 'bg-sky-50 text-sky-700' },
  clarification_reply: { label: 'Clarification', classes: 'bg-teal-50 text-teal-700' },
  reminder: { label: 'Reminder', classes: 'bg-amber-50 text-amber-700' },
  overdue: { label: 'Overdue Alert', classes: 'bg-red-50 text-red-700' },
  assignment: { label: 'Assignment', classes: 'bg-indigo-50 text-indigo-700' },
};

export default function DeptNotifications() {
  const { user } = useAuth();
  const [notifs, setNotifs] = useState<OfficerNotification[] | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const refresh = async () => {
    if (!user) return;
    const list = await fetchOfficerNotifications(user.id);
    setNotifs(list);
  };

  useEffect(() => { refresh(); }, [user]); // eslint-disable-line

  if (!user) return null;
  const list = (notifs ?? []).filter(n => filter === 'unread' ? !n.read : true);
  const unread = (notifs ?? []).filter(n => !n.read).length;

  const onRead = async (id: string) => {
    await markOfficerNotificationRead(user.id, id);
    setNotifs(prev => prev ? prev.map(n => n.id === id ? { ...n, read: true } : n) : prev);
  };

  const onReadAll = async () => {
    const all = notifs ?? [];
    await Promise.all(all.filter(n => !n.read).map(n => markOfficerNotificationRead(user.id, n.id)));
    setNotifs(prev => prev ? prev.map(n => ({ ...n, read: true })) : prev);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-navy-700">Notifications</h2>
          <p className="text-sm text-navy-400 mt-1">{unread > 0 ? `${unread} unread` : 'All caught up'}</p>
        </div>
        <div className="flex gap-2">
          <div className="flex rounded-xl bg-navy-50 p-1">
            {(['all','unread'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-4 py-1.5 text-xs font-bold capitalize transition-colors ${filter === f ? 'bg-white text-navy-700 shadow-sm' : 'text-navy-400'}`}>{f}</button>
            ))}
          </div>
          {unread > 0 && <button className="btn-secondary text-xs" onClick={onReadAll}><CheckCheck size={14} /> Mark all read</button>}
        </div>
      </div>

      {notifs === null ? (
        <div className="space-y-3">{[0,1,2].map(i => <div key={i} className="card p-4"><Skeleton className="h-4 w-full mb-2" /><Skeleton className="h-3 w-2/3" /></div>)}</div>
      ) : list.length === 0 ? (
        <div className="card"><EmptyState icon={<BellOff size={22} />} title={filter === 'unread' ? 'No unread notifications' : 'No notifications'} message="New request and status updates will appear here." /></div>
      ) : (
        <ul className="space-y-3">
          {list.map(n => (
            <li key={n.id} className={`card p-4 transition-all hover:shadow-card-hover ${!n.read ? 'border-l-4 border-l-teal-500' : ''}`}>
              <div className="flex gap-3">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${CAT_META[n.category].classes}`}><Bell size={16} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className={`text-sm ${n.read ? 'font-semibold text-navy-600' : 'font-bold text-navy-700'}`}>{n.title}</p>
                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${CAT_META[n.category].classes}`}>{CAT_META[n.category].label}</span>
                    {!n.read && <span className="h-2 w-2 rounded-full bg-teal-500" />}
                  </div>
                  <p className="mt-1 text-sm text-navy-400">{n.body}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                    <span className="text-navy-300">{timeAgo(n.createdAt)}</span>
                    {n.requestNumber && <Link to={`/dept/requests/${n.requestNumber}`} className="font-bold text-teal-600 hover:text-teal-700">{n.requestNumber} →</Link>}
                    {!n.read && <button onClick={() => onRead(n.id)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-navy-50 px-3 py-1.5 font-semibold text-navy-500 hover:bg-navy-100 text-xs"><Check size={12} /> Mark read</button>}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
