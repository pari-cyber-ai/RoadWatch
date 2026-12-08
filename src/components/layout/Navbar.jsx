import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { USER_ROLES } from '../../lib/constants';

const ROLE_BADGE_STYLES = {
  citizen: 'bg-sky-100 text-sky-800',
  authority: 'bg-purple-100 text-purple-800',
  worker: 'bg-amber-100 text-amber-800',
};

export default function Navbar() {
  const { isAuthenticated, profile, role, signOut, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      setMobileOpen(false);
      navigate('/login');
    } catch (err) {
      console.error('Sign out failed:', err.message);
    }
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-slate-900 text-white'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const links = [
    { to: '/', label: 'Live Map', icon: MapPin, show: true },
    { to: '/stats', label: 'Public Stats', icon: BarChart3, show: true },
    {
      to: '/report',
      label: 'Report Issue',
      icon: AlertTriangle,
      show: isAuthenticated && role === USER_ROLES.CITIZEN,
    },
    {
      to: '/my-reports',
      label: 'My Reports',
      icon: ClipboardList,
      show: isAuthenticated && role === USER_ROLES.CITIZEN,
    },
    {
      to: '/authority',
      label: 'Authority Dashboard',
      icon: ShieldAlert,
      show: isAuthenticated && role === USER_ROLES.AUTHORITY,
    },
    {
      to: '/worker',
      label: 'Worker Panel',
      icon: Wrench,
      show: isAuthenticated && role === USER_ROLES.WORKER,
    },
  ].filter((item) => item.show);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      {!isSupabaseConfigured && (
        <div className="bg-amber-500 px-4 py-1.5 text-center text-xs font-medium text-slate-950">
          Supabase env vars not configured. Copy <code>.env.example</code> to <code>.env</code> and add your project credentials.
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">RoadWatch</span>
            <span className="ml-2 hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600 sm:inline-block">
              ITS
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={navLinkClass}>
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop auth controls */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                <span className="text-sm font-medium text-slate-800">
                  {profile?.full_name || 'User'}
                </span>
                {role && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${
                      ROLE_BADGE_STYLES[role] || 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {role}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {links.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-3 border-t border-slate-100 pt-3">
            {isAuthenticated ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-800">
                    {profile?.full_name || 'User'}
                  </span>
                  {role && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${
                        ROLE_BADGE_STYLES[role] || 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {role}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

