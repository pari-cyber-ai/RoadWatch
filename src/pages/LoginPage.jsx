import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, KeyRound, Mail, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME_ROUTES } from '../lib/constants';

const DEMO_ACCOUNTS = [
  { label: 'Citizen', email: 'citizen@roadwatch.demo', password: 'Password123!' },
  { label: 'Authority', email: 'authority@roadwatch.demo', password: 'Password123!' },
  { label: 'Worker 1', email: 'worker1@roadwatch.demo', password: 'Password123!' },
];

export default function LoginPage() {
  const { isAuthenticated, role, signIn, signUp, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [fullName, setFullName] = useState('');
  const [requestedRole, setRequestedRole] = useState('citizen');
  const [accessCode, setAccessCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  if (isAuthenticated && role) {
    const target = location.state?.from?.pathname || ROLE_HOME_ROUTES[role] || '/';
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!isSupabaseConfigured) {
      setError('Supabase is not configured. Copy .env.example to .env and add your project credentials.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const { profile } = await signIn({ email: email.trim(), password });
        const destination =
          location.state?.from?.pathname || ROLE_HOME_ROUTES[profile?.role] || '/';
        navigate(destination, { replace: true });
      } else {
        if (fullName.trim().length < 2) {
          setError('Please enter your full name (at least 2 characters).');
          setSubmitting(false);
          return;
        }
        if (requestedRole !== 'citizen' && !accessCode.trim()) {
          setError(`An access code is required to register as ${requestedRole}.`);
          setSubmitting(false);
          return;
        }
        const data = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          requestedRole,
          accessCode: accessCode.trim(),
        });
        if (data?.session) {
          navigate('/', { replace: true });
        } else {
          setMessage('Account created! Check your email to confirm your address, then sign in.');
          setMode('signin');
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (account) => {
    setMode('signin');
    setEmail(account.email);
    setPassword(account.password);
    setError('');
    setMessage('');
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md items-center px-4 py-10">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {mode === 'signin' ? 'Sign in to RoadWatch' : 'Create RoadWatch Account'}
            </h1>
            <p className="text-xs text-slate-500">
              Smart Road Issue Reporting &amp; ITS Dispatch
            </p>
          </div>
        </div>

        {/* Mode toggle */}
        <div className="mb-6 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError('');
              setMessage('');
            }}
            className={`rounded-md py-2 text-sm font-medium transition ${
              mode === 'signin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
              setMessage('');
            }}
            className={`rounded-md py-2 text-sm font-medium transition ${
              mode === 'signup' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="fullName">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Account Role
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'citizen', label: 'Citizen' },
                    { key: 'worker', label: 'Worker' },
                    { key: 'authority', label: 'Authority' },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setRequestedRole(item.key);
                        if (item.key === 'citizen') setAccessCode('');
                      }}
                      className={`rounded-lg border py-2 text-xs font-semibold transition ${
                        requestedRole === item.key
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {requestedRole !== 'citizen' && (
                <div>
                  <label
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                    htmlFor="accessCode"
                  >
                    {requestedRole === 'authority' ? 'Authority' : 'Worker'} Access Code
                  </label>
                  <div className="relative">
                    <ShieldCheck className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                    <input
                      id="accessCode"
                      type="password"
                      required
                      value={accessCode}
                      onChange={(e) => setAccessCode(e.target.value)}
                      placeholder="Enter issued access code"
                      className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Validated on the server. Invalid codes fall back to Citizen.
                  </p>
                </div>
              )}
            </>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="email">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'signin'
                ? 'Sign In'
                : 'Create Citizen Account'}
          </button>
        </form>

        {/* Demo quick-fill helper for seeded accounts */}
        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="mb-2 text-xs font-medium text-slate-500">
            Quick-fill seeded demo accounts (from <code>setup_all.sql</code>):
          </p>
          <div className="flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

