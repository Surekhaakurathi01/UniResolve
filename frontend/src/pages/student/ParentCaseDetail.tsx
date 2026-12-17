import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Building2,
  Calendar,
  CheckCircle2,
  CircleDot,
  Lock,
  MessageCircle,
  Paperclip,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { ChildRequest, ParentCase } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  fetchParentCase,
  submitClarification,
  confirmResolution,
} from '../../services/aiService';
import { EmptyState, ErrorBanner, LoadingBlock, SpinnerButton, SuccessBanner } from '../../components/ui';
import ChildStatusBadge from '../../components/ChildStatusBadge';
import { CHILD_STATUS_META, PRIORITY_META, formatDate, formatDateTime } from '../../utils/format';

// ── Clarification modal ──────────────────────────────────────────────────────

function ClarificationModal({
  request,
  onClose,
  onSubmit,
}: {
  request: ChildRequest;
  onClose: () => void;
  onSubmit: (answer: string, hasAttachment: boolean) => Promise<void>;
}) {
  const pending = request.clarifications.find((cl) => !cl.answer);
  const [answer, setAnswer] = useState('');
  const [hasAttachment, setHasAttachment] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!answer.trim()) return setError('Please write an answer before submitting.');
    setLoading(true);
    try {
      await onSubmit(answer.trim(), hasAttachment);
      onClose();
    } catch {
      setError('Failed to submit. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg card p-6 animate-slide-up">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-bold text-navy-700">
            <MessageCircle size={18} className="text-amber-500" /> Answer clarification request
          </h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-navy-300 hover:text-navy-500">
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-amber-50 p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-600">
            {request.department} asks:
          </p>
          <p className="mt-2 text-sm leading-relaxed text-navy-700">
            {pending?.question}
          </p>
          <p className="mt-1.5 text-[11px] text-amber-600">
            Received {pending?.questionDate ? formatDate(pending.questionDate) : ''}
          </p>
        </div>

        {error && <div className="mt-3"><ErrorBanner message={error} /></div>}

        <div className="mt-4">
          <label className="label">Your response</label>
          <textarea
            className="input min-h-[100px] resize-y leading-relaxed"
            placeholder="Type your answer here…"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-navy-500">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-navy-200 text-teal-500"
            checked={hasAttachment}
            onChange={(e) => setHasAttachment(e.target.checked)}
          />
          <Paperclip size={15} className="text-navy-300" />
          I am attaching a supporting document with this response
        </label>

        <div className="mt-5 flex gap-3">
          <button className="btn-secondary flex-1" onClick={onClose}>Cancel</button>
          <SpinnerButton loading={loading} className="btn-primary flex-1" onClick={handleSubmit}>
            <Send size={15} /> Submit answer
          </SpinnerButton>
        </div>
      </div>
    </div>
  );
}

// ── Resolution confirm modal ──────────────────────────────────────────────────

