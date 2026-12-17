import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Calendar,
  CheckSquare,
  ChevronRight,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  User,
  X,
} from 'lucide-react';
import type { ConversationMessage, ConversationAnswers, ConversationScenario } from '../../types';
import { SCENARIOS } from '../../data/scenarios';
import { useAuth } from '../../context/AuthContext';
import { saveDraft, loadDraft, clearDraft } from '../../services/aiService';
import { timeAgo } from '../../utils/format';

// ── helpers ──────────────────────────────────────────────────────────────────

const aiDelay = (ms = 900) => new Promise<void>((r) => setTimeout(r, ms));

function makeId() {
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatAnswerText(
  scenario: ConversationScenario,
  questionId: string,
  answer: string | string[],
): string {
  const q = scenario.questions.find((q) => q.id === questionId);
  if (!q) return Array.isArray(answer) ? answer.join(', ') : answer;
  if (q.type === 'single_choice') {
    const opt = q.options?.find((o) => o.id === (Array.isArray(answer) ? answer[0] : answer));
    return opt?.label ?? String(answer);
  }
  if (q.type === 'multi_choice') {
    const ids = Array.isArray(answer) ? answer : [answer];
    return ids.map((id) => q.options?.find((o) => o.id === id)?.label ?? id).join(', ');
  }
  return Array.isArray(answer) ? answer.join(', ') : answer;
}

// ── Typing indicator ─────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2.5 animate-fade-in">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-500">
        <Bot size={15} className="text-white" />
      </div>
      <div className="rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-card">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-2 w-2 rounded-full bg-navy-300"
              style={{ animation: `bounce 1.2s ${i * 0.2}s infinite` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Message bubble ────────────────────────────────────────────────────────────

function MessageBubble({ msg }: { msg: ConversationMessage }) {
  const isAI = msg.role === 'ai';
  return (
    <div className={`flex items-end gap-2.5 animate-fade-in ${isAI ? '' : 'flex-row-reverse'}`}>
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isAI ? 'bg-teal-500' : 'bg-navy-700'
        }`}
      >
        {isAI ? <Bot size={15} className="text-white" /> : <User size={15} className="text-teal-300" />}
      </div>
      <div className={`max-w-[75%] ${isAI ? '' : 'items-end'}`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-card ${
            isAI
              ? 'rounded-bl-sm bg-white text-navy-700'
              : 'rounded-br-sm bg-navy-700 text-white'
          }`}
        >
          {msg.text}
        </div>
        <p className={`mt-1 text-[11px] text-navy-300 ${isAI ? 'pl-1' : 'pr-1 text-right'}`}>
          {timeAgo(msg.timestamp)}
        </p>
      </div>
    </div>
  );
}

// ── Answer input widget ───────────────────────────────────────────────────────

interface AnswerInputProps {
  scenario: ConversationScenario;
  questionIndex: number;
  onSubmit: (answer: string | string[]) => void;
  onBack: () => void;
  canGoBack: boolean;
  currentAnswer?: string | string[];
}

function AnswerInput({ scenario, questionIndex, onSubmit, onBack, canGoBack, currentAnswer }: AnswerInputProps) {
  const q = scenario.questions[questionIndex];
  const [text, setText] = useState<string>(
    typeof currentAnswer === 'string' ? currentAnswer : '',
  );
  const [selected, setSelected] = useState<string[]>(
    Array.isArray(currentAnswer) ? currentAnswer : typeof currentAnswer === 'string' ? [currentAnswer] : [],
  );

  const toggleMulti = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const canSubmit =
    q.type === 'text'
      ? text.trim().length > 0
      : q.type === 'date'
      ? text.trim().length > 0
      : q.type === 'single_choice'
      ? selected.length === 1
      : selected.length >= 1;

  const handleSubmit = () => {
    if (!canSubmit) return;
    if (q.type === 'text' || q.type === 'date') onSubmit(text.trim());
    else if (q.type === 'single_choice') onSubmit(selected[0]);
    else onSubmit(selected);
  };

  return (
    <div className="rounded-2xl bg-white p-5 shadow-card animate-slide-up">
      {q.hint && (
        <p className="mb-3 text-xs font-medium text-navy-400 italic">{q.hint}</p>
      )}

      {q.type === 'text' && (
        <textarea
          className="input min-h-[80px] resize-y text-sm leading-relaxed"
          placeholder={q.placeholder ?? 'Type your answer…'}
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.ctrlKey) handleSubmit();
          }}
        />
      )}

      {q.type === 'date' && (
        <div className="relative">
          <Calendar size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
          <input
            type="date"
            className="input pl-10"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
          />
        </div>
      )}

      {q.type === 'single_choice' && (
        <div className="space-y-2">
          {q.options?.map((opt) => (
            <button
              key={opt.id}
              onClick={() => setSelected([opt.id])}
              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all ${
                selected.includes(opt.id)
                  ? 'border-teal-400 bg-teal-50 text-teal-700 shadow-sm'
                  : 'border-navy-100 bg-white text-navy-600 hover:border-navy-200 hover:bg-navy-50/50'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                  selected.includes(opt.id) ? 'border-teal-500 bg-teal-500' : 'border-navy-200'
                }`}
              >
                {selected.includes(opt.id) && <span className="h-2 w-2 rounded-full bg-white" />}
              </span>
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {q.type === 'multi_choice' && (
        <div className="space-y-2">
          <p className="mb-2 text-xs font-semibold text-navy-400">Select all that apply</p>
          {q.options?.map((opt) => {
            const checked = selected.includes(opt.id);
            return (
              <button
                key={opt.id}
                onClick={() => toggleMulti(opt.id)}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all ${
                  checked
                    ? 'border-teal-400 bg-teal-50 text-teal-700 shadow-sm'
                    : 'border-navy-100 bg-white text-navy-600 hover:border-navy-200 hover:bg-navy-50/50'
                }`}
              >
                {checked ? (
                  <CheckSquare size={18} className="shrink-0 text-teal-500" />
                ) : (
                  <Square size={18} className="shrink-0 text-navy-200" />
                )}
                {opt.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        {canGoBack ? (
          <button className="btn-ghost text-xs" onClick={onBack}>
            <ArrowLeft size={14} /> Back
          </button>
        ) : (
          <span />
        )}
        <button
          className="btn-primary"
          disabled={!canSubmit}
          onClick={handleSubmit}
        >
          {questionIndex === scenario.questions.length - 1 ? 'Submit' : 'Continue'}
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}

// ── Scenario picker ───────────────────────────────────────────────────────────

function ScenarioPicker({ onSelect }: { onSelect: (s: ConversationScenario) => void }) {
  return (
    <div className="animate-slide-up space-y-4">
      <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-navy-700 to-navy-600 p-5 text-white">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/20">
          <Sparkles size={20} className="text-teal-300" />
        </div>
        <div>
          <p className="font-bold">UniResolve AI Assistant</p>
          <p className="text-xs text-navy-100/80">
            Choose the concern that best describes your situation. I'll ask a few targeted questions to help route it correctly.
          </p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            onClick={() => onSelect(s)}
            className="card flex items-center gap-4 p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-card-hover group"
          >
            <span className="text-2xl">{s.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-navy-700">{s.title}</p>
              <p className="mt-0.5 truncate text-xs text-navy-400">{s.opening}</p>
            </div>
            <ChevronRight size={16} className="shrink-0 text-navy-300 group-hover:text-teal-500 transition-colors" />
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

type Phase = 'pick' | 'chat' | 'done';

export default function AIConcern() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('pick');
  const [scenario, setScenario] = useState<ConversationScenario | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [answers, setAnswers] = useState<ConversationAnswers>({});
  const [step, setStep] = useState(0); // which question we're on
  const [typing, setTyping] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setHasDraft(true);
      setShowResumePrompt(true);
    }
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const startScenario = async (s: ConversationScenario, resumedMessages?: ConversationMessage[], resumedAnswers?: ConversationAnswers, resumedStep?: number) => {
    setScenario(s);
    setPhase('chat');

    if (resumedMessages && resumedStep !== undefined) {
      setMessages(resumedMessages);
      setAnswers(resumedAnswers ?? {});
      setStep(resumedStep);
      return;
    }

    // Opening: student's initial statement
    const studentOpening: ConversationMessage = {
      id: makeId(),
      role: 'student',
      text: s.opening,
      timestamp: new Date().toISOString(),
    };
    setMessages([studentOpening]);
    setTyping(true);
    await aiDelay(1100);
    setTyping(false);

    // AI acknowledgement
    const aiAck: ConversationMessage = {
      id: makeId(),
      role: 'ai',
      text: `Thank you for letting me know. To make sure I route this to exactly the right department and give them the information they need, I'll ask you a few short questions. You can go back and change an answer at any time.\n\nLet's start with the first question:`,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, aiAck]);

    setTyping(true);
    await aiDelay(700);
    setTyping(false);

    // First question
    const firstQ: ConversationMessage = {
      id: makeId(),
      role: 'ai',
      text: s.questions[0].text,
      timestamp: new Date().toISOString(),
      questionId: s.questions[0].id,
    };
    setMessages((prev) => [...prev, firstQ]);
    setStep(0);
  };

  const handleResume = () => {
    const draft = loadDraft();
    if (!draft) return;
    const s = SCENARIOS.find((sc) => sc.id === draft.scenarioId);
    if (!s) return;
    setShowResumePrompt(false);
    startScenario(s, draft.messages, draft.answers, draft.currentStep);
  };

  const handleDiscardDraft = () => {
    clearDraft();
    setHasDraft(false);
    setShowResumePrompt(false);
  };

  const handleAnswer = async (answer: string | string[]) => {
    if (!scenario) return;
    const q = scenario.questions[step];

    // Student bubble
    const studentMsg: ConversationMessage = {
      id: makeId(),
      role: 'student',
      text: formatAnswerText(scenario, q.id, answer),
      timestamp: new Date().toISOString(),
    };
    const newAnswers = { ...answers, [q.id]: answer };
    const newMessages = [...messages, studentMsg];
    setMessages(newMessages);
    setAnswers(newAnswers);

    const nextStep = step + 1;

    if (nextStep >= scenario.questions.length) {
      // Conversation complete
      setTyping(true);
      await aiDelay(1000);
      setTyping(false);
      const doneMsg: ConversationMessage = {
        id: makeId(),
        role: 'ai',
        text: `Thank you — I have everything I need. I'm now analysing your responses to identify all the concerns and the right departments to involve. This takes just a moment.`,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, doneMsg]);
      clearDraft();
      setPhase('done');
      // Navigate to analysis page, passing state
      setTimeout(() => {
        navigate('/ai-analysis', {
          state: {
            scenarioId: scenario.id,
            answers: newAnswers,
            originalConcern: scenario.opening,
          },
        });
      }, 1600);
      return;
    }

    // Save draft
    saveDraft({
      scenarioId: scenario.id,
      answers: newAnswers,
      messages: newMessages,
      currentStep: nextStep,
      savedAt: new Date().toISOString(),
    });

    setTyping(true);
    await aiDelay(900);
    setTyping(false);

    const nextQ = scenario.questions[nextStep];
    const aiMsg: ConversationMessage = {
      id: makeId(),
      role: 'ai',
      text: nextQ.text,
      timestamp: new Date().toISOString(),
      questionId: nextQ.id,
    };
    setMessages((prev) => [...prev, aiMsg]);
    setStep(nextStep);
  };

  const handleBack = async () => {
    if (!scenario || step === 0) return;
    const prevStep = step - 1;
    // Remove last student + ai question messages
    setMessages((prev) => {
      let count = 0;
      const reversed = [...prev].reverse();
      const filtered = reversed.filter((m) => {
        if (count >= 2) return true;
        count++;
        return false;
      });
      return filtered.reverse();
    });
    setStep(prevStep);

    setTyping(true);
    await aiDelay(400);
    setTyping(false);

    const q = scenario.questions[prevStep];
    const aiMsg: ConversationMessage = {
      id: makeId(),
      role: 'ai',
      text: `No problem — let's revisit this question:\n\n${q.text}`,
      timestamp: new Date().toISOString(),
      questionId: q.id,
    };
    setMessages((prev) => [...prev, aiMsg]);
  };

  const handleRestart = () => {
    clearDraft();
    setMessages([]);
    setAnswers({});
    setStep(0);
    setScenario(null);
    setPhase('pick');
  };

  if (!user) return null;

  const progress = scenario
    ? Math.round(((step + (phase === 'done' ? 1 : 0)) / scenario.questions.length) * 100)
    : 0;

  return (
    <div className="mx-auto max-w-2xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-navy-700">
            AI-Assisted Concern
          </h2>
          <p className="mt-0.5 text-sm text-navy-400">
            Answer a few questions and I'll route your concern to the right departments.
          </p>
        </div>
        {phase === 'chat' && (
          <button className="btn-ghost text-xs" onClick={handleRestart}>
            <RotateCcw size={14} /> Start over
          </button>
        )}
      </div>

      {/* Resume prompt */}
      {showResumePrompt && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-4 animate-fade-in">
          <RefreshCw size={18} className="mt-0.5 shrink-0 text-teal-600" />
          <div className="flex-1">
            <p className="text-sm font-bold text-teal-800">You have an unfinished conversation</p>
            <p className="mt-0.5 text-xs text-teal-700">
              Your previous draft was saved. Would you like to resume where you left off?
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary px-3 py-1.5 text-xs" onClick={handleResume}>
              Resume
            </button>
            <button className="btn-ghost px-3 py-1.5 text-xs" onClick={handleDiscardDraft}>
              <X size={13} /> Discard
            </button>
          </div>
        </div>
      )}

      {/* Progress bar */}
      {scenario && (
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
            <span className="text-navy-400">
              {scenario.icon} {scenario.title}
            </span>
            <span className="text-teal-600">
              Question {Math.min(step + 1, scenario.questions.length)} of {scenario.questions.length}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-navy-600 to-teal-400 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Chat area */}
      {phase !== 'pick' ? (
        <div className="mt-4 rounded-2xl bg-surface p-4">
          <div className="max-h-[420px] space-y-4 overflow-y-auto pr-1 pb-2">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} msg={msg} />
            ))}
            {typing && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>

          {/* Answer widget */}
          {phase === 'chat' && scenario && !typing && step < scenario.questions.length && (
            <div className="mt-4 border-t border-navy-100 pt-4">
              <AnswerInput
                scenario={scenario}
                questionIndex={step}
                onSubmit={handleAnswer}
                onBack={handleBack}
                canGoBack={step > 0}
                currentAnswer={answers[scenario.questions[step]?.id]}
              />
            </div>
          )}

          {phase === 'done' && (
            <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-teal-50 py-4 text-sm font-semibold text-teal-700">
              <Sparkles size={18} /> Preparing AI analysis…
            </div>
          )}
        </div>
      ) : (
        <div className="mt-5">
          <ScenarioPicker onSelect={(s) => startScenario(s)} />
          <div className="mt-6 rounded-2xl border border-navy-100 bg-white p-4 text-center">
            <MessageCircle size={18} className="mx-auto text-navy-300" />
            <p className="mt-2 text-sm font-semibold text-navy-600">
              Don't see your situation above?
            </p>
            <p className="mt-1 text-xs text-navy-400">
              You can still{' '}
              <button
                className="font-semibold text-teal-600 hover:underline"
                onClick={() => navigate('/new-concern')}
              >
                raise a free-text concern
              </button>{' '}
              and our team will route it manually.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
