import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, BarChart3, ChevronDown, GitBranch,
  LayoutDashboard, LogOut, Menu, Shield, Users, X,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/accounts', label: 'Accounts', icon: Users },
  { to: '/admin/activity', label: 'Activity Log', icon: Activity },
  { to: '/admin/routing', label: 'Routing Config', icon: GitBranch },
];

const TITLES: Record<string, string> = {
  '/admin/dashboard': 'Platform Overview',
  '/admin/analytics': 'Analytics',
  '/admin/accounts': 'Account Management',
  '/admin/activity': 'Activity Log',
  '/admin/routing': 'Routing Configuration',
};

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const title = TITLES[location.pathname] ?? 'Admin';
  const handleLogout = () => { logout(); navigate('/', { replace: true }); };
  const initials = user?.avatarInitials ?? 'A';

  return (
    <div className="min-h-screen bg-surface">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-800 text-white transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo light linkTo="/admin/dashboard" />
          <button className="rounded-lg p-1.5 text-navy-200 hover:bg-white/10 lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <div className="mx-3 mb-2 rounded-xl bg-white/5 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/20">
              <Shield size={14} className="text-teal-300" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white">Administration</p>
              <p className="text-[10px] font-semibold text-teal-400">Platform Admin</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-teal-500/15 text-teal-300' : 'text-navy-100/80 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon size={18} />{label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-navy-100/80 hover:bg-white/5 hover:text-white">
            <LogOut size={18} /> Logout
          </button>
          <div className="mt-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-sm font-bold text-teal-300">{initials}</div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.fullName}</p>
              <p className="truncate text-xs text-navy-200/70">{user?.title ?? 'Administrator'}</p>
            </div>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-navy-900/50 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-navy-100/70 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-navy-500 hover:bg-navy-50 lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <h1 className="text-base font-bold text-navy-700 sm:text-lg">{title}</h1>
          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <button
                className="flex items-center gap-2.5 rounded-xl p-1.5 pr-2 hover:bg-navy-50"
                onClick={() => setMenuOpen(v => !v)}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-700 text-sm font-bold text-teal-300">{initials}</div>
                <span className="hidden text-sm font-semibold text-navy-700 sm:block">{user?.fullName?.split(' ')[0]}</span>
                <ChevronDown size={15} className="text-navy-300" />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-2xl bg-white py-1.5 shadow-card-hover ring-1 ring-navy-100 animate-fade-in" role="menu">
                    <div className="border-b border-navy-50 px-4 py-2.5">
                      <p className="truncate text-sm font-semibold text-navy-700">{user?.fullName}</p>
                      <p className="truncate text-xs text-navy-400">{user?.email}</p>
                    </div>
                    <button onClick={handleLogout} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50" role="menuitem">
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
