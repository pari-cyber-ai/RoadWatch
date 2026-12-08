import { Clock, MapPin, ThumbsUp, User, Wrench, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useIssueDetails } from '../../hooks/useIssueDetails';
import { formatDateTime, formatRelativeTime } from '../../utils/formatters';
import { getPriorityBreakdown } from '../../utils/priorityScore';
import {
  CategoryBadge,
  PriorityBadge,
  SeverityBadge,
  StatusBadge,
} from '../layout/StatusBadge';

export default function IssueDetailModal({ issue, onClose, onUpdated }) {
  const { isAuthenticated } = useAuth();
  const { updates, hasConfirmed, loading, confirming, toggleConfirmation } =
    useIssueDetails(issue?.id);

  if (!issue) return null;

  const breakdown = getPriorityBreakdown(issue);
  const isActive = issue.status !== 'resolved' && issue.status !== 'rejected';

  const handleConfirmClick = async () => {
    try {
      await toggleConfirmation();
      onUpdated?.();
    } catch (err) {
      console.error('Confirmation toggle failed:', err.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={issue.category} />
              <SeverityBadge severity={issue.severity} />
              <StatusBadge status={issue.status} />
              <PriorityBadge score={issue.effective_priority_score ?? issue.base_priority_score} />
            </div>
            <h2 className="text-lg font-bold text-slate-900">{issue.title}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Photos */}
          {(issue.photo_url || issue.resolution_photo_url) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {issue.photo_url && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Reported Photo
                  </p>
                  <img
                    src={issue.photo_url}
                    alt={issue.title}
                    className="h-48 w-full rounded-xl border border-slate-200 object-cover"
                  />
                </div>
              )}
              {issue.resolution_photo_url && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Resolution Proof
                  </p>
                  <img
                    src={issue.resolution_photo_url}
                    alt="Resolution proof"
                    className="h-48 w-full rounded-xl border border-emerald-200 object-cover"
                  />
                </div>
              )}
            </div>
          )}

          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Description
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{issue.description}</p>
          </div>

          {/* Metadata Grid */}
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <div>
                <p className="font-semibold text-slate-700">Location</p>
                <p className="text-slate-600">{issue.address || 'Coordinates pinned on map'}</p>
                <p className="font-mono text-[11px] text-slate-400">
                  {issue.latitude?.toFixed(5)}, {issue.longitude?.toFixed(5)} · {issue.impact_radius_m}m radius
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <div>
                <p className="font-semibold text-slate-700">Reported By</p>
                <p className="text-slate-600">{issue.reporter_name || 'Citizen'}</p>
                <p className="text-[11px] text-slate-400">{formatDateTime(issue.created_at)}</p>
              </div>
            </div>

            {issue.assigned_worker_name && (
              <div className="flex items-start gap-2">
                <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <div>
                  <p className="font-semibold text-slate-700">Assigned Crew</p>
                  <p className="text-slate-600">
                    {issue.assigned_worker_name}
                    {issue.assigned_worker_department ? ` (${issue.assigned_worker_department})` : ''}
                  </p>
                </div>
              </div>
            )}

            {breakdown && (
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <div>
                  <p className="font-semibold text-slate-700">Priority Breakdown</p>
                  <p className="text-slate-600">
                    Cat {breakdown.categoryWeight} + Sev {breakdown.severityPoints} + Conf{' '}
                    {breakdown.confirmationBonus} + Age {breakdown.ageEscalation} ={' '}
                    <span className="font-bold text-slate-900">{breakdown.total}</span>
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Confirm ("Still Here") action */}
          {isActive && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-900">
                  {issue.confirmations_count || 1}
                </span>{' '}
                {(issue.confirmations_count || 1) === 1 ? 'person has' : 'people have'} confirmed this hazard.
              </div>

              {isAuthenticated ? (
                <button
                  type="button"
                  disabled={confirming}
                  onClick={handleConfirmClick}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    hasConfirmed
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {confirming
                    ? 'Updating...'
                    : hasConfirmed
                      ? 'Confirmed (Still Here)'
                      : 'Confirm: Still Here'}
                </button>
              ) : (
                <span className="text-xs text-slate-400">Sign in to confirm this issue</span>
              )}
            </div>
          )}

          {/* Resolution notes if resolved */}
          {issue.resolution_notes && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
              <p className="font-semibold">Resolution Notes</p>
              <p className="mt-1">{issue.resolution_notes}</p>
            </div>
          )}

          {/* Timeline */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Status Timeline
            </h3>

            {loading ? (
              <p className="text-xs text-slate-400">Loading timeline...</p>
            ) : updates.length === 0 ? (
              <p className="text-xs text-slate-500">
                Reported {formatRelativeTime(issue.created_at)}. No additional updates yet.
              </p>
            ) : (
              <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
                {updates.map((upd) => (
                  <li key={upd.id} className="relative">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-slate-900 ring-4 ring-white" />
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={upd.new_status} />
                      <span className="text-[11px] font-medium capitalize text-slate-500">
                        by {upd.actor_role}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(upd.created_at)}
                      </span>
                    </div>
                    {upd.comment && (
                      <p className="mt-1 text-xs text-slate-700">{upd.comment}</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

