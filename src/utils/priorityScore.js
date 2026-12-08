import { ISSUE_CATEGORIES, ISSUE_SEVERITIES } from '../lib/constants';

export function getPriorityTier(score = 0) {
  if (score >= 70) {
    return { label: 'Critical', badgeClass: 'bg-red-100 text-red-800 border-red-200' };
  }
  if (score >= 50) {
    return { label: 'High', badgeClass: 'bg-orange-100 text-orange-800 border-orange-200' };
  }
  if (score >= 30) {
    return { label: 'Medium', badgeClass: 'bg-amber-100 text-amber-800 border-amber-200' };
  }
  return { label: 'Low', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' };
}

export function getPriorityBreakdown(issue) {
  if (!issue) return null;
  const catWeight = ISSUE_CATEGORIES[issue.category]?.baseWeight ?? 0;
  const sevPoints = ISSUE_SEVERITIES[issue.severity]?.points ?? 0;
  const confBonus = Math.min(Math.max((issue.confirmations_count || 1) - 1, 0) * 3, 25);
  const hoursOpen = issue.created_at
    ? Math.max(0, (Date.now() - new Date(issue.created_at).getTime()) / 3600000)
    : 0;
  const ageBonus =
    issue.status === 'resolved' || issue.status === 'rejected'
      ? 0
      : Math.min(Math.floor(hoursOpen / 12), 15);

  return {
    categoryWeight: catWeight,
    severityPoints: sevPoints,
    confirmationBonus: confBonus,
    ageEscalation: ageBonus,
    total: issue.effective_priority_score ?? catWeight + sevPoints + confBonus + ageBonus,
  };
}

