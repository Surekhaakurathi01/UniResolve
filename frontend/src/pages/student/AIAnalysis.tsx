import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Brain,
  Building2,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type { AIAnalysisResult } from '../../types';
import { analyseConversation } from '../../services/aiService';
import { PRIORITY_META } from '../../utils/format';

function ConfidenceRing({ value }: { value: number }) {
  const r = 32;
  const circ = 2 * Math.PI * r;
  const dash = (value / 100) * circ;
  return (
    <div className="relative h-20 w-20">
      <svg viewBox="0 0 80 80" className="-rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="#E7ECF3" strokeWidth="8" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="#14B8A6"
          strokeWidth="8"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          className="transition-all duration-1000"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-extrabold text-navy-700">{value}%</span>
        <span className="text-[10px] font-semibold text-navy-400">confidence</span>
      </div>
    </div>
  );
}

export default function AIAnalysis() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as {
    scenarioId: string;
    answers: Record<string, string | string[]>;
    originalConcern: string;
  } | null;

  const [loading, setLoading] = useState(true);
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const [error, setError] = useState('');
  const [revealed, setRevealed] = useState(0); // concern cards revealed so far

  useEffect(() => {
    if (!state) {
      navigate('/new-concern-ai', { replace: true });
      return;
    }
    analyseConversation(state.scenarioId, state.answers, state.originalConcern)
      .then((r) => {
        setAnalysis(r);
        setLoading(false);
        // Reveal concern cards one by one for effect
        r.concerns.forEach((_, i) => {
          setTimeout(() => setRevealed(i + 1), 400 + i * 600);
        });
      })
      .catch(() => {
        setError('The analysis request failed. Please try again.');
        setLoading(false);
      });
  }, []);// eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-6 py-20 text-center">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-teal-50">
          <Brain size={36} className="text-teal-500" />
          <Loader2 size={56} className="absolute animate-spin text-teal-200" strokeWidth={1.5} />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-navy-700">Analysing your concern</h2>
          <p className="mt-2 text-sm text-navy-400">
            Our AI is reviewing your responses and identifying the right departments to involve.
            This takes just a moment.
          </p>
        </div>
        <div className="w-64 space-y-2">
          {['Reading your responses…', 'Identifying concern types…', 'Mapping to departments…'].map(
            (step, i) => (
              <div key={step} className="flex items-center gap-3">
                <div className="relative h-4 w-4 shrink-0">
                  <Loader2
                    size={16}
                    className="animate-spin text-teal-400"
                    style={{ animationDelay: `${i * 0.3}s` }}
                  />
                </div>
                <p className="text-xs text-navy-400">{step}</p>
              </div>
            ),
          )}
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <AlertCircle size={36} className="mx-auto text-red-400" />
        <h2 className="mt-4 text-lg font-bold text-navy-700">Analysis failed</h2>
        <p className="mt-2 text-sm text-navy-400">{error}</p>
        <button className="btn-primary mt-6" onClick={() => navigate(-1)}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
          <Bot size={24} />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-navy-700">AI Analysis Complete</h2>
          <p className="text-sm text-navy-400">
            Here's what we found in your responses. Review and proceed to routing.
          </p>
        </div>
        <div className="ml-auto">
          <ConfidenceRing value={analysis.confidence} />
        </div>
      </div>

      {/* Original concern */}
      <div className="card border-l-4 border-l-navy-300 p-5">
        <p className="text-xs font-bold uppercase tracking-widest text-navy-400">Your concern</p>
        <p className="mt-2 text-sm italic leading-relaxed text-navy-600">"{analysis.originalConcern}"</p>
      </div>

      {/* AI summary */}
      <div className="card bg-gradient-to-br from-navy-700 to-navy-600 p-6 text-white">
        <div className="flex items-center gap-2 text-teal-300">
          <Sparkles size={16} />
          <span className="text-xs font-bold uppercase tracking-widest">AI summary</span>
        </div>
        <p className="mt-3 leading-relaxed text-navy-50">{analysis.aiSummary}</p>
      </div>

      {/* Identified concerns */}
      <div>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-navy-700">
          <Building2 size={16} className="text-teal-500" />
          {analysis.concerns.length} concern{analysis.concerns.length !== 1 && 's'} identified
        </h3>
        <div className="space-y-4">
          {analysis.concerns.map((concern, i) => (
            <div
              key={concern.id}
              className={`card overflow-hidden transition-all duration-500 ${
                i < revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
              <div className="flex items-center gap-4 border-b border-navy-50 p-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-2xl">
                  {concern.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-navy-700">{i + 1}. {concern.title}</span>
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${PRIORITY_META[concern.priority].classes}`}>
                      {PRIORITY_META[concern.priority].label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-navy-400">{concern.description}</p>
                </div>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-navy-400">Routed to</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="rounded-lg bg-navy-700 px-2.5 py-1 font-mono text-xs font-bold text-teal-300">
                      {concern.departmentCode}
                    </span>
                    <span className="text-sm font-semibold text-navy-700">{concern.department}</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-navy-400">Why this department?</p>
                  <p className="mt-1 text-xs leading-relaxed text-navy-500">{concern.routingReason}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Missing information */}
      {analysis.missingInfo.length > 0 && (
        <div className="card border-l-4 border-l-amber-400 p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700">
            <AlertCircle size={16} className="text-amber-500" />
            Information to prepare
          </h3>
          <p className="mt-1 text-xs text-navy-400">
            Having these ready will speed up the resolution process.
          </p>
          <ul className="mt-3 space-y-2">
            {analysis.missingInfo.map((m) => (
              <li key={m.id} className="flex items-center gap-2.5 text-xs font-medium">
                {m.required ? (
                  <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-600">Required</span>
                ) : (
                  <span className="rounded bg-navy-50 px-1.5 py-0.5 text-[10px] font-bold text-navy-400">Optional</span>
                )}
                <span className="text-navy-600">{m.label}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Analysis complete indicator */}
      <div className="flex items-center justify-center gap-2 rounded-2xl bg-teal-50 py-3 text-sm font-semibold text-teal-700 ring-1 ring-teal-200">
        <CheckCircle2 size={18} /> Analysis complete — {analysis.concerns.length} concern{analysis.concerns.length !== 1 && 's'} identified
      </div>

      {/* CTA */}
      <div className="flex flex-col-reverse gap-3 pb-4 sm:flex-row sm:justify-between">
        <button className="btn-secondary" onClick={() => navigate(-1)}>
          Go back and edit responses
        </button>
        <button
          className="btn-primary"
          onClick={() =>
            navigate('/ai-routing', { state: { analysis } })
          }
        >
          Review department routing <ArrowRight size={16} /> <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
