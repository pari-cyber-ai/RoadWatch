import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthorityDashboardPage() {
  const { profile } = useAuth();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
          <ShieldAlert className="h-3.5 w-3.5" />
          Authority Protected Route
        </span>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">Authority Dispatch Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Signed in as <span className="font-semibold">{profile?.full_name}</span> ({profile?.department || 'Traffic Authority'}). Priority-ranked issue queue and worker assignment will be built in Phase 4.
        </p>
      </div>
    </div>
  );
}

