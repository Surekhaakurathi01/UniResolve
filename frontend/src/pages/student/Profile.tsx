import { useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  CheckCircle2,
  KeyRound,
  LogOut,
  MailWarning,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import type { User as UserType } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { writeStore, readStore } from '../../services/storage';
import { ErrorBanner, FieldError, SpinnerButton, SuccessBanner } from '../../components/ui';

function SectionCard({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: typeof User;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-3 border-b border-navy-50 pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
          <Icon size={19} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-navy-700">{title}</h3>
          <p className="text-xs text-navy-400">{subtitle}</p>
        </div>
      </div>
      <div className="pt-5">{children}</div>
    </div>
  );
}

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'details' | 'password' | 'security'>('details');
  const [saveMsg, setSaveMsg] = useState('');
  const [formError, setFormError] = useState('');

  // Details form
  const [form, setForm] = useState({
    fullName: user?.fullName ?? '',
    phone: user?.phone ?? '',
    program: user?.program ?? '',
    year: user?.year ?? '',
  });
  const [detailErrors, setDetailErrors] = useState<Record<string, string>>({});
  const [savingDetails, setSavingDetails] = useState(false);

  // Password form
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [savingPw, setSavingPw] = useState(false);

  if (!user) return null;

  const saveDetails = async (ev: FormEvent) => {
    ev.preventDefault();
    const e: Record<string, string> = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (form.phone && !/^[+\d][\d\s\-+()]{6,}$/.test(form.phone)) e.phone = 'Enter a valid phone number';
    setDetailErrors(e);
    if (Object.keys(e).length) return;
    setSavingDetails(true);
    await new Promise((r) => setTimeout(r, 600));
    // Persist in registered users + current session
    const users = readStore<(UserType & { password: string })[]>('registered-users', []);
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) {
      users[idx] = { ...users[idx], ...form };
      writeStore('registered-users', users);
    }
    updateUser(form);
    setSavingDetails(false);
    setSaveMsg('Profile updated successfully.');
    setTimeout(() => setSaveMsg(''), 3000);
  };

  const changePassword = async (ev: FormEvent) => {
    ev.preventDefault();
    const e: Record<string, string> = {};
    if (!pw.current) e.current = 'Current password is required';
    if (pw.next.length < 8) e.next = 'New password must be at least 8 characters';
    else if (!/\d/.test(pw.next) || !/[A-Z]/.test(pw.next)) e.next = 'Use at least one uppercase letter and one number';
    if (pw.confirm !== pw.next) e.confirm = 'Passwords do not match';
    setPwErrors(e);
    if (Object.keys(e).length) return;
    setSavingPw(true);
    await new Promise((r) => setTimeout(r, 700));
    const users = readStore<(UserType & { password: string })[]>('registered-users', []);
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) {
      users[idx].password = pw.next;
      writeStore('registered-users', users);
    }
    setSavingPw(false);
    setPw({ current: '', next: '', confirm: '' });
    setSaveMsg('Password changed successfully.');
    setTimeout(() => setSaveMsg(''), 3000);
  };

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Identity header */}
      <div className="card overflow-hidden animate-fade-in">
        <div className="h-24 bg-gradient-to-r from-navy-700 to-navy-600" />
        <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-4">
            <div className="-mt-10 flex h-20 w-20 items-center justify-center rounded-2xl bg-teal-500 text-2xl font-extrabold text-white ring-4 ring-white">
              {user.avatarInitials}
            </div>
            <div className="pb-1">
              <h2 className="text-lg font-extrabold text-navy-700">{user.fullName}</h2>
              <p className="text-xs text-navy-400">{user.studentId} · {user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 pb-1">
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 ring-1 ring-teal-200">
                <BadgeCheck size={14} /> Email verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                <MailWarning size={14} /> Email not verified
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-1.5 rounded-xl bg-navy-50 p-1">
        {([
          ['details', 'Personal details'],
          ['password', 'Change password'],
          ['security', 'Security'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            onClick={() => {
              setTab(key);
              setFormError('');
              setSaveMsg('');
            }}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-bold transition-colors sm:text-sm ${
              tab === key ? 'bg-white text-navy-700 shadow-sm' : 'text-navy-400 hover:text-navy-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {saveMsg && <div className="mt-4"><SuccessBanner title="Saved" message={saveMsg} /></div>}
      {formError && <div className="mt-4"><ErrorBanner message={formError} /></div>}

      {tab === 'details' && (
        <div className="mt-5">
          <SectionCard icon={User} title="Personal details" subtitle="How the institution identifies you">
            <form onSubmit={saveDetails} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="pName">Full name</label>
                  <input
                    id="pName"
                    className={`input ${detailErrors.fullName ? 'input-error' : ''}`}
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  />
                  <FieldError message={detailErrors.fullName} />
                </div>
                <div>
                  <label className="label" htmlFor="pPhone">Phone number</label>
                  <input
                    id="pPhone"
                    className={`input ${detailErrors.phone ? 'input-error' : ''}`}
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+234 …"
                  />
                  <FieldError message={detailErrors.phone} />
                </div>
                <div>
                  <label className="label" htmlFor="pProgram">Program</label>
                  <input
                    id="pProgram"
                    className="input"
                    value={form.program}
                    onChange={(e) => setForm((f) => ({ ...f, program: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="pYear">Level / Year</label>
                  <select
                    id="pYear"
                    className="input"
                    value={form.year}
                    onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                  >
                    {['Not set', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Postgraduate'].map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="rounded-xl bg-navy-50/60 p-3.5 text-xs text-navy-400">
                Email address and student ID are issued by the institution and cannot be
                changed here. Contact the registry for corrections.
              </div>
              <SpinnerButton type="submit" loading={savingDetails}>
                <Save size={15} /> Save changes
              </SpinnerButton>
            </form>
          </SectionCard>
        </div>
      )}

      {tab === 'password' && (
        <div className="mt-5">
          <SectionCard icon={KeyRound} title="Change password" subtitle="Use a strong, unique password">
            <form onSubmit={changePassword} className="space-y-4">
              <div>
                <label className="label" htmlFor="curPw">Current password</label>
                <input
                  id="curPw"
                  type="password"
                  className={`input ${pwErrors.current ? 'input-error' : ''}`}
                  value={pw.current}
                  onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
                  autoComplete="current-password"
                />
                <FieldError message={pwErrors.current} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="newPw">New password</label>
                  <input
                    id="newPw"
                    type="password"
                    className={`input ${pwErrors.next ? 'input-error' : ''}`}
                    value={pw.next}
                    onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
                    autoComplete="new-password"
                  />
                  <FieldError message={pwErrors.next} />
                </div>
                <div>
                  <label className="label" htmlFor="confPw">Confirm new password</label>
                  <input
                    id="confPw"
                    type="password"
                    className={`input ${pwErrors.confirm ? 'input-error' : ''}`}
                    value={pw.confirm}
                    onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
                    autoComplete="new-password"
                  />
                  <FieldError message={pwErrors.confirm} />
                </div>
              </div>
              <SpinnerButton type="submit" loading={savingPw}>
                Update password
              </SpinnerButton>
            </form>
          </SectionCard>
        </div>
      )}

      {tab === 'security' && (
        <div className="mt-5 space-y-5">
          <SectionCard icon={ShieldCheck} title="Security settings" subtitle="Account access and sessions">
            <ul className="space-y-3">
              <li className="flex items-center justify-between gap-3 rounded-xl border border-navy-50 p-4">
                <div>
                  <p className="text-sm font-semibold text-navy-700">Two-factor authentication</p>
                  <p className="mt-0.5 text-xs text-navy-400">Extra code at sign-in. Recommended.</p>
                </div>
                <button
                  className="btn-secondary px-4 py-2 text-xs"
                  onClick={() => setFormError('Two-factor setup arrives in Phase 2 of the rollout.')}
                >
                  Enable
                </button>
              </li>
              <li className="flex items-center justify-between gap-3 rounded-xl border border-navy-50 p-4">
                <div>
                  <p className="text-sm font-semibold text-navy-700">Login alerts</p>
                  <p className="mt-0.5 text-xs text-navy-400">Email me about new device sign-ins.</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="checkbox" className="h-4 w-4 rounded border-navy-200 text-teal-500" defaultChecked />
                  <span className="text-xs font-semibold text-navy-500">On</span>
                </label>
              </li>
            </ul>
          </SectionCard>

          <SectionCard icon={LogOut} title="Sign out" subtitle="End your session on this device">
            <button className="inline-flex items-center gap-2 rounded-xl bg-red-50 px-5 py-2.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-100" onClick={handleLogout}>
              <LogOut size={16} /> Log out of UniResolve
            </button>
          </SectionCard>
        </div>
      )}

      {user.emailVerified === false && (
        <div className="mt-5">
          <ErrorBanner message="Your email is not verified yet. A verification link was sent to your inbox (demo: mark as verified in Settings)." />
        </div>
      )}

      <div className="mt-6 flex items-center justify-center gap-2 text-xs text-navy-300">
        <CheckCircle2 size={13} /> Your data is only shared with departments linked to your cases.
      </div>
    </div>
  );
}
