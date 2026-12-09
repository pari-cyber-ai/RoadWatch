import { Eye, MapPin, SlidersHorizontal, ThumbsUp, UserCheck } from 'lucide-react';
import { formatDateTime, formatRelativeTime } from '../../utils/formatters';
import { getPriorityBreakdown } from '../../utils/priorityScore';
import {
  CategoryBadge,
  PriorityBadge,
  SeverityBadge,
  StatusBadge,
} from '../layout/StatusBadge';

export default function PriorityQueueTable({
  issues = [],
  loading,
  selectedIssueId,
  onFocusIssue,
  onInspectIssue,
  onManageIssue,
}) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
          />
        ))}
      </div>
    );
  }

  if (issues.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <SlidersHorizontal className="mx-auto h-9 w-9 text-slate-300" />
        <h3 className="mt-3 text-sm font-bold text-slate-900">No issues match your filters</h3>
        <p className="mt-1 text-xs text-slate-500">
          Try clearing category, severity, status, or area filters.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {issues.map((issue) => {
        const score = issue.effective_priority_score ?? issue.base_priority_score ?? 0;
        const breakdown = getPriorityBreakdown(issue);
        const isSelected = selectedIssueId === issue.id;

        return (
          <div
            key={issue.id}
            className={`rounded-2xl border bg-white p-4 shadow-xs transition ${
              isSelected
                ? 'border-slate-900 ring-2 ring-slate-900/10'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            {/* Top row: Priority + Badges + Actions */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  title={
                    breakdown
                      ? `Cat ${breakdown.categoryWeight} + Sev ${breakdown.severityPoints} + Conf ${breakdown.confirmationBonus} + Age ${breakdown.ageEscalation}`
                      : undefined
                  }
                >
                  <PriorityBadge score={score} />
                </span>
                <CategoryBadge category={issue.category} />
                <SeverityBadge severity={issue.severity} />
                <StatusBadge status={issue.status} />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onFocusIssue?.(issue)}
                  title="Locate on map"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Map
                </button>
                <button
                  type="button"
                  onClick={() => onInspectIssue?.(issue)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Details
                </button>
                <button
                  type="button"
                  onClick={() => onManageIssue?.(issue)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Manage
                </button>
              </div>
            </div>

            {/* Middle: Title + description + photo thumbnail */}
            <div className="mt-3 flex gap-3">
              {issue.photo_url && (
                <img
                  src={issue.photo_url}
                  alt={issue.title}
                  className="h-16 w-20 shrink-0 rounded-xl border border-slate-200 object-cover"
                />
              )}
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold text-slate-900">{issue.title}</h3>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                  {issue.description}
                </p>
                {issue.rejection_reason && issue.status === 'rejected' && (
                  <p className="mt-1 text-xs font-medium text-rose-700">
                    Rejection reason: {issue.rejection_reason}
                  </p>
                )}
              </div>
            </div>

            {/* Bottom metadata */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  <span className="max-w-[230px] truncate">
                    {issue.address || `${issue.latitude?.toFixed(4)}, ${issue.longitude?.toFixed(4)}`}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                  <ThumbsUp className="h-3.5 w-3.5 text-slate-400" />
                  {issue.confirmations_count || 1}
                </span>

                <span title={formatDateTime(issue.created_at)}>
                  Reported {formatRelativeTime(issue.created_at)}
                </span>
              </div>

              <div className="text-xs">
                {issue.assigned_worker_name ? (
                  <span className="font-medium text-slate-800">
                    Crew: {issue.assigned_worker_name}
                  </span>
                ) : (
                  <span className="font-semibold text-amber-700">Unassigned</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

