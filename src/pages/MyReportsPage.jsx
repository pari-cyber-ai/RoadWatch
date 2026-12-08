import { ClipboardList } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function MyReportsPage() {
  const { profile } = useAuth();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
          <ClipboardList className="h-3.5 w-3.5" />
          Citizen Protected Route
        </span>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">My Reported Issues</h1>
        <p className="mt-1 text-sm text-slate-600">
          Signed in as <span className="font-semibold">{profile?.full_name}</span>. Your submitted reports and live status timelines will be built in Phase 2.
        </p>
      </div>
    </div>
  );
}

