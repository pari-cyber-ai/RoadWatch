import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Wrench } from 'lucide-react';
import IssueDetailModal from '../components/issues/IssueDetailModal';
import ResolveTaskModal from '../components/worker/ResolveTaskModal';
import WorkerTaskCard from '../components/worker/WorkerTaskCard';
import { useAuth } from '../context/AuthContext';
import { useIssues } from '../hooks/useIssues';
import { supabase } from '../lib/supabaseClient';

export default function WorkerPanelPage() {
  const { user, profile, role, refreshProfile } = useAuth();
  const { issues, loading, error, refetch } = useIssues({
    assignedWorkerId: user?.id,
    excludeRejected: true,
  });

  const [tab, setTab] = useState('active'); // 'active' | 'resolved'
  const [inspectIssueId, setInspectIssueId] = useState(null);
  const [resolveIssueId, setResolveIssueId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [togglingAvailability, setTogglingAvailability] = useState(false);

  const sortedTasks = useMemo(() => {
    return [...issues].sort((a, b) => {
      const scoreDiff =
        (b.effective_priority_score ?? b.base_priority_score ?? 0) -
        (a.effective_priority_score ?? a.base_priority_score ?? 0);
      if (scoreDiff !== 0) return scoreDiff;
      return new Date(a.created_at) - new Date(b.created_at);
    });
  }, [issues]);

  const activeTasks = useMemo(
    () => sortedTasks.filter((t) => t.status === 'assigned' || t.status === 'in_progress'),
    [sortedTasks]
  );

  const resolvedTasks = useMemo(
    () => sortedTasks.filter((t) => t.status === 'resolved'),
    [sortedTasks]
  );

  const displayedTasks = tab === 'active' ? activeTasks : resolvedTasks;

  const inspectIssue = useMemo(
    () => issues.find((i) => i.id === inspectIssueId) || null,
    [issues, inspectIssueId]
  );

  const resolveIssue = useMemo(
    () => issues.find((i) => i.id === resolveIssueId) || null,
    [issues, resolveIssueId]
  );

  const handleStartWork = async (issue, fieldNote) => {
    setActionError('');
    try {
      const { error: updateErr } = await supabase
        .from('issues')
        .update({ status: 'in_progress' })
        .eq('id', issue.id);

      if (updateErr) throw updateErr;

      await supabase.from('issue_updates').insert({
        issue_id: issue.id,
        actor_id: user.id,
        actor_role: role || 'worker',
        previous_status: issue.status,
        new_status: 'in_progress',
        comment: fieldNote || 'Field crew started work on-site.',
      });

      await refetch();
    } catch (err) {
      setActionError(err.message || 'Could not start task.');
    }
  };

  const handleToggleAvailability = async () => {
    if (!profile?.id) return;
    setTogglingAvailability(true);
    setActionError('');
    try {
      const { error: availErr } = await supabase
        .from('profiles')
        .update({ is_available: !profile.is_available })
        .eq('id', profile.id);
      if (availErr) throw availErr;
      await refreshProfile();
    } catch (err) {
      setActionError(err.message || 'Could not update availability.');
    } finally {
      setTogglingAvailability(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            <Wrench className="h-3.5 w-3.5" />
            Field Worker Panel
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">My Assigned Tasks</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {profile?.full_name} · {profile?.department || 'Field Crew'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={togglingAvailability}
            onClick={handleToggleAvailability}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              profile?.is_available
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                profile?.is_available ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {profile?.is_available ? 'Available for Dispatch' : 'Marked Busy'}
          </button>

          <button
            type="button"
            onClick={refetch}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
            tab === 'active' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Active Tasks ({activeTasks.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('resolved')}
          className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
            tab === 'resolved' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Completed ({resolvedTasks.length})
        </button>
      </div>

      {(error || actionError) && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error || actionError}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : displayedTasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-sm font-bold text-slate-900">
            {tab === 'active' ? 'No active tasks assigned' : 'No completed tasks yet'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {tab === 'active'
              ? 'New dispatches from traffic authorities will appear here automatically.'
              : 'Resolved jobs with proof photos will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedTasks.map((task) => (
            <WorkerTaskCard
              key={task.id}
              issue={task}
              onStartWork={handleStartWork}
              onOpenResolve={(item) => setResolveIssueId(item.id)}
              onInspect={(item) => setInspectIssueId(item.id)}
            />
          ))}
        </div>
      )}

      <IssueDetailModal
        issue={inspectIssue}
        onClose={() => setInspectIssueId(null)}
        onUpdated={refetch}
      />

      <ResolveTaskModal
        issue={resolveIssue}
        onClose={() => setResolveIssueId(null)}
        onResolved={refetch}
      />
    </div>
  );
}
