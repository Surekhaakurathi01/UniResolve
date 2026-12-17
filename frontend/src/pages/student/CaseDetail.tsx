import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CircleDot,
  History,
  Lock,
  Paperclip,
  ShieldCheck,
} from 'lucide-react';
import type { Case } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { fetchCase } from '../../services/caseService';
import { EmptyState, LoadingBlock, PriorityBadge, StatusBadge } from '../../components/ui';
import { STATUS_META, DEPT_STATUS_META, formatDate, formatDateTime } from '../../utils/format';

export default function CaseDetail() {
  const { reference } = useParams<{ reference: string }>();
  const { user } = useAuth();
  const [caseData, setCaseData] = useState<Case | null | undefined>(undefined);

  useEffect(() => {
    if (!user || !reference) return;
    setCaseData(undefined);
    fetchCase(reference, user).then((c) => setCaseData(c));
  }, [user, reference]);

  if (caseData === undefined) return <LoadingBlock label="Loading case…" />;

  if (!caseData) {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="card">
          <EmptyState
            title="Case not found"
            message={`No case with reference "${reference}" belongs to your account. Check the reference or browse your cases.`}
            action={<Link to="/cases" className="btn-primary mt-1">Back to My Cases</Link>}
          />
        </div>
      </div>
    );
  }

  const c = caseData;
  const meta = STATUS_META[c.status];

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-400 hover:text-navy-600">
        <ArrowLeft size={15} /> Back to My Cases
      </Link>

      {/* Header */}
      <div className="card mt-4 overflow-hidden animate-fade-in">
        <div className="h-2 bg-gradient-to-r from-navy-700 via-teal-500 to-teal-300" />
        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-mono text-lg font-extrabold text-navy-700">{c.reference}</h2>
            <StatusBadge status={c.status} />
            <PriorityBadge priority={c.priority} />
          </div>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-navy-600">{c.summary}</p>
          <div className="mt-5">
            <div className="mb-2 flex justify-between text-[11px] font-semibold text-navy-400">
              <span>Submitted {formatDate(c.createdAt)}</span>
              <span>{meta.label} · {meta.progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-navy-50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-navy-600 to-teal-400 transition-all duration-700"
                style={{ width: `${meta.progress}%` }}
              />
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-4 text-xs text-navy-400">
            <span className="inline-flex items-center gap-1.5">
              <Paperclip size={13} />
              {c.hasAttachment ? '1 document attached' : 'No attachments'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 size={13} /> {c.departments.length} linked department{c.departments.length !== 1 && 's'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <History size={13} /> Last update {formatDate(c.updatedAt)}
            </span>
          </div>
        </div>
      </div>

      {/* Privacy note */}
      <div className="mt-4 flex items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-navy-100/60">
        <Lock size={16} className="mt-0.5 shrink-0 text-teal-600" />
        <p className="text-xs leading-relaxed text-navy-400">
          The complete original description of your concern is visible in full only to you and
          to the UniResolve routing system. Each linked department below receives only the
          classified portion relevant to its action.
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* Departments */}
        <div className="card p-6 lg:col-span-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
            <ShieldCheck size={16} className="text-teal-500" /> Linked departments
          </h3>
          <ul className="mt-4 space-y-3">
            {c.departments.map((d) => {
              const sm = DEPT_STATUS_META[d.status];
              return (
                <li key={d.code} className="rounded-2xl border border-navy-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-navy-700">{d.name}</p>
                    <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${sm.classes}`}>
                      {sm.label}
                    </span>
                  </div>
                  {d.note && <p className="mt-2 text-xs leading-relaxed text-navy-400">{d.note}</p>}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Timeline */}
        <div className="card p-6 lg:col-span-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
            <History size={16} className="text-teal-500" /> Case timeline
          </h3>
          <ol className="relative mt-5 space-y-5 before:absolute before:left-[7px] before:top-2 before:h-[calc(100%-24px)] before:w-0.5 before:bg-navy-100">
            {c.updates.map((u, i) => (
              <li key={i} className="relative pl-7">
                <span className="absolute left-0 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white ring-2 ring-teal-400">
                  {i === c.updates.length - 1 && c.status === 'resolved' ? (
                    <CheckCircle2 size={16} className="text-teal-500" />
                  ) : (
                    <CircleDot size={10} className="text-teal-500" />
                  )}
                </span>
                <p className="text-sm font-bold text-navy-700">{u.action}</p>
                <p className="text-xs font-medium text-navy-400">
                  {u.actor} · {formatDateTime(u.date)}
                </p>
                {u.detail && (
                  <p className="mt-1.5 rounded-xl bg-navy-50/70 p-3 text-xs leading-relaxed text-navy-500">
                    {u.detail}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
