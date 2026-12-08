import { MapPin, ThumbsUp } from 'lucide-react';
import { formatRelativeTime } from '../../utils/formatters';
import {
  CategoryBadge,
  PriorityBadge,
  SeverityBadge,
  StatusBadge,
} from '../layout/StatusBadge';

export default function IssueCard({ issue, onSelect }) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300 hover:shadow-sm">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <CategoryBadge category={issue.category} />
            <StatusBadge status={issue.status} />
          </div>
          <PriorityBadge score={issue.effective_priority_score ?? issue.base_priority_score} />
        </div>

        <div className="flex gap-3">
          {issue.photo_url && (
            <img
              src={issue.photo_url}
              alt={issue.title}
              className="h-20 w-24 shrink-0 rounded-xl border border-slate-200 object-cover"
            />
          )}
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-sm font-bold text-slate-900">{issue.title}</h3>
            <p className="mt-1 line-clamp-2 text-xs text-slate-600">{issue.description}</p>
          </div>
        </div>

        {issue.address && (
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{issue.address}</span>
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <div className="flex items-center gap-2.5">
          <SeverityBadge severity={issue.severity} />
          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
            <ThumbsUp className="h-3.5 w-3.5" />
            {issue.confirmations_count || 1}
          </span>
          <span>{formatRelativeTime(issue.created_at)}</span>
        </div>

        <button
          type="button"
          onClick={() => onSelect?.(issue)}
          className="font-semibold text-slate-900 hover:underline"
        >
          View Timeline →
        </button>
      </div>
    </div>
  );
}

