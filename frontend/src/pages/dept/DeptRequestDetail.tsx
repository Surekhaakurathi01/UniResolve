import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Building2, Calendar, CheckCircle2,
  CircleDot, FileText, HelpCircle, Lock, Paperclip,
  Send, User, X
} from 'lucide-react';
import type { DeptRequest, ChildRequestStatus } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  fetchDeptRequest, updateRequestStatus, addRemark,
  requestClarification, assignOfficer
} from '../../services/deptService';
import ChildStatusBadge from '../../components/ChildStatusBadge';
import { SpinnerButton, ErrorBanner, SuccessBanner, LoadingBlock, EmptyState } from '../../components/ui';
import { PRIORITY_META, formatDate, formatDateTime } from '../../utils/format';

// ── Confirmation modal ──────────────────────────────────────────────────────
function ConfirmModal({ title, message, onConfirm, onCancel, loading, confirmLabel = 'Confirm', danger = false }: {
  title: string; message: string; onConfirm: () => void; onCancel: () => void;
  loading: boolean; confirmLabel?: string; danger?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-sm card p-6 animate-slide-up">
        <h3 className="font-bold text-navy-700">{title}</h3>
        <p className="mt-2 text-sm text-navy-400">{message}</p>
        <div className="mt-5 flex gap-3">
          <button className="btn-secondary flex-1" onClick={onCancel} disabled={loading}>Cancel</button>
          <SpinnerButton loading={loading} className={`flex-1 ${danger ? 'bg-red-500 hover:bg-red-600 text-white rounded-xl px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center' : 'btn-primary'}`} onClick={onConfirm}>
            {confirmLabel}
          </SpinnerButton>
        </div>
      </div>
    </div>
  );
}

type ActionType = 'acknowledge' | 'start' | 'resolve' | 'reject' | 'remark' | 'clarify' | 'assign' | null;

