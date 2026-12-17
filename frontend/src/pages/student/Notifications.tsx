import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  FileText,
  Info,
  Settings2,
  AlertCircle,
} from 'lucide-react';
import type { Notification } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { fetchNotifications, markAllAsRead, markAsRead } from '../../services/notificationService';
import { EmptyState, Skeleton } from '../../components/ui';
import { timeAgo, formatDateTime } from '../../utils/format';

const CATEGORY_META: Record<Notification['category'], { icon: typeof Bell; label: string; classes: string }> = {
  case: { icon: FileText, label: 'Case update', classes: 'bg-teal-50 text-teal-600' },
  status: { icon: Info, label: 'Status', classes: 'bg-sky-50 text-sky-600' },
  action: { icon: AlertCircle, label: 'Action required', classes: 'bg-amber-50 text-amber-600' },
  system: { icon: Settings2, label: 'System', classes: 'bg-navy-50 text-navy-500' },
};

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[] | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [markingAll, setMarkingAll] = useState(false);

  const refresh = async () => {
    if (!user) return;
    const list = await fetchNotifications(user);
    setNotifications(list);
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) return null;

  const list = (notifications ?? []).filter((n) => (filter === 'unread' ? !n.read : true));
  const unreadCount = (notifications ?? []).filter((n) => !n.read).length;

  const onMarkRead = async (id: string) => {
    await markAsRead(id);
    setNotifications((prev) =>
      prev ? prev.map((n) => (n.id === id ? { ...n, read: true } : n)) : prev,
    );
  };

  const onMarkAll = async () => {
    setMarkingAll(true);
    await markAllAsRead(user);
    setNotifications((prev) => prev ? prev.map((n) => ({ ...n, read: true })) : prev);
    setMarkingAll(false);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-navy-700">Notifications</h2>
          <p className="mt-1 text-sm text-navy-400">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}` : 'You are all caught up'}
          </p>
        </div>
        <div className="flex gap-2.5">
          <div className="flex rounded-xl bg-navy-50 p-1">
            {(['all', 'unread'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold capitalize transition-colors ${
                  filter === f ? 'bg-white text-navy-700 shadow-sm' : 'text-navy-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          {unreadCount > 0 && (
            <button className="btn-secondary" onClick={onMarkAll} disabled={markingAll}>
              <CheckCheck size={15} /> Mark all read
            </button>
          )}
        </div>
      </div>

      {notifications === null ? (
        <div className="mt-6 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card p-4">
              <div className="flex gap-4">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-1/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="card mt-6">
          <EmptyState
            icon={<BellOff size={24} />}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            message={
              filter === 'unread'
                ? 'You have read everything. New case activity will appear here.'
                : 'When departments post updates on your cases, you will be notified here.'
            }
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {list.map((n) => {
            const cat = CATEGORY_META[n.category];
            const Icon = cat.icon;
            return (
              <li
                key={n.id}
                className={`card p-4 transition-all hover:shadow-card-hover ${
                  !n.read ? 'border-l-4 border-l-teal-500' : ''
                }`}
              >
                <div className="flex gap-4">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cat.classes}`}>
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`text-sm ${n.read ? 'font-semibold text-navy-600' : 'font-bold text-navy-700'}`}>
                        {n.title}
                      </p>
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${cat.classes}`}>
                        {cat.label}
                      </span>
                      {!n.read && <span className="h-2 w-2 rounded-full bg-teal-500" aria-label="Unread" />}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-navy-400">{n.body}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                      <span title={formatDateTime(n.createdAt)} className="text-navy-300">{timeAgo(n.createdAt)}</span>
                      {n.caseReference && (
                        <Link
                          to={`/cases/${n.caseReference}`}
                          className="font-bold text-teal-600 hover:text-teal-700"
                        >
                          {n.caseReference} →
                        </Link>
                      )}
                      {!n.read && (
                        <button
                          onClick={() => onMarkRead(n.id)}
                          className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-navy-50 px-3 py-1.5 font-semibold text-navy-500 hover:bg-navy-100"
                        >
                          <Check size={13} /> Mark as read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
