import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, Lock, Mail, User, X } from 'lucide-react';
import Logo from '../../components/Logo';
import { ErrorBanner, FieldError, SpinnerButton, SuccessBanner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

interface PwRule {
  label: string;
  test: (pw: string) => boolean;
}

const PW_RULES: PwRule[] = [
  { label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { label: 'Contains an uppercase letter', test: (pw) => /[A-Z]/.test(pw) },
  { label: 'Contains a number', test: (pw) => /\d/.test(pw) },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [consent, setConsent] = useState({ terms: false, privacy: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!fullName.trim()) e.fullName = 'Full name is required';
    else if (fullName.trim().split(/\s+/).length < 2) e.fullName = 'Enter your first and last name';
    if (!email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email address';
    if (!password) e.password = 'Password is required';
    else if (!PW_RULES.every((r) => r.test(password))) e.password = 'Password does not meet all requirements';
    if (confirm !== password) e.confirm = 'Passwords do not match';
    if (!consent.terms) e.terms = 'You must accept the Terms of Service';
    if (!consent.privacy) e.privacy = 'You must accept the Privacy Policy';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setFormError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await register({ fullName, email, password });
      setDone(true);
      setTimeout(() => navigate('/dashboard', { replace: true }), 1600);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-6">
      <div className="w-full max-w-lg animate-slide-up">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="card p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-700">Create your student account</h1>
          <p className="mt-1.5 text-sm text-navy-400">
            Accounts are created as student accounts. Roles such as department officer and
            administrator are assigned by the institution.
          </p>

          {done ? (
            <div className="mt-6">
              <SuccessBanner
                title="Account created successfully"
                message="Welcome to UniResolve. Taking you to your dashboard…"
              />
              <div className="mt-6 flex justify-center">
                <div className="h-1.5 w-48 overflow-hidden rounded-full bg-navy-50">
                  <div className="h-full w-full origin-left animate-pulse rounded-full bg-teal-500" />
                </div>
              </div>
            </div>
          ) : (
            <>
              {formError && <div className="mt-5"><ErrorBanner message={formError} /></div>}

              <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="fullName" className="label">Full name</label>
                  <div className="relative">
                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
                    <input
                      id="fullName"
                      className={`input pl-10 ${errors.fullName ? 'input-error' : ''}`}
                      placeholder="e.g. Amara Okonkwo"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      autoComplete="name"
                      aria-invalid={!!errors.fullName}
                    />
                  </div>
                  <FieldError message={errors.fullName} />
                </div>

                <div>
                  <label htmlFor="email" className="label">Institutional email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
                    <input
                      id="email"
                      type="email"
                      className={`input pl-10 ${errors.email ? 'input-error' : ''}`}
                      placeholder="you@uniresolve.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      aria-invalid={!!errors.email}
                    />
                  </div>
                  <FieldError message={errors.email} />
                </div>

                <div>
                  <label htmlFor="password" className="label">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      className={`input pl-10 pr-10 ${errors.password ? 'input-error' : ''}`}
                      placeholder="Create a strong password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      aria-invalid={!!errors.password}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-navy-300 hover:text-navy-500"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {PW_RULES.map((r) => {
                      const ok = r.test(password);
                      return (
                        <li
                          key={r.label}
                          className={`flex items-center gap-1.5 text-xs font-medium ${
                            password.length === 0 ? 'text-navy-300' : ok ? 'text-teal-600' : 'text-navy-400'
                          }`}
                        >
                          {ok ? <Check size={13} /> : <X size={13} className={password.length === 0 ? '' : 'text-navy-300'} />}
                          {r.label}
                        </li>
                      );
                    })}
                  </ul>
                  <FieldError message={errors.password} />
                </div>

                <div>
                  <label htmlFor="confirm" className="label">Confirm password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
                    <input
                      id="confirm"
                      type="password"
                      className={`input pl-10 ${errors.confirm ? 'input-error' : ''}`}
                      placeholder="Repeat your password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      autoComplete="new-password"
                      aria-invalid={!!errors.confirm}
                    />
                  </div>
                  <FieldError message={errors.confirm} />
                </div>

                <div className="space-y-2.5 rounded-2xl bg-navy-50/60 p-4">
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-navy-500">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 rounded border-navy-200 text-teal-500 focus:ring-teal-300"
                      checked={consent.terms}
                      onChange={(e) => setConsent((c) => ({ ...c, terms: e.target.checked }))}
                    />
                    <span>
                      I accept the{' '}
                      <a href="#" className="font-semibold text-teal-600 hover:underline">Terms of Service</a>.
                    </span>
                  </label>
                  <FieldError message={errors.terms} />
                  <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-navy-500">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 rounded border-navy-200 text-teal-500 focus:ring-teal-300"
                      checked={consent.privacy}
                      onChange={(e) => setConsent((c) => ({ ...c, privacy: e.target.checked }))}
                    />
                    <span>
                      I consent to the{' '}
                      <a href="#" className="font-semibold text-teal-600 hover:underline">Privacy Policy</a>, including
                      processing of my concern data for resolution purposes.
                    </span>
                  </label>
                  <FieldError message={errors.privacy} />
                </div>

                <SpinnerButton type="submit" loading={loading} className="btn-primary w-full">
                  {loading ? 'Creating your account…' : 'Create account'}
                </SpinnerButton>
              </form>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-navy-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-teal-600 hover:text-teal-700">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
