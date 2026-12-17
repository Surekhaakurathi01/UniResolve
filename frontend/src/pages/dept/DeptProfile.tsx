import { useState, type FormEvent } from 'react';
import { Building2, KeyRound, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SpinnerButton, SuccessBanner } from '../../components/ui';

export default function DeptProfile() {
  const { user } = useAuth();
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!user) return null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await new Promise(r => setTimeout(r, 600));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="card overflow-hidden animate-fade-in">
        <div className="h-20 bg-gradient-to-r from-navy-700 to-navy-600" />
        <div className="px-6 pb-6">
          <div className="-mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-500 text-xl font-extrabold text-white ring-4 ring-white">{user.avatarInitials}</div>
          <h2 className="mt-3 text-xl font-extrabold text-navy-700">{user.fullName}</h2>
          <p className="text-sm text-navy-400">{user.title}</p>
          <div className="mt-4 flex items-center gap-2 text-sm text-navy-500">
            <Building2 size={15} className="text-teal-500" /> {user.department}
            {user.departmentCode && <span className="rounded-md bg-navy-50 px-2 py-0.5 font-mono text-xs font-bold text-navy-600">{user.departmentCode}</span>}
          </div>
          <p className="mt-1 text-sm text-navy-400">{user.email}</p>
        </div>
      </div>

      {saved && <div className="mt-4"><SuccessBanner title="Saved" message="Profile updated." /></div>}

      <div className="card mt-5 p-6">
        <h3 className="flex items-center gap-2 text-sm font-bold text-navy-700 mb-4"><KeyRound size={15} className="text-teal-500" /> Contact Details</h3>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="ph">Phone number (optional)</label>
            <input id="ph" className="input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+234 …" />
          </div>
          <SpinnerButton type="submit" loading={saving}><Save size={14} /> Save</SpinnerButton>
        </form>
      </div>
    </div>
  );
}
