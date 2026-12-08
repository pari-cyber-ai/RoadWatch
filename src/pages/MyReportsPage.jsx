import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ClipboardList } from 'lucide-react';
import IssueCard from '../components/issues/IssueCard';
import IssueDetailModal from '../components/issues/IssueDetailModal';
import { useAuth } from '../context/AuthContext';
import { useIssues } from '../hooks/useIssues';

export default function MyReportsPage() {
  const { user } = useAuth();
  const { issues, loading, error, refetch } = useIssues({
    reporterId: user?.id,
    excludeRejected: false,
  });

  const [tab, setTab] = useState('all'); // 'all' | 'active' | 'resolved'
  const [selectedIssueId, setSelectedIssueId] = useState(null);

  const filtered = useMemo(() => {
    return issues.filter((issue) => {
      if (tab === 'active') return !['resolved', 'rejected'].includes(issue.status);
      if (tab === 'resolved') return issue.status === 'resolved';
      return true;
    });
  }, [issues, tab]);

  const selectedIssue = useMemo(
    () => issues.find((i) => i.id === selectedIssueId) || null,
    [issues, selectedIssueId]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Reported Issues</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track live dispatch progress, worker assignments, and resolution proof for your submissions.
          </p>
        </div>

        <Link
          to="/report"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <AlertTriangle className="h-4 w-4 text-amber-400" />
          New Report
        </Link>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        {[
          { key: 'all', label: `All (${issues.length})` },
          {
            key: 'active',
            label: `Active (${issues.filter((i) => !['resolved', 'rejected'].includes(i.status)).length})`,
          },
          {
            key: 'resolved',
            label: `Resolved (${issues.filter((i) => i.status === 'resolved').length})`,
          },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === item.key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Failed to load your reports: {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">No reports in this view</h2>
          <p className="mt-1 text-xs text-slate-500">
            When you submit road hazards, they will appear here with live status updates.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              onSelect={(item) => setSelectedIssueId(item.id)}
            />
          ))}
        </div>
      )}

      <IssueDetailModal
        issue={selectedIssue}
        onClose={() => setSelectedIssueId(null)}
        onUpdated={refetch}
      />
    </div>
  );
}
