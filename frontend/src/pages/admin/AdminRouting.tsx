import { useState } from 'react';
import { CheckCircle2, Edit2, GitBranch, Info, X } from 'lucide-react';
import { SpinnerButton } from '../../components/ui';

const INITIAL_RULES = [
  { code: 'AA', dept: 'Academic Department', keywords: ['registration', 'attendance', 'course', 'timetable', 'carry-over', 'level progression', 'deferral'], autoApprove: true, priority: 'medium' },
  { code: 'EX', dept: 'Examination Cell', keywords: ['hall ticket', 'result', 'grade', 'examination', 'script', 'carry-over', 'supplementary', 'invigilator'], autoApprove: true, priority: 'high' },
  { code: 'SW', dept: 'Student Welfare', keywords: ['scholarship', 'financial', 'hardship', 'counselling', 'disability', 'health insurance', 'bursary loan'], autoApprove: true, priority: 'high' },
  { code: 'BU', dept: 'Bursary', keywords: ['fee', 'payment', 'refund', 'invoice', 'receipt', 'account balance'], autoApprove: false, priority: 'high' },
  { code: 'HR', dept: 'Housing & Residence', keywords: ['hostel', 'room', 'accommodation', 'residence', 'porter', 'warden'], autoApprove: true, priority: 'medium' },
  { code: 'ICT', dept: 'ICT & Systems', keywords: ['portal', 'wi-fi', 'internet', 'network', 'login', 'system error', 'password'], autoApprove: true, priority: 'low' },
  { code: 'RR', dept: 'Registry & Records', keywords: ['transcript', 'certificate', 'name correction', 'records', 'matriculation'], autoApprove: true, priority: 'medium' },
  { code: 'LB', dept: 'Library Services', keywords: ['library', 'book', 'fine', 'return', 'borrowing'], autoApprove: true, priority: 'low' },
];

type Rule = typeof INITIAL_RULES[0];

export default function AdminRouting() {
  const [rules, setRules] = useState<Rule[]>(INITIAL_RULES);
  const [editing, setEditing] = useState<Rule | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    await new Promise(r => setTimeout(r, 600));
    setRules(prev => prev.map(r => r.code === editing.code ? editing : r));
    setSaving(false);
    setSaved(editing.dept);
    setEditing(null);
    setTimeout(() => setSaved(''), 3000);
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold text-navy-700">Routing Configuration</h2>
        <p className="mt-1 text-sm text-navy-400">Configure AI routing rules for each department. Changes apply to new concerns.</p>
      </div>

      {saved && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50 p-3 text-sm font-semibold text-teal-700 animate-fade-in">
          <CheckCircle2 size={16} /> {saved} routing rules updated.
        </div>
      )}

      <div className="mb-5 flex items-start gap-3 rounded-2xl bg-navy-50 p-4">
        <Info size={17} className="mt-0.5 shrink-0 text-navy-400" />
        <p className="text-xs leading-relaxed text-navy-500">
          Routing rules are matched against AI-extracted concern keywords during routing review.
          Changes apply to future submissions only. In production these are managed by the backend routing engine.
        </p>
      </div>

      <div className="space-y-4">
        {rules.map(rule => (
          <div key={rule.code} className="card p-5 transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="rounded-lg bg-navy-700 px-2.5 py-1 font-mono text-xs font-bold text-teal-300">{rule.code}</span>
                <div>
                  <p className="text-sm font-bold text-navy-700">{rule.dept}</p>
                  <p className="text-xs text-navy-400">
                    Default priority: <span className="font-semibold capitalize text-navy-600">{rule.priority}</span>
                    {' · '}Auto-approve:{' '}
                    <span className={`font-semibold ${rule.autoApprove ? 'text-teal-600' : 'text-amber-600'}`}>
                      {rule.autoApprove ? 'Yes' : 'No'}
                    </span>
                  </p>
                </div>
              </div>
              <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => setEditing({ ...rule })}>
                <Edit2 size={13} /> Edit
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {rule.keywords.map(kw => (
                <span key={kw} className="rounded-full bg-navy-50 px-2.5 py-1 text-xs font-medium text-navy-600">{kw}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md card p-6 animate-slide-up">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-bold text-navy-700">
                <GitBranch size={16} className="text-teal-500" /> Edit — {editing.dept}
              </h3>
              <button onClick={() => setEditing(null)} className="text-navy-300 hover:text-navy-500"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Keywords (comma-separated)</label>
                <textarea
                  className="input min-h-[80px] resize-y text-sm"
                  value={editing.keywords.join(', ')}
                  onChange={e => setEditing(prev => prev ? {
                    ...prev,
                    keywords: e.target.value.split(',').map(k => k.trim()).filter(Boolean),
                  } : prev)}
                />
              </div>
              <div>
                <label className="label">Default priority</label>
                <select
                  className="input"
                  value={editing.priority}
                  onChange={e => setEditing(prev => prev ? { ...prev, priority: e.target.value } : prev)}
                >
                  {['urgent', 'high', 'medium', 'low'].map(p => (
                    <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                  ))}
                </select>
              </div>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-navy-500">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-navy-200 text-teal-500 focus:ring-teal-300"
                  checked={editing.autoApprove}
                  onChange={e => setEditing(prev => prev ? { ...prev, autoApprove: e.target.checked } : prev)}
                />
                Auto-approve routing to this department
              </label>
            </div>
            <div className="mt-5 flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setEditing(null)}>Cancel</button>
              <SpinnerButton loading={saving} className="btn-primary flex-1" onClick={save}>Save Rules</SpinnerButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
