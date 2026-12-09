import {
  Activity,
  CheckCircle2,
  Clock,
  FileWarning,
  Percent,
} from 'lucide-react';

function formatAvgTime(hours) {
  if (hours === null || hours === undefined) return '—';
  if (hours < 24) return `${hours} hrs`;
  return `${(hours / 24).toFixed(1)} days`;
}

export default function KpiCards({ kpis, loading }) {
  const cards = [
    {
      label: 'Total Reports',
      value: kpis?.totalReports ?? 0,
      icon: FileWarning,
      tone: 'bg-slate-50 text-slate-700 border-slate-200',
      iconTone: 'bg-slate-900 text-white',
    },
    {
      label: 'Active Hazards',
      value: kpis?.activeCount ?? 0,
      icon: Activity,
      tone: 'bg-amber-50/60 text-amber-900 border-amber-200',
      iconTone: 'bg-amber-500 text-slate-950',
    },
    {
      label: 'Resolved Issues',
      value: kpis?.resolvedCount ?? 0,
      icon: CheckCircle2,
      tone: 'bg-emerald-50/60 text-emerald-900 border-emerald-200',
      iconTone: 'bg-emerald-600 text-white',
    },
    {
      label: 'Resolution Rate',
      value: `${kpis?.resolutionRate ?? 0}%`,
      icon: Percent,
      tone: 'bg-sky-50/60 text-sky-900 border-sky-200',
      iconTone: 'bg-sky-600 text-white',
    },
    {
      label: 'Avg Resolution Time',
      value: formatAvgTime(kpis?.avgResolutionHours),
      icon: Clock,
      tone: 'bg-purple-50/60 text-purple-900 border-purple-200',
      iconTone: 'bg-purple-600 text-white',
    },
  ];

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`rounded-2xl border p-4 shadow-xs ${card.tone}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold opacity-80">{card.label}</span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${card.iconTone}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight">{card.value}</p>
          </div>
        );
      })}
    </div>
  );
}

