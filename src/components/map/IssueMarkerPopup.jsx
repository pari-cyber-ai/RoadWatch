import { ThumbsUp } from 'lucide-react';
import { formatRelativeTime } from '../../utils/formatters';
import { CategoryBadge, SeverityBadge, StatusBadge } from '../layout/StatusBadge';

export default function IssueMarkerPopup({ issue, onInspect }) {
  return (
    <div className="bg-white">
      {issue.photo_url && (
        <img
          src={issue.photo_url}
          alt={issue.title}
          className="h-28 w-full object-cover"
        />
      )}

      <div className="space-y-2 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <CategoryBadge category={issue.category} />
          <StatusBadge status={issue.status} />
        </div>

        <h3 className="line-clamp-2 text-sm font-bold text-slate-900">{issue.title}</h3>

        {issue.address && (
          <p className="line-clamp-1 text-xs text-slate-500">{issue.address}</p>
        )}

        <div className="flex items-center justify-between pt-1 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <SeverityBadge severity={issue.severity} />
            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
              <ThumbsUp className="h-3 w-3" />
              {issue.confirmations_count || 1}
            </span>
          </div>
          <span>{formatRelativeTime(issue.created_at)}</span>
        </div>

        <button
          type="button"
          onClick={() => onInspect?.(issue)}
          className="mt-1 w-full rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          View Details
        </button>
      </div>
    </div>
  );
}

