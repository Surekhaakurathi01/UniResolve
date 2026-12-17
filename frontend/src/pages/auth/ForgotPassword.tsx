import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Mail, MailCheck } from 'lucide-react';
import Logo from '../../components/Logo';
import { FieldError, SpinnerButton } from '../../components/ui';
import { requestPasswordReset } from '../../services/authService';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setError('');
    if (!email.trim()) return setError('Email is required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address');
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch {
      setError('Could not send the reset request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface p-6">
      <div className="w-full max-w-md animate-slide-up">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        {sent ? (
          <div className="card p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
              <MailCheck size={26} />
            </div>
            <h1 className="mt-5 text-xl font-extrabold text-navy-700">Check your inbox</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-navy-400">
              If an account exists for <span className="font-semibold text-navy-600">{email}</span>,
              we've sent a password reset link. The link expires in 30 minutes.
            </p>
            <p className="mt-3 text-xs text-navy-300">
              Didn't get the email? Check your spam folder, or try again.
            </p>
            <button className="btn-secondary mt-6 w-full" onClick={() => { setSent(false); setEmail(''); }}>
              Use a different email
            </button>
            <Link to="/login" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600 hover:text-teal-700">
              <ArrowLeft size={15} /> Back to sign in
            </Link>
          </div>
        ) : (
          <div className="card p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
              <KeyRound size={22} />
            </div>
            <h1 className="mt-4 text-center text-xl font-extrabold text-navy-700">Reset your password</h1>
            <p className="mt-2 text-center text-sm text-navy-400">
              Enter the email linked to your UniResolve account and we'll send you a reset link.
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="label">Email address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />
                  <input
                    id="email"
                    type="email"
                    className={`input pl-10 ${error ? 'input-error' : ''}`}
                    placeholder="you@uniresolve.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    aria-invalid={!!error}
                  />
                </div>
                <FieldError message={error} />
              </div>
              <SpinnerButton type="submit" loading={loading} className="btn-primary w-full">
                {loading ? 'Sending reset link…' : 'Send reset link'}
              </SpinnerButton>
            </form>

            <p className="mt-6 text-center text-sm text-navy-400">
              Remembered it?{' '}
              <Link to="/login" className="font-semibold text-teal-600 hover:text-teal-700">Sign in</Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
