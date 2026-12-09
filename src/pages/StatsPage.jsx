import { useState } from 'react';
import { BarChart3, CheckCircle2, MapPin, Radio, RefreshCw } from 'lucide-react';
import IssueDetailModal from '../components/issues/IssueDetailModal';
import { CategoryBadge } from '../components/layout/StatusBadge';
import CategoryBarChart from '../components/stats/CategoryBarChart';
import KpiCards from '../components/stats/KpiCards';
import ResolutionRateChart from '../components/stats/ResolutionRateChart';
import TrendAreaChart from '../components/stats/TrendAreaChart';
import { usePublicStats } from '../hooks/usePublicStats';
import { formatRelativeTime } from '../utils/formatters';

export default function StatsPage() {
  const {
    kpis,
    categoryData,
    statusData,
    trendData,
    recentResolved,
    loading,
    error,
    refetch,
  } = usePublicStats();

  const [selectedIssue, setSelectedIssue] = useState(null);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              <BarChart3 className="h-3.5 w-3.5" />
              Public Transparency
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              <Radio className="h-3 w-3 animate-pulse" />
              Live Sync
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Public Progress &amp; Resolution Analytics
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Real-time accountability metrics across citizen reports, municipal dispatch, and field resolutions.
          </p>
        </div>

        <button
          type="button"
          onClick={refetch}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Stats
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Failed to load public analytics: {error}
        </div>
      )}

      {/* KPI Cards */}
      <KpiCards kpis={kpis} loading={loading} />

      {/* Primary Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <CategoryBarChart data={categoryData} />
        <TrendAreaChart data={trendData} />
      </div>

      {/* Status Pipeline & Category Resolution Time */}
      <ResolutionRateChart statusData={statusData} categoryData={categoryData} />

      {/* Recent Resolved Showcase */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recently Resolved Hazards</h2>
            <p className="text-xs text-slate-500">
              Verified field completions with proof-of-resolution notes
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : recentResolved.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              No resolved issues yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Completed repairs and clearance tasks will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentResolved.map((issue) => (
              <button
                key={issue.id}
                type="button"
                onClick={() => setSelectedIssue(issue)}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-emerald-300 hover:shadow-sm"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <CategoryBadge category={issue.category} />
                    <span className="text-[11px] font-medium text-emerald-700">
                      Resolved {formatRelativeTime(issue.resolved_at || issue.updated_at)}
                    </span>
                  </div>

                  {(issue.resolution_photo_url || issue.photo_url) && (
                    <img
                      src={issue.resolution_photo_url || issue.photo_url}
                      alt={issue.title}
                      className="h-32 w-full rounded-xl border border-slate-200 object-cover"
                    />
                  )}

                  <h3 className="line-clamp-1 text-sm font-bold text-slate-900">
                    {issue.title}
                  </h3>

                  {issue.resolution_notes && (
                    <p className="line-clamp-2 text-xs text-slate-600">
                      {issue.resolution_notes}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{issue.address || 'Pinned location'}</span>
                  </span>
                  {issue.assigned_worker_name && (
                    <span className="shrink-0 font-medium text-slate-700">
                      {issue.assigned_worker_name}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <IssueDetailModal
        issue={selectedIssue}
        onClose={() => setSelectedIssue(null)}
        onUpdated={refetch}
      />
    </div>
  );
}
