import { useState, type FormEvent } from 'react';
import { Bell, Check, Globe, Lock, Mail, Palette, Save, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { writeStore, readStore } from '../../services/storage';
import type { User } from '../../types';
import { SuccessBanner, SpinnerButton } from '../../components/ui';

interface Prefs {
  emailOnCaseUpdate: boolean;
  emailOnDepartmentNote: boolean;
  emailDigest: 'instant' | 'daily' | 'weekly';
  language: string;
  theme: 'light';
}

const DEFAULT_PREFS: Prefs = {
  emailOnCaseUpdate: true,
  emailOnDepartmentNote: true,
  emailDigest: 'instant',
  language: 'English',
  theme: 'light',
};

function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description: string;
  disabled?: boolean;
}) {
  return (
    <label className={`flex items-center justify-between gap-4 rounded-xl border border-navy-50 p-4 ${disabled ? 'opacity-50' : 'cursor-pointer hover:border-navy-100'}`}>
      <div>
        <p className="text-sm font-semibold text-navy-700">{label}</p>
        <p className="mt-0.5 text-xs text-navy-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-teal-500' : 'bg-navy-100'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </button>
    </label>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<Prefs>(() =>
    readStore<Prefs>('student-preferences', DEFAULT_PREFS),
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!user) return null;

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setSaving(true);
    await new Promise((r) => setTimeout(r, 600));
    writeStore('student-preferences', prefs);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const verifyEmail = () => {
    if (user.emailVerified) return;
    const users = readStore<(User & { password?: string })[]>('registered-users', []);
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) {
      users[idx] = { ...users[idx], emailVerified: true };
      writeStore('registered-users', users);
      window.location.reload();
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-navy-700">Settings</h2>
        <p className="mt-1 text-sm text-navy-400">Notification, language and display preferences</p>
      </div>

      {saved && <div className="mt-4"><SuccessBanner title="Settings saved" message="Your preferences have been updated." /></div>}

      <form onSubmit={onSubmit} className="mt-6 space-y-6">
        <section className="card p-6">
          <h3 className="flex items-center gap-2 border-b border-navy-50 pb-4 text-sm font-bold text-navy-700">
            <Bell size={16} className="text-teal-500" /> Notifications
          </h3>
          <div className="space-y-3 pt-4">
            <Toggle
              label="Case status changes"
              description="Email me when a case moves between statuses."
              checked={prefs.emailOnCaseUpdate}
              onChange={(v) => setPrefs((p) => ({ ...p, emailOnCaseUpdate: v }))}
            />
            <Toggle
              label="Department notes"
              description="Email me when a linked department posts an update."
              checked={prefs.emailOnDepartmentNote}
              onChange={(v) => setPrefs((p) => ({ ...p, emailOnDepartmentNote: v }))}
            />
            <div className="rounded-xl border border-navy-50 p-4">
              <p className="text-sm font-semibold text-navy-700">Digest frequency</p>
              <p className="mt-0.5 text-xs text-navy-400">How often summary emails arrive.</p>
              <div className="mt-3 flex gap-2">
                {(['instant', 'daily', 'weekly'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, emailDigest: d }))}
                    className={`rounded-lg px-4 py-1.5 text-xs font-bold capitalize transition-colors ${
                      prefs.emailDigest === d ? 'bg-navy-700 text-white' : 'bg-navy-50 text-navy-500'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h3 className="flex items-center gap-2 border-b border-navy-50 pb-4 text-sm font-bold text-navy-700">
            <Globe size={16} className="text-teal-500" /> Language &amp; display
          </h3>
          <div className="mt-4 space-y-4">
            <div>
              <label className="label" htmlFor="lang">Language</label>
              <select
                id="lang"
                className="input"
                value={prefs.language}
                onChange={(e) => setPrefs((p) => ({ ...p, language: e.target.value }))}
              >
                {['English', 'Français', 'العربية (Arabic)', 'Português'].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Theme</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-xl bg-navy-700 px-4 py-2.5 text-xs font-bold text-white"
                >
                  <Palette size={14} /> Light (default)
                </button>
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-2 rounded-xl border border-navy-100 px-4 py-2.5 text-xs font-bold text-navy-300"
                  title="Coming in a later phase"
                >
                  <Lock size={14} /> Dark mode (coming soon)
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h3 className="flex items-center gap-2 border-b border-navy-50 pb-4 text-sm font-bold text-navy-700">
            <ShieldCheck size={16} className="text-teal-500" /> Account status
          </h3>
          <div className="flex items-center justify-between gap-3 pt-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                <Mail size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-navy-700">Email verification</p>
                <p className="mt-0.5 text-xs text-navy-400">{user.email}</p>
              </div>
            </div>
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700">
                <Check size={14} /> Verified
              </span>
            ) : (
              <button type="button" className="btn-secondary px-4 py-2 text-xs" onClick={verifyEmail}>
                Verify now
              </button>
            )}
          </div>
        </section>

        <SpinnerButton type="submit" loading={saving} className="btn-primary">
          <Save size={15} /> {saving ? 'Saving…' : 'Save preferences'}
        </SpinnerButton>
      </form>
    </div>
  );
}
