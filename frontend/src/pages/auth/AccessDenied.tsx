import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { homeForRole } from '../../services/authService';

export default function AccessDenied() {
  const { user } = useAuth();

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface p-6">
      <section className="card w-full max-w-md p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <ShieldAlert size={26} />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-navy-700">Access restricted</h1>
        <p className="mt-2 text-sm leading-relaxed text-navy-400">
          This workspace is not available to your account. Choose the workspace for your role
          or sign in with an authorized account.
        </p>
        {user && (
          <Link to={homeForRole(user.role)} className="btn-primary mt-6 w-full">
            <ArrowLeft size={16} /> Return to your workspace
          </Link>
        )}
      </section>
    </main>
  );
}