function ResolutionModal({
  request,
  onClose,
  onConfirm,
}: {
  request: ChildRequest;
  onClose: () => void;
  onConfirm: (confirmed: boolean) => Promise<void>;
}) {
  const [loading, setLoading] = useState(false);
  const [choice, setChoice] = useState<boolean | null>(null);

  const handleConfirm = async () => {
    if (choice === null) return;
    setLoading(true);
    await onConfirm(choice);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md card p-6 animate-slide-up">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <h3 className="font-bold text-navy-700">{request.department} marked as resolved</h3>
            <p className="text-xs text-navy-400">Please confirm whether your concern is resolved.</p>
          </div>
        </div>

        {request.resolutionSummary && (
          <div className="mt-4 rounded-2xl bg-teal-50 p-4">
            <p className="text-xs font-bold text-teal-700">Resolution summary</p>
            <p className="mt-1.5 text-sm leading-relaxed text-teal-800">{request.resolutionSummary}</p>
          </div>
        )}

        <div className="mt-5 space-y-2">
          <button
            onClick={() => setChoice(true)}
            className={`flex w-full items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-all ${
              choice === true ? 'border-teal-400 bg-teal-50' : 'border-navy-100 hover:border-teal-200'
            }`}
          >
            <CheckCircle2 size={20} className={choice === true ? 'text-teal-500' : 'text-navy-200'} />
            <div>
              <p className="text-sm font-bold text-navy-700">Yes, the issue is resolved</p>
              <p className="text-xs text-navy-400">This request will be closed.</p>
            </div>
          </button>
          <button
            onClick={() => setChoice(false)}
            className={`flex w-full items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-all ${
              choice === false ? 'border-orange-400 bg-orange-50' : 'border-navy-100 hover:border-orange-200'
            }`}
          >
            <AlertCircle size={20} className={choice === false ? 'text-orange-500' : 'text-navy-200'} />
            <div>
              <p className="text-sm font-bold text-navy-700">No, I still need help</p>
              <p className="text-xs text-navy-400">This request will be returned to In Progress.</p>
            </div>
          </button>
        </div>

        <div className="mt-5 flex gap-3">
          <button className="btn-secondary flex-1" onClick={onClose} disabled={loading}>Cancel</button>
          <SpinnerButton
            loading={loading}
            className="btn-primary flex-1"
            onClick={handleConfirm}
            disabled={choice === null}
          >
            Confirm
          </SpinnerButton>
        </div>
      </div>
    </div>
  );
}

// ── Child request card ────────────────────────────────────────────────────────

