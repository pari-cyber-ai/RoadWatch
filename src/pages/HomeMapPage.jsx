import { MapPin, Navigation } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function HomeMapPage() {
  const { isAuthenticated, profile, role } = useAuth();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <MapPin className="h-3.5 w-3.5" />
              Public Route
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">
              RoadWatch Live Issue Map &amp; ITS Route Planner
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Phase 1 setup complete. Live OpenStreetMap markers (Phase 2) and turf.js hazard-avoiding route suggestions (Phase 3) will be mounted here.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Session Status</p>
            {isAuthenticated ? (
              <p className="mt-1 font-semibold text-slate-900">
                {profile?.full_name} (<span className="capitalize">{role}</span>)
              </p>
            ) : (
              <p className="mt-1 font-medium text-slate-700">Browsing as Public Guest</p>
            )}
          </div>
        </div>

        <div className="mt-8 flex min-h-[300px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center">
          <Navigation className="h-10 w-10 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            Interactive Leaflet Map &amp; Route Planner Shell
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Ready for Phase 2 (`LiveIssueMap`) and Phase 3 (`RoutePlannerPanel`).
          </p>
        </div>
      </div>
    </div>
  );
}

