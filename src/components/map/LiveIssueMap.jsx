import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  ISSUE_CATEGORIES,
} from '../../lib/constants';
import IssueMarkerPopup from './IssueMarkerPopup';
import RouteLayer from './RouteLayer';

const CATEGORY_GLYPHS = {
  pothole: 'P',
  fallen_tree: 'T',
  waterlogging: 'W',
  accident: '!',
  construction: 'C',
};

function createCategoryIcon(category, status) {
  const cfg = ISSUE_CATEGORIES[category] || { color: '#475569' };
  const isResolved = status === 'resolved';
  const bgColor = isResolved ? '#10b981' : cfg.color;
  const glyph = isResolved ? '✓' : CATEGORY_GLYPHS[category] || '•';

  return L.divIcon({
    className: 'roadwatch-marker',
    html: `<div style="
      width: 30px;
      height: 30px;
      border-radius: 9999px;
      background: ${bgColor};
      color: #ffffff;
      border: 2.5px solid #ffffff;
      box-shadow: 0 3px 8px rgba(15, 23, 42, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 13px;
      opacity: ${isResolved ? 0.78 : 1};
    ">${glyph}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });
}

function MapFlyTo({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && Array.isArray(center) && center.length === 2) {
      map.flyTo(center, 15, { duration: 0.9 });
    }
  }, [center, map]);
  return null;
}

function MapPickListener({ pickingMode, onMapPick }) {
  useMapEvents({
    click(e) {
      if (pickingMode && onMapPick) {
        onMapPick({ latitude: e.latlng.lat, longitude: e.latlng.lng });
      }
    },
  });
  return null;
}

export default function LiveIssueMap({
  issues = [],
  flyToCenter = null,
  onSelectIssue,
  heightClass = 'h-[560px]',
  showHazardZones = false,
  pickingMode = null,
  onMapPick,
  routeOrigin = null,
  routeDestination = null,
  routePlan = null,
}) {
  const iconsByKey = useMemo(() => {
    const cache = {};
    for (const cat of Object.keys(ISSUE_CATEGORIES)) {
      cache[`${cat}-active`] = createCategoryIcon(cat, 'reported');
      cache[`${cat}-resolved`] = createCategoryIcon(cat, 'resolved');
    }
    return cache;
  }, []);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm ${heightClass} ${
        pickingMode ? 'cursor-crosshair' : ''
      }`}
    >
      {pickingMode && (
        <div className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-amber-500 px-4 py-1.5 text-xs font-bold text-slate-950 shadow-md">
          Click anywhere on the map to set {pickingMode === 'origin' ? 'Origin (A)' : 'Destination (B)'}
        </div>
      )}

      <MapContainer
        center={DEFAULT_MAP_CENTER}
        zoom={DEFAULT_MAP_ZOOM}
        className="h-full w-full"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {flyToCenter && <MapFlyTo center={flyToCenter} />}
        <MapPickListener pickingMode={pickingMode} onMapPick={onMapPick} />

        {/* Optional hazard impact buffer circles */}
        {showHazardZones &&
          issues
            .filter((issue) => issue.status !== 'resolved' && issue.status !== 'rejected')
            .map((issue) => {
              const color = ISSUE_CATEGORIES[issue.category]?.color || '#f59e0b';
              return (
                <Circle
                  key={`zone-${issue.id}`}
                  center={[issue.latitude, issue.longitude]}
                  radius={issue.impact_radius_m || 50}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 0.16,
                    weight: 1.5,
                    dashArray: '4 4',
                  }}
                />
              );
            })}

        {/* Active / filtered issue markers */}
        {issues.map((issue) => {
          const iconKey = `${issue.category}-${issue.status === 'resolved' ? 'resolved' : 'active'}`;
          const icon = iconsByKey[iconKey] || iconsByKey['pothole-active'];
          return (
            <Marker
              key={issue.id}
              position={[issue.latitude, issue.longitude]}
              icon={icon}
            >
              <Popup>
                <IssueMarkerPopup issue={issue} onInspect={onSelectIssue} />
              </Popup>
            </Marker>
          );
        })}

        {/* ITS Route Polylines & Endpoints */}
        <RouteLayer
          origin={routeOrigin}
          destination={routeDestination}
          routePlan={routePlan}
        />
      </MapContainer>

      {/* Legend */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-10 hidden flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] shadow-sm backdrop-blur sm:flex">
        {Object.values(ISSUE_CATEGORIES).map((cat) => (
          <span key={cat.key} className="inline-flex items-center gap-1 font-medium text-slate-700">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: cat.color }}
            />
            {cat.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          Resolved
        </span>
      </div>
    </div>
  );
}
