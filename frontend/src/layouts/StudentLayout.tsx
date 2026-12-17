import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Bell,
  Bot,
  ChevronDown,
  FolderOpen,
  FolderSearch,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  PlusCircle,
  Settings as SettingsIcon,
  User,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { unreadCount } from '../services/notificationService';

const NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/new-concern-ai', label: 'AI Concern', icon: Bot },
  { to: '/new-concern', label: 'Quick Concern', icon: PlusCircle },
  { to: '/parent-cases', label: 'AI Cases', icon: FolderSearch },
  { to: '/cases', label: 'My Cases', icon: FolderOpen },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

const TITLES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/new-concern': 'Quick Concern',
  '/new-concern-ai': 'AI Concern',
  '/ai-analysis': 'AI Analysis',
  '/ai-routing': 'Department Routing',
  '/ai-submitted': 'Submitted',
  '/parent-cases': 'AI Cases',
  '/cases': 'My Cases',
  '/notifications': 'Notifications',
  '/profile': 'Profile',
  '/settings': 'Settings',
};

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (user) unreadCount(user).then(setUnread).catch(() => {});
  }, [user, location.pathname]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const title = location.pathname.startsWith('/cases/') && location.pathname !== '/cases'
    ? 'Case Details'
    : location.pathname.startsWith('/parent-cases/') && location.pathname !== '/parent-cases'
    ? 'Case Tracking'
    : TITLES[location.pathname] ?? 'UniResolve';

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const initials = user?.avatarInitials ?? 'S';

  return (
    <div className="min-h-screen bg-surface">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy-700 text-white transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo light linkTo="/dashboard" />
          <button
            className="rounded-lg p-1.5 text-navy-200 hover:bg-white/10 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Student navigation">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-teal-500/15 text-teal-300'
                    : 'text-navy-100/80 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon size={18} />
              {label}
              {label === 'Notifications' && unread > 0 && (
                <span className="ml-auto rounded-full bg-teal-500 px-2 py-0.5 text-[11px] font-bold text-navy-800">
                  {unread}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-navy-100/80 transition-colors hover:bg-white/5 hover:text-white"
          >
            <LogOut size={18} /> Logout
          </button>
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-sm font-bold text-teal-300">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user?.fullName}</p>
              <p className="truncate text-xs text-navy-200/70">{user?.studentId}</p>
            </div>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-900/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main column */}
      <div className="lg:pl-64">
        {/* Top navigation */}
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-navy-100/70 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button
            className="rounded-lg p-2 text-navy-500 hover:bg-navy-50 lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <h1 className="text-base font-bold text-navy-700 sm:text-lg">{title}</h1>

          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/notifications"
              className="relative rounded-xl p-2 text-navy-500 transition-colors hover:bg-navy-50"
              aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`}
            >
              <Bell size={20} />
              {unread > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-2.5 w-2.5 rounded-full bg-teal-500 ring-2 ring-white" />
              )}
            </Link>

            <div className="relative">
              <button
                className="flex items-center gap-2.5 rounded-xl p-1.5 pr-2 transition-colors hover:bg-navy-50"
                onClick={() => setMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-700 text-sm font-bold text-teal-300">
                  {initials}
                </div>
                <span className="hidden text-sm font-semibold text-navy-700 sm:block">
                  {user?.fullName?.split(' ')[0]}
                </span>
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
                    <Link to="/profile" className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-navy-600 hover:bg-navy-50" role="menuitem">
                      <User size={16} /> My Profile
                    </Link>
                    <Link to="/settings" className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-navy-600 hover:bg-navy-50" role="menuitem">
                      <LifeBuoy size={16} /> Settings
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                      role="menuitem"
                    >
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
