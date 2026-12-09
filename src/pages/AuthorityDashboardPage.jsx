import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
} from 'lucide-react';
import AssignWorkerModal from '../components/authority/AssignWorkerModal';
import PriorityQueueTable from '../components/authority/PriorityQueueTable';
import IssueDetailModal from '../components/issues/IssueDetailModal';
import LiveIssueMap from '../components/map/LiveIssueMap';
import { useAuth } from '../context/AuthContext';
import { useIssues } from '../hooks/useIssues';
import { useWorkers } from '../hooks/useWorkers';
import { ISSUE_CATEGORIES, ISSUE_SEVERITIES, ISSUE_STATUSES } from '../lib/constants';

export default function AuthorityDashboardPage() {
  const { profile } = useAuth();
  const { issues, loading, error, refetch } = useIssues({ excludeRejected: false });
  const { workers, loading: workersLoading } = useWorkers(issues);

  const [filters, setFilters] = useState({
    category: 'all',
    severity: 'all',
    status: 'active',
    area: '',
    unassignedOnly: false,
  });

  const [flyToCenter, setFlyToCenter] = useState(null);
  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [inspectIssueId, setInspectIssueId] = useState(null);
  const [manageIssueId, setManageIssueId] = useState(null);

  const rankedIssues = useMemo(() => {
    const q = filters.area.trim().toLowerCase();

    return issues
      .filter((issue) => {
        if (filters.category !== 'all' && issue.category !== filters.category) return false;
        if (filters.severity !== 'all' && issue.severity !== filters.severity) return false;
        if (filters.unassignedOnly && issue.assigned_worker_id) return false;

        if (filters.status === 'active') {
          if (issue.status === 'resolved' || issue.status === 'rejected') return false;
        } else if (filters.status !== 'all' && issue.status !== filters.status) {
          return false;
        }

        if (q) {
          const hay = `${issue.title || ''} ${issue.address || ''} ${issue.description || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const scoreDiff =
          (b.effective_priority_score ?? b.base_priority_score ?? 0) -
          (a.effective_priority_score ?? a.base_priority_score ?? 0);
        if (scoreDiff !== 0) return scoreDiff;
        return new Date(a.created_at) - new Date(b.created_at);
      });
  }, [issues, filters]);

  const stats = useMemo(() => {
    const open = issues.filter((i) => !['resolved', 'rejected'].includes(i.status));
    const unassigned = open.filter((i) => !i.assigned_worker_id);
    const inProgress = open.filter((i) => i.status === 'in_progress');
    const availableWorkers = workers.filter((w) => w.is_available);
    return {
      openCount: open.length,
      unassignedCount: unassigned.length,
      inProgressCount: inProgress.length,
      availableWorkersCount: availableWorkers.length,
    };
  }, [issues, workers]);

  const inspectIssue = useMemo(
    () => issues.find((i) => i.id === inspectIssueId) || null,
    [issues, inspectIssueId]
  );

  const manageIssue = useMemo(
    () => issues.find((i) => i.id === manageIssueId) || null,
    [issues, manageIssueId]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
            <ShieldAlert className="h-3.5 w-3.5" />
            Authority Dispatch Control
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Priority-Ranked Issue Queue
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Signed in as <span className="font-semibold">{profile?.full_name}</span> (
            {profile?.department || 'Traffic Control HQ'}).
          </p>
        </div>

        <button
          type="button"
          onClick={refetch}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Queue
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Active Issues</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{stats.openCount}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
          <p className="text-xs font-medium text-amber-800">Unassigned</p>
          <p className="mt-1 text-2xl font-bold text-amber-900">{stats.unassignedCount}</p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 shadow-xs">
          <p className="text-xs font-medium text-sky-800">In Progress</p>
          <p className="mt-1 text-2xl font-bold text-sky-900">{stats.inProgressCount}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
          <p className="text-xs font-medium text-emerald-800">Available Workers</p>
          <p className="mt-1 text-2xl font-bold text-emerald-900">
            {workersLoading ? '...' : `${stats.availableWorkersCount}/${workers.length}`}
          </p>
        </div>
      </div>

      {/* Worker Workload & Availability Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
          <Users className="h-4 w-4" />
          Field Crew Workload &amp; Availability
        </div>
        {workersLoading ? (
          <p className="text-xs text-slate-400">Loading field workers...</p>
        ) : workers.length === 0 ? (
          <p className="text-xs text-slate-500">No worker profiles found.</p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {workers.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">{w.full_name}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    {w.department || 'Field Crew'}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      w.is_available
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {w.is_available ? 'Available' : 'Busy'}
                  </span>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-700">
                    {w.activeCount} active
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filters.area}
            onChange={(e) => setFilters({ ...filters, area: e.target.value })}
            placeholder="Filter by area, street, or keyword..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs focus:border-slate-900 focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="all">All Categories</option>
          {Object.values(ISSUE_CATEGORIES).map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          value={filters.severity}
          onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="all">All Severities</option>
          {Object.values(ISSUE_SEVERITIES).map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="active">Active Queue</option>
          <option value="all">All Statuses</option>
          {Object.values(ISSUE_STATUSES).map((st) => (
            <option key={st.key} value={st.key}>
              {st.label}
            </option>
          ))}
        </select>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={filters.unassignedOnly}
            onChange={(e) => setFilters({ ...filters, unassignedOnly: e.target.checked })}
            className="accent-slate-900"
          />
          Unassigned only
        </label>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Failed to load queue: {error}
        </div>
      )}

      {/* Split View: Priority Queue + Synchronized Map */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <PriorityQueueTable
            issues={rankedIssues}
            loading={loading}
            selectedIssueId={selectedIssueId}
            onFocusIssue={(issue) => {
              setSelectedIssueId(issue.id);
              setFlyToCenter([issue.latitude, issue.longitude]);
            }}
            onInspectIssue={(issue) => setInspectIssueId(issue.id)}
            onManageIssue={(issue) => setManageIssueId(issue.id)}
          />
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-20">
            <LiveIssueMap
              issues={rankedIssues.filter((i) => i.status !== 'rejected')}
              flyToCenter={flyToCenter}
              onSelectIssue={(issue) => setInspectIssueId(issue.id)}
              heightClass="h-[520px]"
            />
            <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Click &ldquo;Map&rdquo; on any queue item to fly directly to the incident location.
            </p>
          </div>
        </div>
      </div>

      <IssueDetailModal
        issue={inspectIssue}
        onClose={() => setInspectIssueId(null)}
        onUpdated={refetch}
      />

      <AssignWorkerModal
        issue={manageIssue}
        workers={workers}
        onClose={() => setManageIssueId(null)}
        onSaved={refetch}
      />
    </div>
  );
}
