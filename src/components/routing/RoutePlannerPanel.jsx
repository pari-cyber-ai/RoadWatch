import { useState } from 'react';
import {
  Crosshair,
  MapPin,
  Navigation,
  RotateCcw,
  Route,
  Search,
  Shield,
} from 'lucide-react';
import { useGeolocation } from '../../hooks/useGeolocation';
import { searchLocation } from '../../lib/geo/geocodingService';
import { formatDistance, formatDuration } from '../../utils/formatters';
import HazardAlertBanner from './HazardAlertBanner';

function EndpointInput({
  label,
  badge,
  badgeColor,
  value,
  onSelectPoint,
  pickingActive,
  onTogglePick,
  showGpsButton = false,
  onDetectGps,
  locating = false,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (query.trim().length < 3) return;
    setSearching(true);
    const items = await searchLocation(query);
    setResults(items);
    setSearching(false);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white"
            style={{ backgroundColor: badgeColor }}
          >
            {badge}
          </span>
          {label}
        </span>

        <div className="flex items-center gap-1.5">
          {showGpsButton && (
            <button
              type="button"
              onClick={onDetectGps}
              disabled={locating}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
            >
              <Crosshair className={`h-3 w-3 ${locating ? 'animate-spin' : ''}`} />
              GPS
            </button>
          )}
          <button
            type="button"
            onClick={onTogglePick}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
              pickingActive
                ? 'bg-amber-500 text-slate-950'
                : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <MapPin className="h-3 w-3" />
            {pickingActive ? 'Click Map...' : 'Pick Pin'}
          </button>
        </div>
      </div>

      <form onSubmit={handleSearch} className="relative flex items-center">
        <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!e.target.value.trim()) setResults([]);
          }}
          placeholder={value?.label || 'Search place or click Pick Pin'}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-12 pl-8 text-xs focus:border-slate-900 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={searching || query.trim().length < 3}
          className="absolute right-1 rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-white disabled:opacity-40"
        >
          {searching ? '...' : 'Find'}
        </button>
      </form>

      {value && (
        <p className="truncate font-mono text-[10px] text-slate-500">
          Selected: {value.label || `${value.latitude.toFixed(4)}, ${value.longitude.toFixed(4)}`}
        </p>
      )}

      {results.length > 0 && (
        <ul className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-md">
          {results.map((item, idx) => (
            <li key={`${item.latitude}-${item.longitude}-${idx}`}>
              <button
                type="button"
                onClick={() => {
                  setResults([]);
                  setQuery(item.displayName.split(',')[0]);
                  onSelectPoint({
                    latitude: item.latitude,
                    longitude: item.longitude,
                    label: item.displayName.split(',').slice(0, 2).join(','),
                  });
                }}
                className="w-full px-2.5 py-1.5 text-left text-[11px] text-slate-700 hover:bg-slate-100"
              >
                {item.displayName}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function RoutePlannerPanel({
  origin,
  destination,
  onOriginChange,
  onDestinationChange,
  pickingMode,
  onSetPickingMode,
  showHazardZones,
  onToggleHazardZones,
  routePlan,
  planning,
  planError,
  onPlanRoute,
  onClearRoute,
}) {
  const { locating, getCurrentPosition } = useGeolocation();

  const handleUseGpsOrigin = async () => {
    try {
      const coords = await getCurrentPosition();
      onOriginChange({
        ...coords,
        label: 'My Current Location',
      });
    } catch {
      // ignore; user can pick on map
    }
  };

  return (
    <aside className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
            <Route className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">ITS Safe Route Planner</h2>
            <p className="text-[11px] text-slate-500">Avoids active road hazard buffers</p>
          </div>
        </div>

        {(origin || destination || routePlan) && (
          <button
            type="button"
            onClick={onClearRoute}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      <EndpointInput
        label="Origin"
        badge="A"
        badgeColor="#0f172a"
        value={origin}
        onSelectPoint={onOriginChange}
        pickingActive={pickingMode === 'origin'}
        onTogglePick={() => onSetPickingMode(pickingMode === 'origin' ? null : 'origin')}
        showGpsButton
        onDetectGps={handleUseGpsOrigin}
        locating={locating}
      />

      <EndpointInput
        label="Destination"
        badge="B"
        badgeColor="#2563eb"
        value={destination}
        onSelectPoint={onDestinationChange}
        pickingActive={pickingMode === 'destination'}
        onTogglePick={() =>
          onSetPickingMode(pickingMode === 'destination' ? null : 'destination')
        }
      />

      {/* Toggle hazard buffer visibility */}
      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
          <Shield className="h-3.5 w-3.5 text-amber-600" />
          Show Hazard Buffer Zones
        </span>
        <input
          type="checkbox"
          checked={showHazardZones}
          onChange={(e) => onToggleHazardZones(e.target.checked)}
          className="h-4 w-4 accent-slate-900"
        />
      </label>

      <button
        type="button"
        disabled={!origin || !destination || planning}
        onClick={onPlanRoute}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
      >
        <Navigation className="h-4 w-4" />
        {planning ? 'Analyzing Hazards...' : 'Find Safe Route'}
      </button>

      {planError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {planError}
        </div>
      )}

      {routePlan && (
        <div className="space-y-3 border-t border-slate-100 pt-3">
          <HazardAlertBanner routePlan={routePlan} />

          {/* Route Comparison Cards */}
          <div className="space-y-2">
            {routePlan.safeRoute && (
              <div className="rounded-xl border-2 border-emerald-500 bg-emerald-50/50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-800">
                    {routePlan.status === 'clear' ? 'Direct Route (Safe)' : 'Recommended Safe Detour'}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                    {routePlan.safeRoute.hazardCount} hazards
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-3 text-sm font-bold text-slate-900">
                  <span>{formatDuration(routePlan.safeRoute.durationSeconds)}</span>
                  <span className="text-xs font-medium text-slate-600">
                    {formatDistance(routePlan.safeRoute.distanceMeters)}
                  </span>
                </div>
              </div>
            )}

            {routePlan.primaryRoute && routePlan.status !== 'clear' && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-800">Direct Route (Hazardous)</span>
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800">
                    {routePlan.primaryRoute.hazardCount} hazard
                    {routePlan.primaryRoute.hazardCount === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-3 text-sm font-semibold text-slate-800">
                  <span>{formatDuration(routePlan.primaryRoute.durationSeconds)}</span>
                  <span className="text-xs font-normal text-slate-600">
                    {formatDistance(routePlan.primaryRoute.distanceMeters)}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

