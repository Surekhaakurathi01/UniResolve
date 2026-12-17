import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  FolderOpen,
  Hourglass,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type { Case, Notification } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { fetchCases } from '../../services/caseService';
import { fetchNotifications } from '../../services/notificationService';
import { EmptyState, PriorityBadge, Skeleton, StatusBadge } from '../../components/ui';
import { STATUS_META, timeAgo, formatDate } from '../../utils/format';

const ACTIVE_STATUSES = ['submitted', 'in_review', 'assigned', 'in_progress'];

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: typeof Activity;
  label: string;
  value: number | string;
  hint: string;
  tone: 'navy' | 'teal' | 'amber' | 'sky';
}) {
  const tones = {
    navy: 'bg-navy-50 text-navy-600',
    teal: 'bg-teal-50 text-teal-600',
    amber: 'bg-amber-50 text-amber-600',
    sky: 'bg-sky-50 text-sky-600',
  };
  return (
    <div className="card p-5 transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon size={19} />
      </div>
      <p className="mt-4 text-3xl font-extrabold tracking-tight text-navy-700">{value}</p>
      <p className="text-sm font-semibold text-navy-600">{label}</p>
      <p className="mt-0.5 text-xs text-navy-400">{hint}</p>
    </div>
  );
}

function CaseRowSkeleton() {
  return (
    <div className="flex items-center gap-4 p-4">
      <Skeleton className="h-10 w-10 rounded-xl" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-1/3" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <Skeleton className="h-6 w-20 rounded-full" />
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [cases, setCases] = useState<Case[] | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    fetchCases(user).then((c) => alive && setCases(c));
    fetchNotifications(user).then((n) => alive && setNotifications(n));
    return () => {
      alive = false;
    };
  }, [user]);

  if (!user) return null;

  const loading = cases === null;
  const total = cases?.length ?? 0;
  const active = cases?.filter((c) => ACTIVE_STATUSES.includes(c.status)).length ?? 0;
  const resolved = cases?.filter((c) => c.status === 'resolved' || c.status === 'closed').length ?? 0;
  const pendingAction = cases?.filter((c) =>
    c.departments.some((d) => d.status === 'action_required'),
  ).length ?? 0;
  const recent = (cases ?? []).slice(0, 4);
  const unread = notifications.filter((n) => !n.read);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Welcome + quick action */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="animate-slide-up">
          <p className="text-sm font-medium text-teal-600">{greeting}</p>
          <h2 className="mt-0.5 text-2xl font-extrabold tracking-tight text-navy-700 sm:text-3xl">
            {user.fullName.split(' ')[0]} 👋
          </h2>
          <p className="mt-1 text-sm text-navy-400">
            {active > 0
              ? `You have ${active} active ${active === 1 ? 'case' : 'cases'} being worked on.`
              : 'All your cases are settled. Raise a concern any time you need help.'}
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link to="/new-concern-ai" className="btn-primary">
            <Sparkles size={16} /> AI Concern
          </Link>
          <Link to="/new-concern" className="btn-secondary">
            <Plus size={17} /> Quick Concern
          </Link>
          <button
            className="btn-secondary"
            onClick={() => {
              setCases(null);
              fetchCases(user).then(setCases);
            }}
            aria-label="Refresh cases"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={FolderOpen} label="Total cases" value={total} hint="Raised through UniResolve" tone="navy" />
        <StatCard icon={Clock} label="Active requests" value={active} hint="Being reviewed or worked on" tone="amber" />
        <StatCard icon={CheckCircle2} label="Resolved requests" value={resolved} hint="Resolved or closed" tone="teal" />
        <StatCard icon={Hourglass} label="Pending actions" value={pendingAction} hint="Waiting on your response" tone="sky" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent cases */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-navy-50 px-5 py-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
              <ClipboardList size={17} className="text-teal-500" /> Recent cases
            </h3>
            <Link to="/cases" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700">
              View all <ArrowRight size={13} />
            </Link>
          </div>
          {loading ? (
            <div className="divide-y divide-navy-50">
              <CaseRowSkeleton />
              <CaseRowSkeleton />
              <CaseRowSkeleton />
            </div>
          ) : recent.length === 0 ? (
            <EmptyState
              icon={<FileText size={22} />}
              title="No cases yet"
              message="When you raise your first concern it will appear here with live status updates."
              action={
                <Link to="/new-concern" className="btn-primary mt-1">
                  <Plus size={15} /> Raise a New Concern
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-navy-50">
              {recent.map((c) => (
                <li key={c.id} className="group transition-colors hover:bg-navy-50/40">
                  <Link to={`/cases/${c.reference}`} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-600">{c.reference}</span>
                        <StatusBadge status={c.status} />
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-sm text-navy-600">{c.summary}</p>
                      <p className="mt-1 text-xs text-navy-400">
                        Raised {formatDate(c.createdAt)} · {c.departments.length} department{c.departments.length !== 1 && 's'} linked
                      </p>
                    </div>
                    <div className="shrink-0 sm:w-28">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-50">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-500 to-teal-400 transition-all duration-500"
                          style={{ width: `${STATUS_META[c.status].progress}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-right text-[11px] font-medium text-navy-300">
                        {STATUS_META[c.status].progress}%
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Profile card */}
          <div className="card overflow-hidden">
            <div className="h-20 bg-gradient-to-r from-navy-700 to-navy-600" />
            <div className="px-5 pb-5">
              <div className="-mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-500 text-xl font-extrabold text-white ring-4 ring-white">
                {user.avatarInitials}
              </div>
              <p className="mt-3 font-bold text-navy-700">{user.fullName}</p>
              <p className="text-xs text-navy-400">{user.studentId}</p>
              <div className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-navy-400">Program</span>
                  <span className="font-medium text-navy-600">{user.program}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-400">Level</span>
                  <span className="font-medium text-navy-600">{user.year}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-400">Email</span>
                  <span className="flex items-center gap-1.5 font-medium">
                    {user.emailVerified ? (
                      <span className="inline-flex items-center gap-1 text-teal-600"><CheckCircle2 size={13} /> Verified</span>
                    ) : (
                      <span className="text-amber-600">Not verified</span>
                    )}
                  </span>
                </div>
              </div>
              <Link to="/profile" className="btn-secondary mt-4 w-full">View full profile</Link>
            </div>
          </div>

          {/* Notifications preview */}
          <div className="card">
            <div className="flex items-center justify-between border-b border-navy-50 px-5 py-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
                <Bell size={16} className="text-teal-500" /> Notifications
              </h3>
              {unread.length > 0 && (
                <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-700">
                  {unread.length} new
                </span>
              )}
            </div>
            {notifications.length === 0 ? (
              <EmptyState title="All caught up" message="No notifications right now." />
            ) : (
              <ul className="divide-y divide-navy-50">
                {unread.slice(0, 3).map((n) => (
                  <li key={n.id}>
                    <Link to="/notifications" className="block p-4 transition-colors hover:bg-navy-50/40">
                      <p className="text-sm font-semibold text-navy-700">{n.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-navy-400">{n.body}</p>
                      <p className="mt-1 text-[11px] font-medium text-teal-600">{timeAgo(n.createdAt)}</p>
                    </Link>
                  </li>
                ))}
                {unread.length === 0 && (
                  <li className="p-4 text-sm text-navy-400">No unread notifications.</li>
                )}
              </ul>
            )}
            <div className="border-t border-navy-50 p-3">
              <Link to="/notifications" className="btn-ghost w-full text-xs">
                View all notifications <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