function ChildRequestCard({
  req,
  caseNumber,
  studentId,
  onUpdate,
}: {
  req: ChildRequest;
  caseNumber: string;
  studentId: string;
  onUpdate: (pc: ParentCase) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showClarification, setShowClarification] = useState(false);
  const [showResolution, setShowResolution] = useState(false);
  const [justUpdated, setJustUpdated] = useState(false);

  const meta = CHILD_STATUS_META[req.status];
  const hasPendingClarification = req.clarifications.some((cl) => !cl.answer);
  const isResolved = req.status === 'RESOLVED';
  const isClosed = req.status === 'CLOSED';

  const handleClarificationSubmit = async (answer: string, hasAttachment: boolean) => {
    const pc = await submitClarification(caseNumber, req.id, studentId, answer, hasAttachment);
    onUpdate(pc);
    setJustUpdated(true);
    setTimeout(() => setJustUpdated(false), 3000);
  };

  const handleResolution = async (confirmed: boolean) => {
    const pc = await confirmResolution(caseNumber, req.id, studentId, confirmed);
    onUpdate(pc);
    setShowResolution(false);
    setJustUpdated(true);
    setTimeout(() => setJustUpdated(false), 3000);
  };

  return (
    <>
      <div className={`card overflow-hidden transition-all ${hasPendingClarification ? 'ring-2 ring-amber-400' : ''}`}>
        {/* Request header */}
        <div className="flex flex-wrap items-center gap-3 p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-700 font-mono text-xs font-bold text-teal-300">
            {req.departmentCode}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-teal-600">{req.requestNumber}</span>
              <ChildStatusBadge status={req.status} />
              <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_META[req.priority].classes}`}>
                {PRIORITY_META[req.priority].label}
              </span>
            </div>
            <p className="mt-0.5 text-sm font-semibold text-navy-700">{req.department}</p>
            <p className="text-xs text-navy-400">{req.concernTitle}</p>
          </div>
          <div className="flex items-center gap-2">
            {hasPendingClarification && (
              <button
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
                onClick={() => setShowClarification(true)}
              >
                <MessageCircle size={13} /> Answer question
              </button>
            )}
            {isResolved && !isClosed && (
              <button
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-600"
                onClick={() => setShowResolution(true)}
              >
                <CheckCircle2 size={13} /> Confirm resolution
              </button>
            )}
            <button
              className="rounded-lg p-1.5 text-navy-300 hover:text-navy-500"
              onClick={() => setExpanded((v) => !v)}
            >
              {expanded ? '▲' : '▼'}
            </button>
          </div>
        </div>

        {/* Meta row */}
        <div className="flex flex-wrap gap-4 border-t border-navy-50 px-5 py-3 text-xs text-navy-400">
          <span className="flex items-center gap-1.5"><Calendar size={12} /> Submitted {formatDate(req.submittedAt)}</span>
          <span className="flex items-center gap-1.5"><Building2 size={12} /> Last updated {formatDate(req.updatedAt)}</span>
          {req.assignedOfficer && (
            <span className="flex items-center gap-1.5"><User size={12} /> {req.assignedOfficer}</span>
          )}
        </div>

        {/* Progress bar */}
        <div className="px-5 pb-4">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-navy-500 to-teal-400 transition-all duration-700"
              style={{ width: `${meta.progress}%` }}
            />
          </div>
        </div>

        {/* Just-updated success */}
        {justUpdated && (
          <div className="mx-5 mb-4">
            <SuccessBanner title="Updated" message="The request timeline has been updated." />
          </div>
        )}

        {/* Expanded: timeline */}
        {expanded && (
          <div className="border-t border-navy-50 p-5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-400 mb-4">Timeline</h4>
            <ol className="relative space-y-5 before:absolute before:left-[7px] before:top-2 before:h-[calc(100%-24px)] before:w-0.5 before:bg-navy-100">
              {req.timeline.map((entry, i) => {
                const isStudent = entry.actorRole === 'student';
                const isSystem = entry.actorRole === 'system';
                return (
                  <li key={entry.id} className="relative pl-7">
                    <span
                      className={`absolute left-0 top-1 flex h-4 w-4 items-center justify-center rounded-full ring-2 ${
                        isStudent
                          ? 'bg-navy-700 ring-navy-100'
                          : isSystem
                          ? 'bg-slate-200 ring-slate-100'
                          : 'bg-teal-500 ring-teal-100'
                      }`}
                    >
                      {isStudent ? (
                        <User size={8} className="text-white" />
                      ) : isSystem ? (
                        <CircleDot size={8} className="text-slate-500" />
                      ) : (
                        <Building2 size={8} className="text-white" />
                      )}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-navy-700">{entry.action}</p>
                      {entry.isQuestion && !entry.questionAnswered && (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                          Awaiting your answer
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-navy-400">
                      {entry.actor} · {formatDateTime(entry.date)}
                    </p>
                    {entry.detail && (
                      <p className="mt-1.5 rounded-xl bg-navy-50/70 p-3 text-xs leading-relaxed text-navy-500">
                        {entry.detail}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>

      {showClarification && (
        <ClarificationModal
          request={req}
          onClose={() => setShowClarification(false)}
          onSubmit={handleClarificationSubmit}
        />
      )}

      {showResolution && isResolved && !isClosed && (
        <ResolutionModal
          request={req}
          onClose={() => setShowResolution(false)}
          onConfirm={handleResolution}
        />
      )}
    </>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

const OVERALL_META = {
  active: { label: 'Active', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  partially_resolved: { label: 'Partially Resolved', classes: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200' },
  resolved: { label: 'Resolved', classes: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200' },
  closed: { label: 'Closed', classes: 'bg-slate-50 text-slate-600 ring-1 ring-slate-200' },
};

export default function ParentCaseDetail() {
  const { caseNumber } = useParams<{ caseNumber: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pc, setPc] = useState<ParentCase | null | undefined>(undefined);

  useEffect(() => {
    if (!user || !caseNumber) return;
    fetchParentCase(caseNumber, user.id).then((c) => setPc(c));
  }, [user, caseNumber]);

  if (pc === undefined) return <LoadingBlock label="Loading case…" />;

  if (!pc) {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="card">
          <EmptyState
            title="Case not found"
            message={`No AI-assisted case with number "${caseNumber}" found.`}
            action={<Link to="/parent-cases" className="btn-primary mt-1">Back to AI cases</Link>}
          />
        </div>
      </div>
    );
  }

  const overall = OVERALL_META[pc.overallStatus];
  const pMeta = PRIORITY_META[pc.priority];
  const resolved = pc.childRequests.filter((r) => ['RESOLVED', 'CLOSED'].includes(r.status)).length;
  const total = pc.childRequests.length;
  const progressPct = total > 0 ? Math.round((resolved / total) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        to="/parent-cases"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-400 hover:text-navy-600"
      >
        <ArrowLeft size={15} /> AI-Assisted Cases
      </Link>

      {/* Parent case header */}
      <div className="card mt-4 overflow-hidden animate-fade-in">
        <div className="h-2 bg-gradient-to-r from-navy-700 via-teal-500 to-teal-300" />
        <div className="p-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-700">
              <Bot size={20} className="text-teal-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-mono text-lg font-extrabold text-navy-700">{pc.caseNumber}</h2>
                <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${overall.classes}`}>
                  {overall.label}
                </span>
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${pMeta.classes}`}>
                  {pMeta.label}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-navy-400">
                Submitted {formatDate(pc.createdAt)} · {total} department request{total !== 1 && 's'}
              </p>
            </div>
          </div>

          {/* Progress */}
          <div className="mt-5">
            <div className="mb-1.5 flex justify-between text-xs font-semibold text-navy-400">
              <span>{resolved}/{total} requests resolved</span>
              <span>{progressPct}% complete</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-navy-50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-navy-600 to-teal-400 transition-all duration-700"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Original concern */}
        <div className="border-t border-navy-50 p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-navy-400">Original concern</p>
          <p className="mt-2 text-sm italic leading-relaxed text-navy-600">"{pc.originalConcern}"</p>
        </div>

        {/* AI Summary */}
        <div className="border-t border-navy-50 bg-gradient-to-br from-navy-700/5 to-teal-50/40 p-5">
          <p className="flex items-center gap-1.5 text-xs font-bold text-teal-600">
            <Sparkles size={13} /> AI Summary
          </p>
          <p className="mt-2 text-sm leading-relaxed text-navy-600">{pc.aiSummary}</p>
        </div>

        {/* Case tree visualisation */}
        <div className="border-t border-navy-50 p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-navy-400">
            Case structure
          </p>
          <div className="space-y-1.5 pl-2">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-navy-700">
                <span className="text-[10px] font-bold text-teal-300">P</span>
              </div>
              <span className="font-mono text-sm font-bold text-navy-700">{pc.caseNumber}</span>
              <span className="text-xs text-navy-400">Parent Case</span>
            </div>
            {pc.childRequests.map((req) => (
              <div key={req.id} className="relative flex items-center gap-2 pl-6">
                <div className="absolute left-3 top-0 h-full w-0.5 bg-navy-100" />
                <div className="absolute left-3 top-3 h-0.5 w-3 bg-navy-100" />
                <div className="relative flex h-5 w-5 items-center justify-center rounded bg-teal-50 border border-teal-200">
                  <span className="text-[9px] font-bold text-teal-600">C</span>
                </div>
                <span className="font-mono text-xs text-teal-600">{req.requestNumber}</span>
                <span className="text-xs text-navy-500">{req.department}</span>
                <ChildStatusBadge status={req.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Privacy */}
        <div className="border-t border-navy-50 flex items-center gap-2 px-5 py-3 text-xs text-navy-400">
          <Lock size={13} className="text-teal-500" />
          Each department below received only the information you approved. Your full conversation
          is not shared.
        </div>
      </div>

      {/* Child request cards */}
      <div className="mt-6 space-y-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
          <Building2 size={16} className="text-teal-500" />
          Department Requests
        </h3>
        {pc.childRequests.map((req) => (
          <ChildRequestCard
            key={req.id}
            req={req}
            caseNumber={pc.caseNumber}
            studentId={user!.id}
            onUpdate={(updated) => {
              const newReqs = updated.childRequests;
              setPc((prev) => prev ? { ...prev, ...updated, childRequests: newReqs } : prev);
            }}
          />
        ))}
      </div>
    </div>
  );
}
