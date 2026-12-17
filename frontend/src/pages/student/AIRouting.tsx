import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import type { AIAnalysisResult, DepartmentRoutingCard, RoutingInfoItem } from '../../types';
import { submitRoutedCase } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { SpinnerButton } from '../../components/ui';
import { PRIORITY_META } from '../../utils/format';

function buildRoutingCards(analysis: AIAnalysisResult): DepartmentRoutingCard[] {
  return analysis.concerns.map((concern) => ({
    concernId: concern.id,
    concernTitle: concern.title,
    department: concern.department,
    departmentCode: concern.departmentCode,
    routingReason: concern.routingReason,
    approved: false,
    infoItems: [
      {
        id: `${concern.id}-summary`,
        label: 'AI-generated concern summary',
        value: concern.description,
        required: true,
        removable: false,
      },
      {
        id: `${concern.id}-category`,
        label: 'Concern category',
        value: concern.title,
        required: true,
        removable: false,
      },
      {
        id: `${concern.id}-priority`,
        label: 'Priority level',
        value: PRIORITY_META[concern.priority].label,
        required: false,
        removable: true,
      },
      ...analysis.missingInfo
        .filter((_, i) => i < 2)
        .map((m) => ({
          id: `${concern.id}-missing-${m.id}`,
          label: m.label,
          value: m.required ? '⚠ Please provide before submission' : 'Not provided',
          required: m.required,
          removable: !m.required,
        })),
    ],
  }));
}

// ── Confirmation modal ───────────────────────────────────────────────────────

