import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import type { ParentCase } from '../../types';
import ChildStatusBadge from '../../components/ChildStatusBadge';
import { formatDateTime } from '../../utils/format';

export default function AISubmitted() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { parentCase: ParentCase } | null;

  useEffect(() => {
    if (!state?.parentCase) navigate('/cases', { replace: true });
  }, []);// eslint-disable-line react-hooks/exhaustive-deps

  if (!state?.parentCase) return null;
  const { parentCase: pc } = state;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="card overflow-hidden animate-slide-up">
        <div className="bg-gradient-to-r from-navy-700 via-navy-600 to-teal-700 px-6 py-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/10 ring-4 ring-white/20">
            <CheckCircle2 size={36} className="text-teal-300" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-white">Concern submitted</h1>
          <p className="mt-2 text-navy-100/80">
            Your requests have been routed to the right departments.
          </p>
        </div>

        <div className="p-6">
          {/* Parent case number */}
          <div className="rounded-2xl border-2 border-dashed border-teal-200 bg-teal-50/50 p-5 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">
              <Sparkles size={12} className="mr-1 inline" /> Parent Case Number
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold tracking-widest text-navy-700">
              {pc.caseNumber}
            </p>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-navy-400">
              <Calendar size={12} /> Submitted {formatDateTime(pc.createdAt)}
            </p>
          </div>

          {/* Child requests */}
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-bold text-navy-700">
              Department Requests ({pc.childRequests.length})
            </h3>
            <div className="space-y-3">
              {pc.childRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center gap-4 rounded-2xl border border-navy-50 bg-navy-50/40 p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-700 font-mono text-xs font-bold text-teal-300">
                    {req.departmentCode}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-xs font-bold text-teal-600">{req.requestNumber}</p>
                      <ChildStatusBadge status={req.status} />
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-navy-700">{req.department}</p>
                    <p className="truncate text-xs text-navy-400">{req.concernTitle}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Visual tree */}
          <div className="mt-6 rounded-2xl bg-navy-50/60 p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-navy-400">Case structure</p>
            <div className="mt-3 space-y-1.5 pl-3">
              <div className="flex items-center gap-2">
                <div className="h-5 w-5 rounded-lg bg-navy-700 flex items-center justify-center">
                  <span className="text-[9px] font-bold text-teal-300">P</span>
                </div>
                <span className="font-mono text-xs font-bold text-navy-700">{pc.caseNumber}</span>
                <span className="text-xs text-navy-400">Parent Case</span>
              </div>
              {pc.childRequests.map((req, i) => (
                <div key={req.id} className="flex items-center gap-2 pl-5">
                  <div className="relative">
                    <div className="absolute -left-3 -top-2 h-5 w-px bg-navy-200" />
                    <div className="absolute -left-3 top-3 h-px w-3 bg-navy-200" />
                    <div className="h-4 w-4 rounded bg-teal-50 border border-teal-200 flex items-center justify-center">
                      <span className="text-[8px] font-bold text-teal-600">C</span>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-teal-600">{req.requestNumber}</span>
                  <span className="text-xs text-navy-400">{req.department}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              className="btn-primary"
              onClick={() => navigate(`/parent-cases/${pc.caseNumber}`)}
            >
              Track your case <ArrowRight size={15} />
            </button>
            <button
              className="btn-secondary"
              onClick={() => navigate('/cases')}
            >
              View all cases <ExternalLink size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
