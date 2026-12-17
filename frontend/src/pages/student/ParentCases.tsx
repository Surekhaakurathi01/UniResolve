import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Building2,
  Calendar,
  FolderOpen,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { ParentCase } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { fetchParentCases } from '../../services/aiService';
import { EmptyState, LoadingBlock } from '../../components/ui';
import ChildStatusBadge from '../../components/ChildStatusBadge';
import { PRIORITY_META, formatDate } from '../../utils/format';

const OVERALL_META = {
  active: { label: 'Active', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  partially_resolved: { label: 'Partially Resolved', classes: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200' },
  resolved: { label: 'Resolved', classes: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200' },
  closed: { label: 'Closed', classes: 'bg-slate-50 text-slate-600 ring-1 ring-slate-200' },
};

export default function ParentCases() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [cases, setCases] = useState<ParentCase[] | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchParentCases(user.id).then(setCases);
  }, [user]);

  if (!user) return null;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-navy-700">AI-Assisted Cases</h2>
          <p className="mt-1 text-sm text-navy-400">
            Cases created through the AI assistant with linked department requests.
          </p>
        </div>
        <button
          className="btn-primary"
          onClick={() => navigate('/new-concern-ai')}
        >
          <Bot size={16} /> <Sparkles size={14} /> New AI concern
        </button>
      </div>

      {cases === null ? (
        <div className="mt-6">
          <LoadingBlock label="Loading your AI-assisted cases…" />
        </div>
      ) : cases.length === 0 ? (
        <div className="card mt-6">
          <EmptyState
            icon={<FolderOpen size={24} />}
            title="No AI-assisted cases yet"
            message="Use the AI assistant to describe your concern step by step. It will identify all the departments involved and route each part correctly."
            action={
              <button className="btn-primary mt-1" onClick={() => navigate('/new-concern-ai')}>
                <Bot size={16} /> Start an AI concern
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {cases.map((pc) => {
            const overall = OVERALL_META[pc.overallStatus];
            const pMeta = PRIORITY_META[pc.priority];
            return (
              <div key={pc.id} className="card overflow-hidden transition-all hover:shadow-card-hover">
                {/* Header */}
                <div className="flex flex-wrap items-center gap-3 border-b border-navy-50 p-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-700">
                    <Bot size={18} className="text-teal-300" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-navy-700">{pc.caseNumber}</span>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${overall.classes}`}>
                        {overall.label}
                      </span>
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${pMeta.classes}`}>
                        {pMeta.label}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-navy-400">
                      <Calendar size={12} /> {formatDate(pc.createdAt)} · {pc.childRequests.length} department request{pc.childRequests.length !== 1 && 's'}
                    </p>
                  </div>
                  <Link
                    to={`/parent-cases/${pc.caseNumber}`}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    View <ArrowRight size={14} />
                  </Link>
                </div>

                {/* AI summary */}
                <div className="px-5 py-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-600">AI Summary</p>
                  <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-navy-500">{pc.aiSummary}</p>
                </div>

                {/* Child requests mini list */}
                <div className="border-t border-navy-50 px-5 py-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {pc.childRequests.map((req) => (
                      <div key={req.id} className="flex items-center gap-2.5 rounded-xl bg-navy-50/60 px-3 py-2">
                        <Building2 size={13} className="text-navy-400" />
                        <span className="text-xs font-semibold text-navy-600">{req.department}</span>
                        <ChildStatusBadge status={req.status} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Link to standard cases */}
      <div className="mt-8 card p-4 flex items-center gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-400">
          <FolderOpen size={18} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-navy-700">Standard cases</p>
          <p className="text-xs text-navy-400">Cases submitted manually without the AI assistant.</p>
        </div>
        <Link to="/cases" className="btn-ghost text-xs">
          View <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