export default function DeptRequestDetail() {
  const { reqId } = useParams<{ reqId: string }>();
  const { user } = useAuth();
  const [req, setReq] = useState<DeptRequest | null | undefined>(undefined);
  const [action, setAction] = useState<ActionType>(null);
  const [text, setText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [showConfirm, setShowConfirm] = useState<null | { type: 'resolve' | 'reject' }>(null);

  const refresh = async () => {
    if (!user?.departmentCode || !reqId) return;
    const r = await fetchDeptRequest(user.departmentCode, reqId);
    setReq(r);
  };

  useEffect(() => { refresh(); }, [user, reqId]); // eslint-disable-line

  if (req === undefined) return <LoadingBlock label="Loading request…" />;
  if (!req || !user) return (
    <div className="max-w-2xl mx-auto card">
      <EmptyState title="Request not found" message="This request does not exist in your department." action={<Link to="/dept/requests" className="btn-primary">Back to requests</Link>} />
    </div>
  );

  const deptCode = user.departmentCode ?? '';
  const officerName = user.fullName;
  const isOverdue = new Date(req.targetDate) < new Date() && !['RESOLVED','CLOSED','REJECTED'].includes(req.status);

  const showSuccess = (msg: string) => { setSuccess(msg); setAction(null); setText(''); setTimeout(() => setSuccess(''), 4000); };

  const doAction = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(''); setLoading(true);
    try {
      let updated: DeptRequest;
      if (action === 'acknowledge') {
        updated = await updateRequestStatus(deptCode, req.id, 'ACKNOWLEDGED', text || 'Request acknowledged.', officerName);
      } else if (action === 'start') {
        updated = await updateRequestStatus(deptCode, req.id, 'IN_PROGRESS', text || 'Processing started.', officerName);
      } else if (action === 'remark') {
        if (!text.trim()) { setError('Please enter a remark.'); setLoading(false); return; }
        updated = await addRemark(deptCode, req.id, text.trim(), officerName, isInternal);
      } else if (action === 'clarify') {
        if (!text.trim()) { setError('Please enter a question.'); setLoading(false); return; }
        updated = await requestClarification(deptCode, req.id, text.trim(), officerName);
      } else if (action === 'assign') {
        if (!text.trim()) { setError('Please enter the officer name.'); setLoading(false); return; }
        updated = await assignOfficer(deptCode, req.id, text.trim());
      } else { setLoading(false); return; }
      setReq(updated);
      showSuccess('Request updated successfully.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Action failed.');
    } finally { setLoading(false); }
  };

  const doStatusUpdate = async (status: ChildRequestStatus) => {
    setLoading(true);
    try {
      const updated = await updateRequestStatus(deptCode, req.id, status, text || (status === 'REJECTED' ? 'Request rejected.' : 'Issue resolved.'), officerName);
      setReq(updated);
      showSuccess(`Request ${status === 'RESOLVED' ? 'resolved' : 'rejected'}.`);
      setShowConfirm(null);
      setText('');
    } catch { setError('Failed to update.'); }
    finally { setLoading(false); }
  };

  const ACTION_META: Record<NonNullable<ActionType>, { label: string; placeholder: string }> = {
    acknowledge: { label: 'Acknowledgement note (optional)', placeholder: 'e.g. Request received, reviewing details…' },
    start: { label: 'Processing note (optional)', placeholder: 'e.g. Investigating records…' },
    resolve: { label: 'Resolution summary (required)', placeholder: 'Describe what was done and the outcome…' },
    reject: { label: 'Rejection reason (required)', placeholder: 'State why this request is being rejected…' },
    remark: { label: 'Remark', placeholder: 'Enter your note or update…' },
    clarify: { label: 'Question for student', placeholder: 'What information do you need from the student?' },
    assign: { label: 'Officer name', placeholder: 'Full name of the officer to assign' },
  };

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/dept/requests" className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-400 hover:text-navy-600 mb-4">
        <ArrowLeft size={15} /> All Requests
      </Link>

      {success && <div className="mb-4"><SuccessBanner title="Done" message={success} /></div>}
      {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

      {/* Request header */}
      <div className="card overflow-hidden animate-fade-in">
        <div className={`h-1.5 ${isOverdue ? 'bg-red-400' : 'bg-gradient-to-r from-navy-700 to-teal-400'}`} />
        <div className="p-6">
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-lg font-extrabold text-navy-700">{req.requestNumber}</span>
                <ChildStatusBadge status={req.status} />
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${PRIORITY_META[req.priority].classes}`}>{PRIORITY_META[req.priority].label}</span>
                {isOverdue && <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-600 ring-1 ring-red-200">OVERDUE</span>}
              </div>
              <h2 className="mt-2 text-base font-bold text-navy-700">{req.concernTitle}</h2>
              <p className="mt-1 text-sm leading-relaxed text-navy-500">{req.concernSummary}</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-5 text-xs text-navy-400">
            <span className="flex items-center gap-1.5"><Building2 size={12} className="text-teal-500" /> Parent: <span className="font-bold text-navy-600">{req.parentCaseNumber}</span></span>
            <span className="flex items-center gap-1.5"><User size={12} className="text-teal-500" /> {req.studentName} ({req.studentId})</span>
            <span className="flex items-center gap-1.5"><Calendar size={12} className="text-teal-500" /> Submitted {formatDate(req.submittedAt)}</span>
            <span className="flex items-center gap-1.5"><Calendar size={12} className={isOverdue ? 'text-red-400' : 'text-teal-500'} />
              Target: <span className={`font-bold ${isOverdue ? 'text-red-500' : 'text-navy-600'}`}>{formatDate(req.targetDate)}</span>
              {isOverdue && <span className="text-red-500 font-semibold">— OVERDUE</span>}
            </span>
            {req.assignedOfficer && <span className="flex items-center gap-1.5"><User size={12} className="text-teal-500" /> Assigned: <span className="font-bold text-navy-600">{req.assignedOfficer}</span></span>}
          </div>
        </div>

        {/* Privacy notice */}
        <div className="border-t border-navy-50 flex items-start gap-2 bg-navy-50/40 px-6 py-3">
          <Lock size={13} className="mt-0.5 shrink-0 text-teal-500" />
          <p className="text-xs text-navy-400">You see only the information the student approved for sharing with <strong>{user.department}</strong>. No cross-department data is shown.</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* Approved information + attachments */}
        <div className="space-y-5 lg:col-span-2">
          <div className="card p-5">
            <h3 className="text-sm font-bold text-navy-700 mb-3 flex items-center gap-2"><FileText size={15} className="text-teal-500" /> Approved Information</h3>
            <ul className="space-y-2.5">
              {req.approvedInfo.map((item, i) => (
                <li key={i} className="flex flex-col gap-0.5 rounded-xl bg-navy-50/60 px-3.5 py-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-navy-400">{item.label}</span>
                  <span className="text-sm font-medium text-navy-700">{item.value}</span>
                </li>
              ))}
            </ul>
          </div>

          {req.hasAttachment && (
            <div className="card p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600"><Paperclip size={18} /></div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-navy-700">{req.attachmentLabel ?? 'Attachment'}</p>
                <p className="text-xs text-navy-400">Student document</p>
              </div>
              <button className="btn-secondary px-3 py-1.5 text-xs">View</button>
            </div>
          )}

          {/* Clarification history */}
          {req.clarifications.length > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-bold text-navy-700 mb-3 flex items-center gap-2"><HelpCircle size={15} className="text-amber-500" /> Clarifications</h3>
              <ul className="space-y-3">
                {req.clarifications.map(cl => (
                  <li key={cl.id} className="rounded-xl border border-navy-50 p-3">
                    <p className="text-xs font-bold text-amber-700">Question</p>
                    <p className="mt-1 text-xs leading-relaxed text-navy-600">{cl.question}</p>
                    {cl.answer ? (
                      <div className="mt-2 rounded-lg bg-teal-50 p-2.5">
                        <p className="text-[10px] font-bold text-teal-600">Student replied</p>
                        <p className="mt-0.5 text-xs text-navy-700">{cl.answer}</p>
                      </div>
                    ) : (
                      <p className="mt-2 text-[10px] font-semibold text-amber-500">Awaiting student response</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Resolution summary */}
          {req.resolutionSummary && (
            <div className="card border-l-4 border-l-teal-400 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-600">Resolution Summary</p>
              <p className="mt-2 text-sm leading-relaxed text-navy-600">{req.resolutionSummary}</p>
            </div>
          )}
        </div>

        {/* Timeline + action panel */}
        <div className="space-y-5 lg:col-span-3">
          {/* Action panel */}
          {!['CLOSED','REJECTED'].includes(req.status) && (
            <div className="card p-5">
              <h3 className="text-sm font-bold text-navy-700 mb-3">Actions</h3>
              <div className="flex flex-wrap gap-2 mb-4">
                {req.status === 'SUBMITTED' && (
                  <button className="btn-primary text-xs px-3 py-2" onClick={() => setAction('acknowledge')}>Acknowledge</button>
                )}
                {req.status === 'ACKNOWLEDGED' && (
                  <button className="btn-primary text-xs px-3 py-2" onClick={() => setAction('start')}>Start Processing</button>
                )}
                {['ACKNOWLEDGED','IN_PROGRESS'].includes(req.status) && (
                  <>
                    <button className="btn-secondary text-xs px-3 py-2" onClick={() => setAction('clarify')}>Request Info</button>
                    <button className="btn-secondary text-xs px-3 py-2" onClick={() => { setAction('resolve'); }}>Mark Resolved</button>
                    <button className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100" onClick={() => { setAction('reject'); }}>Reject</button>
                  </>
                )}
                {req.status === 'NEEDS_INFORMATION' && (
                  <button className="btn-secondary text-xs px-3 py-2" onClick={() => setAction('start')}>Resume Processing</button>
                )}
                <button className="btn-ghost text-xs px-3 py-2" onClick={() => setAction('remark')}>Add Remark</button>
                <button className="btn-ghost text-xs px-3 py-2" onClick={() => setAction('assign')}>Assign Officer</button>
              </div>

              {action && (
                <form onSubmit={(e) => {
                  if (action === 'resolve') { e.preventDefault(); if (!text.trim()) { setError('Resolution summary is required.'); return; } setShowConfirm({ type: 'resolve' }); }
                  else if (action === 'reject') { e.preventDefault(); if (!text.trim()) { setError('Rejection reason is required.'); return; } setShowConfirm({ type: 'reject' }); }
                  else doAction(e);
                }} className="border-t border-navy-50 pt-4 space-y-3 animate-slide-up">
                  {error && <ErrorBanner message={error} />}
                  <div>
                    <label className="label">{ACTION_META[action].label}</label>
                    {action === 'assign' ? (
                      <input className="input" placeholder={ACTION_META[action].placeholder} value={text} onChange={e => setText(e.target.value)} />
                    ) : (
                      <textarea className="input min-h-[80px] resize-y" placeholder={ACTION_META[action].placeholder} value={text} onChange={e => setText(e.target.value)} />
                    )}
                  </div>
                  {action === 'remark' && (
                    <label className="flex items-center gap-2 text-sm text-navy-500 cursor-pointer">
                      <input type="checkbox" className="h-4 w-4 rounded border-navy-200 text-teal-500" checked={isInternal} onChange={e => setIsInternal(e.target.checked)} />
                      Internal note (not visible to student)
                    </label>
                  )}
                  <div className="flex gap-2">
                    <button type="button" className="btn-ghost text-xs" onClick={() => { setAction(null); setText(''); setError(''); }}><X size={13} /> Cancel</button>
                    <SpinnerButton type="submit" loading={loading} className="btn-primary text-xs px-4 py-2">
                      <Send size={13} /> {action === 'resolve' ? 'Mark Resolved' : action === 'reject' ? 'Reject Request' : 'Submit'}
                    </SpinnerButton>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Timeline */}
          <div className="card p-5">
            <h3 className="text-sm font-bold text-navy-700 mb-4 flex items-center gap-2"><CircleDot size={15} className="text-teal-500" /> Request Timeline</h3>
            <ol className="relative space-y-5 before:absolute before:left-[7px] before:top-2 before:h-[calc(100%-24px)] before:w-0.5 before:bg-navy-100">
              {req.timeline.map((entry) => {
                const isStudent = entry.actorRole === 'student';
                const isSystem = entry.actorRole === 'system';
                return (
                  <li key={entry.id} className="relative pl-7">
                    <span className={`absolute left-0 top-1 flex h-4 w-4 items-center justify-center rounded-full ring-2 ${isStudent ? 'bg-teal-500 ring-teal-100' : isSystem ? 'bg-slate-200 ring-slate-100' : 'bg-navy-700 ring-navy-100'}`}>
                      {isStudent ? <User size={8} className="text-white" /> : isSystem ? <CircleDot size={7} className="text-slate-500" /> : <Building2 size={8} className="text-white" />}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-navy-700">{entry.action}</p>
                      {entry.isQuestion && !entry.questionAnswered && <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-600">Awaiting reply</span>}
                    </div>
                    <p className="text-xs text-navy-400">{entry.actor} · {formatDateTime(entry.date)}</p>
                    {entry.detail && <p className="mt-1.5 rounded-xl bg-navy-50/70 p-3 text-xs leading-relaxed text-navy-500">{entry.detail}</p>}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      {/* Confirm modals */}
      {showConfirm?.type === 'resolve' && (
        <ConfirmModal title="Mark as Resolved?" message="This will mark the request as resolved and notify the student for confirmation."
          onConfirm={() => doStatusUpdate('RESOLVED')} onCancel={() => setShowConfirm(null)} loading={loading} confirmLabel="Mark Resolved" />
      )}
      {showConfirm?.type === 'reject' && (
        <ConfirmModal title="Reject this request?" message="The student will be notified with the reason you provided. This cannot be undone."
          onConfirm={() => doStatusUpdate('REJECTED')} onCancel={() => setShowConfirm(null)} loading={loading} confirmLabel="Reject" danger />
      )}
    </div>
  );
}
