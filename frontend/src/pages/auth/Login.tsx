import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, Mail, ShieldCheck } from 'lucide-react';
import Logo from '../../components/Logo';
import { ErrorBanner, FieldError, SpinnerButton } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { getStoredEmail, homeForRole } from '../../services/authService';

const DEMO = [
  { role: 'Student', email: 'student@uniresolve.edu', password: 'student123' },
  { role: 'Academic Department', email: 'academic@uniresolve.edu', password: 'academic123' },
  { role: 'Examination Cell', email: 'exam@uniresolve.edu', password: 'exam123' },
  { role: 'Student Welfare Department', email: 'welfare@uniresolve.edu', password: 'welfare123' },
  { role: 'Admin', email: 'admin@uniresolve.edu', password: 'admin123' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = getStoredEmail();
    if (saved) {
      setEmail(saved);
      setRemember(true);
    }
  }, []);

  const validate = () => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email address';
    if (!password) e.password = 'Password is required';
    else if (password.length < 6) e.password = 'Password must be at least 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setFormError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const user = await login(email, password, remember);
      navigate(homeForRole(user.role), { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (d: (typeof DEMO)[number]) => {
    setEmail(d.email);
    setPassword(d.password);
    setErrors({});
    setFormError('');
  };

  return (
    <div className="flex min-h-screen">
      {/* Left panel */}
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-navy-700 p-10 lg:flex">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-teal-500/15 blur-3xl" aria-hidden="true" />
        <Logo light linkTo="/" />
        <div>
          <h2 className="max-w-md text-3xl font-extrabold leading-tight text-white">
            Every Student Concern Deserves a Resolution.
          </h2>
          <p className="mt-4 max-w-sm leading-relaxed text-navy-100/75">
            Sign in to follow your cases, respond to departments and raise new concerns
            from one place.
          </p>
          <div className="mt-8 flex items-center gap-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
            <ShieldCheck className="text-teal-400" size={22} />
            <p className="text-xs leading-relaxed text-navy-100/80">
              Role-based access: students, department officers and administrators each see
              exactly what they should.
            </p>
          </div>
        </div>
        <p className="text-xs text-navy-200/50">© {new Date().getFullYear()} UniResolve — UniResolve</p>
      </div>

      {/* Form */}
      <div className="flex flex-1 items-center justify-center bg-surface p-6">
        <div className="w-full max-w-md animate-slide-up">
          <div className="mb-8 lg:hidden">
            <Logo linkTo="/" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-700">Welcome back</h1>
          <p className="mt-1.5 text-sm text-navy-400">Sign in to your UniResolve account</p>

          {formError && <div className="mt-5"><ErrorBanner message={formError} /></div>}

          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="label">Email address</label>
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
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="label">Password</label>
                <Link to="/forgot-password" className="text-xs font-semibold text-teal-600 hover:text-teal-700">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`input pl-10 pr-10 ${errors.password ? 'input-error' : ''}`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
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
              <FieldError message={errors.password} />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-navy-500">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-navy-200 text-teal-500 focus:ring-teal-300"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember me on this device
            </label>

            <SpinnerButton type="submit" loading={loading} className="btn-primary w-full">
              {loading ? 'Signing in…' : 'Sign in'}
              {!loading && <LogIn size={16} />}
            </SpinnerButton>
          </form>

          <p className="mt-6 text-center text-sm text-navy-400">
            New to UniResolve?{' '}
            <Link to="/register" className="font-semibold text-teal-600 hover:text-teal-700">
              Create a student account
            </Link>
          </p>

          {/* Demo accounts */}
          <div className="mt-8 rounded-2xl border border-navy-100 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-navy-400">
              Demo accounts (click to fill)
            </p>
            <div className="mt-3 space-y-2">
              {DEMO.map((d) => (
                <button
                  key={d.role}
                  type="button"
                  onClick={() => fillDemo(d)}
                  className="flex w-full items-center justify-between rounded-xl border border-navy-50 bg-surface px-3.5 py-2.5 text-left transition-colors hover:border-teal-200 hover:bg-teal-50"
                >
                  <span className="text-sm font-semibold text-navy-600">{d.role}</span>
                  <span className="font-mono text-xs text-navy-400">{d.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
