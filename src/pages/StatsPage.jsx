import { BarChart3 } from 'lucide-react';

export default function StatsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
          <BarChart3 className="h-3.5 w-3.5" />
          Public Analytics Route
        </span>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">Public Progress &amp; Transparency Stats</h1>
        <p className="mt-1 text-sm text-slate-600">
          Phase 1 shell ready. Recharts KPI cards, category breakdown, and resolution trend charts will be implemented in Phase 5.
        </p>
      </div>
    </div>
  );
}

