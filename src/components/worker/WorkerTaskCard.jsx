import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  MapPin,
  Navigation,
  Play,
} from 'lucide-react';
import { formatRelativeTime } from '../../utils/formatters';
import {
  CategoryBadge,
  PriorityBadge,
  SeverityBadge,
  StatusBadge,
} from '../layout/StatusBadge';

export default function WorkerTaskCard({
  issue,
  onStartWork,
  onOpenResolve,
  onInspect,
}) {
  const [starting, setStarting] = useState(false);
  const [fieldNote, setFieldNote] = useState('');
  const [showStartPrompt, setShowStartPrompt] = useState(false);

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${issue.latitude},${issue.longitude}`;

  const handleConfirmStart = async () => {
    setStarting(true);
    try {
      await onStartWork(issue, fieldNote.trim());
      setShowStartPrompt(false);
      setFieldNote('');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <PriorityBadge score={issue.effective_priority_score ?? issue.base_priority_score} />
          <CategoryBadge category={issue.category} />
          <SeverityBadge severity={issue.severity} />
          <StatusBadge status={issue.status} />
        </div>
        <span className="text-xs text-slate-400">
          Reported {formatRelativeTime(issue.created_at)}
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        {issue.photo_url && (
          <img
            src={issue.photo_url}
            alt={issue.title}
            className="h-36 w-full shrink-0 rounded-xl border border-slate-200 object-cover sm:h-28 sm:w-36"
          />
        )}

        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="text-base font-bold text-slate-900">{issue.title}</h3>
          <p className="text-xs leading-relaxed text-slate-600">{issue.description}</p>

          <p className="flex items-center gap-1.5 pt-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              {issue.address || `${issue.latitude?.toFixed(5)}, ${issue.longitude?.toFixed(5)}`}
            </span>
          </p>
        </div>
      </div>

      {issue.status === 'resolved' && issue.resolution_photo_url && (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-900">
          <img
            src={issue.resolution_photo_url}
            alt="Resolution proof"
            className="h-12 w-16 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0">
            <p className="font-bold">Resolved</p>
            <p className="line-clamp-2">{issue.resolution_notes}</p>
          </div>
        </div>
      )}

      {showStartPrompt && (
        <div className="mt-3 space-y-2 rounded-xl border border-sky-200 bg-sky-50 p-3">
          <p className="text-xs font-semibold text-sky-900">
            Start work on this task? (Optional field note)
          </p>
          <input
            type="text"
            value={fieldNote}
            onChange={(e) => setFieldNote(e.target.value)}
            placeholder="e.g. Crew arrived on site with equipment..."
            className="w-full rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs focus:border-sky-600 focus:outline-none"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowStartPrompt(false)}
              className="rounded-lg px-3 py-1 text-xs font-medium text-slate-600 hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={starting}
              onClick={handleConfirmStart}
              className="rounded-lg bg-sky-600 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {starting ? 'Updating...' : 'Confirm In Progress'}
            </button>
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Navigation className="h-3.5 w-3.5 text-blue-600" />
            Navigate
          </a>

          <button
            type="button"
            onClick={() => onInspect?.(issue)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Timeline
          </button>
        </div>

        <div className="flex items-center gap-2">
          {issue.status === 'assigned' && !showStartPrompt && (
            <button
              type="button"
              onClick={() => setShowStartPrompt(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
            >
              <Play className="h-3.5 w-3.5" />
              Start Work
            </button>
          )}

          {issue.status === 'in_progress' && (
            <button
              type="button"
              onClick={() => onOpenResolve?.(issue)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark Resolved
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

