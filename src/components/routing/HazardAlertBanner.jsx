import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { ISSUE_CATEGORIES } from '../../lib/constants';
import { formatDistance, formatDuration } from '../../utils/formatters';

export default function HazardAlertBanner({ routePlan }) {
  if (!routePlan) return null;

  const { status, primaryRoute, safeRoute, avoidedHazards = [] } = routePlan;

  if (status === 'clear') {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
        <div className="flex items-start gap-2">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <p className="font-bold">Route Clear of Active Hazards</p>
            <p className="mt-0.5 text-emerald-800">
              No unresolved road issues intersect your direct path.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'rerouted' || status === 'partial_avoidance') {
    const distDelta = (safeRoute?.distanceMeters || 0) - (primaryRoute?.distanceMeters || 0);
    const timeDelta = (safeRoute?.durationSeconds || 0) - (primaryRoute?.durationSeconds || 0);

    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
        <div className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="space-y-1.5">
            <p className="font-bold">
              {status === 'rerouted'
                ? `Safe Detour Found · Avoided ${avoidedHazards.length} Hazard${avoidedHazards.length === 1 ? '' : 's'}`
                : `Partial Detour · Reduced Hazards to ${safeRoute?.hazardCount ?? 0}`}
            </p>
            <p className="text-amber-900">
              Direct route crosses active road hazard(s). Recommended bypass adds{' '}
              <span className="font-semibold">
                {distDelta >= 0 ? `+${formatDistance(distDelta)}` : formatDistance(distDelta)}
              </span>{' '}
              ({timeDelta >= 0 ? `+${formatDuration(timeDelta)}` : formatDuration(timeDelta)}).
            </p>

            {avoidedHazards.length > 0 && (
              <ul className="space-y-1 pt-1">
                {avoidedHazards.map((hazard) => (
                  <li
                    key={hazard.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-1 text-[11px]"
                  >
                    <span className="truncate font-medium text-slate-800">{hazard.title}</span>
                    <span className="shrink-0 text-slate-500">
                      {ISSUE_CATEGORIES[hazard.category]?.label || hazard.category} ({hazard.impact_radius_m}m)
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
        <div>
          <p className="font-bold">
            Hazard Warning ({primaryRoute?.hazardCount || 0} active issue
            {primaryRoute?.hazardCount === 1 ? '' : 's'} on route)
          </p>
          <p className="mt-0.5 text-red-800">
            No clean bypass road was found around this hazard cluster. Drive with caution.
          </p>
        </div>
      </div>
    </div>
  );
}

