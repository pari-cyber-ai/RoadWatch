import { ISSUE_CATEGORIES, ISSUE_SEVERITIES, ISSUE_STATUSES } from '../../lib/constants';
import { getPriorityTier } from '../../utils/priorityScore';

export function CategoryBadge({ category }) {
  const cfg = ISSUE_CATEGORIES[category] || { label: category, color: '#475569' };
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
      <span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: cfg.color }}
      />
      {cfg.label}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const cfg = ISSUE_SEVERITIES[severity] || {
    label: severity,
    badgeClass: 'bg-slate-100 text-slate-700',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.badgeClass}`}>
      {cfg.label}
    </span>
  );
}

export function StatusBadge({ status }) {
  const cfg = ISSUE_STATUSES[status] || {
    label: status,
    badgeClass: 'bg-slate-100 text-slate-700',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.badgeClass}`}>
      {cfg.label}
    </span>
  );
}

export function PriorityBadge({ score }) {
  const tier = getPriorityTier(score);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tier.badgeClass}`}
    >
      P{score} · {tier.label}
    </span>
  );
}