function ConfirmModal({
  cards,
  onConfirm,
  onCancel,
  loading,
}: {
  cards: DepartmentRoutingCard[];
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const approved = cards.filter((c) => c.approved);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-900/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md card p-6 animate-slide-up">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <Shield size={22} />
          </div>
          <div>
            <h3 className="font-bold text-navy-700">Confirm submission</h3>
            <p className="text-xs text-navy-400">Review your consent before submitting</p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-navy-50/60 p-4 text-xs text-navy-500 leading-relaxed">
          <p className="font-bold text-navy-700">What will be shared</p>
          <ul className="mt-2 space-y-1.5">
            {approved.map((c) => (
              <li key={c.concernId} className="flex items-start gap-2">
                <Building2 size={13} className="mt-0.5 shrink-0 text-teal-500" />
                <span>
                  <span className="font-semibold">{c.department}</span> will receive the information
                  you approved for <em>{c.concernTitle}</em>.
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-navy-400">
            Your complete original conversation is not shared. Each department sees only the
            classified summary and the fields you approved for them.
          </p>
        </div>

        <div className="mt-5 flex gap-3">
          <button className="btn-secondary flex-1" onClick={onCancel} disabled={loading}>
            <X size={15} /> Review again
          </button>
          <SpinnerButton loading={loading} className="btn-primary flex-1" onClick={onConfirm}>
            <CheckCircle2 size={15} /> Submit {approved.length} request{approved.length !== 1 && 's'}
          </SpinnerButton>
        </div>
      </div>
    </div>
  );
}

// ── Department routing card ───────────────────────────────────────────────────

function RoutingCard({
  card,
  index,
  onToggleApprove,
  onRemoveItem,
}: {
  card: DepartmentRoutingCard;
  index: number;
  onToggleApprove: (cid: string) => void;
  onRemoveItem: (cid: string, iid: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const visibleItems = card.infoItems.filter((i) => !i.removed);
  const requiredMissing = visibleItems.some(
    (i) => i.required && i.value.startsWith('⚠'),
  );

  return (
    <div
      className={`card overflow-hidden transition-all ${
        card.approved ? 'ring-2 ring-teal-400' : ''
      }`}
    >
      {/* Card header */}
      <div className="flex items-center gap-4 p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 font-mono text-sm font-bold text-navy-600">
          {card.departmentCode}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-navy-700">{card.department}</p>
          <p className="truncate text-xs text-navy-400">{card.concernTitle}</p>
        </div>
        <button
          className="rounded-lg p-1.5 text-navy-300 hover:text-navy-500"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? 'Collapse' : 'Expand'}
        >
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-navy-50 px-5 pb-5">
          {/* Routing reason */}
          <div className="mt-4 rounded-xl bg-navy-50/70 p-3">
            <p className="text-xs font-bold uppercase tracking-wider text-navy-400">
              Why this department?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-navy-500">{card.routingReason}</p>
          </div>

          {/* Information checklist */}
          <div className="mt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-navy-400">
              Information proposed to share
            </p>
            <ul className="mt-2 space-y-2">
              {visibleItems.map((item) => {
                const isWarning = item.value.startsWith('⚠');
                return (
                  <li
                    key={item.id}
                    className={`flex items-start gap-3 rounded-xl border p-3 ${
                      isWarning ? 'border-orange-200 bg-orange-50' : 'border-navy-50 bg-white'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {item.required ? (
                        <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-600">Required</span>
                      ) : (
                        <span className="rounded bg-slate-50 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">Optional</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-navy-700">{item.label}</p>
                      <p className={`mt-0.5 text-xs ${isWarning ? 'font-semibold text-orange-600' : 'text-navy-400'}`}>
                        {item.value}
                      </p>
                    </div>
                    {item.removable && !item.removed && (
                      <button
                        className="shrink-0 rounded-lg p-1 text-navy-300 hover:bg-red-50 hover:text-red-500"
                        onClick={() => onRemoveItem(card.concernId, item.id)}
                        aria-label={`Remove "${item.label}"`}
                        title="Remove this item"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Required info warning */}
          {requiredMissing && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-orange-50 p-3 text-xs text-orange-700">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                Some required information is not provided. The department may need to request
                it separately, which could delay your case.
              </span>
            </div>
          )}

          {/* Approval toggle */}
          <div className="mt-4">
            <label
              className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3.5 transition-all ${
                card.approved
                  ? 'border-teal-400 bg-teal-50'
                  : 'border-navy-100 hover:border-teal-200 hover:bg-teal-50/30'
              }`}
            >
              <input
                type="checkbox"
                className="h-5 w-5 rounded border-navy-200 text-teal-500 focus:ring-teal-300"
                checked={card.approved}
                onChange={() => onToggleApprove(card.concernId)}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-navy-700">
                  I approve sharing the above information with {card.department}
                </p>
                <p className="mt-0.5 text-xs text-navy-400">
                  Only the items listed above will be shared — not your full conversation.
                </p>
              </div>
              {card.approved && <CheckCircle2 size={18} className="shrink-0 text-teal-500" />}
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AIRouting() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const state = location.state as { analysis: AIAnalysisResult } | null;

  const [cards, setCards] = useState<DepartmentRoutingCard[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [consentAll, setConsentAll] = useState(false);

  useEffect(() => {
    if (!state?.analysis) {
      navigate('/new-concern-ai', { replace: true });
      return;
    }
    setCards(buildRoutingCards(state.analysis));
  }, []);// eslint-disable-line react-hooks/exhaustive-deps

  if (!user || !state?.analysis) return null;

  const toggleApprove = (cid: string) =>
    setCards((prev) =>
      prev.map((c) => (c.concernId === cid ? { ...c, approved: !c.approved } : c)),
    );

  const removeItem = (cid: string, iid: string) =>
    setCards((prev) =>
      prev.map((c) =>
        c.concernId === cid
          ? {
              ...c,
              infoItems: c.infoItems.map((i) => (i.id === iid ? { ...i, removed: true } : i)),
            }
          : c,
      ),
    );

  const approvedCards = cards.filter((c) => c.approved);
  const canSubmit = approvedCards.length > 0 && consentAll;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const sharedInfo = Object.fromEntries(
        approvedCards.map((c) => [
          c.departmentCode,
          Object.fromEntries(c.infoItems.filter((i) => !i.removed).map((i) => [i.label, i.value])),
        ]),
      );
      const pc = await submitRoutedCase(
        user.id,
        state.analysis,
        approvedCards.map((c) => c.departmentCode),
        sharedInfo,
      );
      navigate('/ai-submitted', { state: { parentCase: pc } });
    } catch {
      setSubmitting(false);
      setShowModal(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-xl font-extrabold tracking-tight text-navy-700">
          Review Department Routing
        </h2>
        <p className="mt-1 text-sm text-navy-400">
          Review exactly what will be sent to each department. Approve each separately, then
          confirm submission.
        </p>
      </div>

      {/* AI summary recap */}
      <div className="card mb-6 border-l-4 border-l-teal-500 p-5">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-600">AI Summary</p>
        <p className="mt-2 text-sm leading-relaxed text-navy-600">{state.analysis.aiSummary}</p>
      </div>

      {/* Department cards */}
      <div className="space-y-5">
        {cards.map((card, i) => (
          <RoutingCard
            key={card.concernId}
            card={card}
            index={i}
            onToggleApprove={toggleApprove}
            onRemoveItem={removeItem}
          />
        ))}
      </div>

      {/* Privacy notice */}
      <div className="mt-6 flex items-start gap-3 rounded-2xl bg-navy-700 p-5 text-white">
        <Lock size={18} className="mt-0.5 shrink-0 text-teal-400" />
        <div className="text-xs leading-relaxed">
          <p className="font-bold">Your privacy is protected</p>
          <p className="mt-1 text-navy-100/80">
            Your complete conversation and original answers are never shared with departments.
            Each department receives only the specific information you have approved for them
            on the card above. You can remove optional items or decline to share with a
            department entirely by leaving its checkbox unchecked.
          </p>
        </div>
      </div>

      {/* Final consent */}
      <div className="mt-5">
        <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-all ${consentAll ? 'border-teal-400 bg-teal-50' : 'border-navy-100 hover:border-teal-200'}`}>
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 rounded border-navy-200 text-teal-500 focus:ring-teal-300"
            checked={consentAll}
            onChange={() => setConsentAll((v) => !v)}
          />
          <div>
            <p className="text-sm font-bold text-navy-700">
              I confirm my consent to submit the approved information
            </p>
            <p className="mt-0.5 text-xs text-navy-400">
              I understand that each approved department will receive a separate request with
              only the fields I have approved. I can track each request independently.
            </p>
          </div>
        </label>
      </div>

      {/* Status bar */}
      {cards.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-navy-50 px-4 py-3">
          {cards.map((c) => (
            <div key={c.concernId} className="flex items-center gap-1.5 text-xs font-semibold">
              {c.approved ? (
                <CheckCircle2 size={14} className="text-teal-500" />
              ) : (
                <div className="h-3.5 w-3.5 rounded-full border-2 border-navy-200" />
              )}
              <span className={c.approved ? 'text-teal-700' : 'text-navy-400'}>{c.department}</span>
            </div>
          ))}
          <span className="ml-auto text-xs text-navy-400">
            {approvedCards.length}/{cards.length} department{cards.length !== 1 && 's'} approved
          </span>
        </div>
      )}

      {/* Submit bar */}
      <div className="mt-5 flex flex-col-reverse gap-3 pb-6 sm:flex-row sm:justify-between">
        <button className="btn-secondary" onClick={() => navigate(-1)}>
          Back to analysis
        </button>
        <button
          className="btn-primary"
          disabled={!canSubmit}
          onClick={() => setShowModal(true)}
        >
          Submit {approvedCards.length} request{approvedCards.length !== 1 && 's'}
          <ArrowRight size={16} />
        </button>
      </div>

      {showModal && (
        <ConfirmModal
          cards={approvedCards}
          onConfirm={handleSubmit}
          onCancel={() => setShowModal(false)}
          loading={submitting}
        />
      )}
    </div>
  );
}
