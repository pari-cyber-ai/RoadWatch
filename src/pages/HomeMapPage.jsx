import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Radio } from 'lucide-react';
import IssueDetailModal from '../components/issues/IssueDetailModal';
import LiveIssueMap from '../components/map/LiveIssueMap';
import MapFilterBar from '../components/map/MapFilterBar';
import { useAuth } from '../context/AuthContext';
import { useIssues } from '../hooks/useIssues';
import { USER_ROLES } from '../lib/constants';

export default function HomeMapPage() {
  const { isAuthenticated, role } = useAuth();
  const { issues, loading, error, refetch } = useIssues();

  const [filters, setFilters] = useState({
    category: 'all',
    status: 'active',
    severity: 'all',
  });
  const [flyToCenter, setFlyToCenter] = useState(null);
  const [selectedIssueId, setSelectedIssueId] = useState(null);

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (filters.category !== 'all' && issue.category !== filters.category) return false;
      if (filters.severity !== 'all' && issue.severity !== filters.severity) return false;
      if (filters.status === 'active') {
        if (issue.status === 'resolved' || issue.status === 'rejected') return false;
      } else if (filters.status !== 'all' && issue.status !== filters.status) {
        return false;
      }
      return true;
    });
  }, [issues, filters]);

  const selectedIssue = useMemo(
    () => issues.find((i) => i.id === selectedIssueId) || null,
    [issues, selectedIssueId]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">Live Road Issue Map</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              <Radio className="h-3 w-3 animate-pulse" />
              Realtime
            </span>
          </div>
          <p className="mt-0.5 text-sm text-slate-600">
            Click any marker to inspect hazard photos, community confirmations, and status updates.
          </p>
        </div>

        {isAuthenticated && role === USER_ROLES.CITIZEN ? (
          <Link
            to="/report"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800"
          >
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Report Road Issue
          </Link>
        ) : !isAuthenticated ? (
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            Sign in to Report
          </Link>
        ) : null}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Failed to load issues: {error}
        </div>
      )}

      <MapFilterBar
        filters={filters}
        onChange={setFilters}
        totalVisible={filteredIssues.length}
        onSelectSearchLocation={setFlyToCenter}
        onRefresh={refetch}
        loading={loading}
      />

      <LiveIssueMap
        issues={filteredIssues}
        flyToCenter={flyToCenter}
        onSelectIssue={(issue) => setSelectedIssueId(issue.id)}
        heightClass="h-[560px]"
      />

      <IssueDetailModal
        issue={selectedIssue}
        onClose={() => setSelectedIssueId(null)}
        onUpdated={refetch}
      />
    </div>
  );
}
