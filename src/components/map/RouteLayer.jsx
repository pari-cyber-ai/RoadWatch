import { useEffect } from 'react';
import L from 'leaflet';
import { Marker, Polyline, Tooltip, useMap } from 'react-leaflet';
import { geoJsonCoordsToLatLngs } from '../../lib/geo/turfHelpers';

function createEndpointIcon(label, bgColor) {
  return L.divIcon({
    className: 'roadwatch-route-pin',
    html: `<div style="
      width: 26px;
      height: 26px;
      border-radius: 9999px;
      background: ${bgColor};
      color: #ffffff;
      border: 2.5px solid #ffffff;
      box-shadow: 0 3px 8px rgba(15, 23, 42, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 12px;
    ">${label}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

const ORIGIN_ICON = createEndpointIcon('A', '#0f172a');
const DEST_ICON = createEndpointIcon('B', '#2563eb');

export default function RouteLayer({ origin, destination, routePlan }) {
  const map = useMap();

  const primaryCoords = routePlan?.primaryRoute?.geometry?.coordinates
    ? geoJsonCoordsToLatLngs(routePlan.primaryRoute.geometry.coordinates)
    : null;

  const safeCoords =
    routePlan?.safeRoute &&
    routePlan.safeRoute.id !== routePlan.primaryRoute?.id &&
    routePlan.safeRoute.geometry?.coordinates
      ? geoJsonCoordsToLatLngs(routePlan.safeRoute.geometry.coordinates)
      : null;

  useEffect(() => {
    const points = [];
    if (origin) points.push([origin.latitude, origin.longitude]);
    if (destination) points.push([destination.latitude, destination.longitude]);
    if (primaryCoords?.length) points.push(...primaryCoords);
    if (safeCoords?.length) points.push(...safeCoords);

    if (points.length >= 2) {
      map.fitBounds(L.latLngBounds(points), { padding: [45, 45], maxZoom: 15 });
    }
  }, [origin, destination, primaryCoords, safeCoords, map]);

  const isPrimaryClear = routePlan?.status === 'clear';

  return (
    <>
      {origin && (
        <Marker position={[origin.latitude, origin.longitude]} icon={ORIGIN_ICON}>
          <Tooltip direction="top" offset={[0, -10]}>
            Origin: {origin.label || 'Start'}
          </Tooltip>
        </Marker>
      )}

      {destination && (
        <Marker position={[destination.latitude, destination.longitude]} icon={DEST_ICON}>
          <Tooltip direction="top" offset={[0, -10]}>
            Destination: {destination.label || 'End'}
          </Tooltip>
        </Marker>
      )}

      {primaryCoords && (
        <Polyline
          positions={primaryCoords}
          pathOptions={{
            color: isPrimaryClear ? '#059669' : '#dc2626',
            weight: isPrimaryClear ? 5 : 4,
            opacity: isPrimaryClear ? 0.92 : 0.78,
            dashArray: isPrimaryClear ? undefined : '8 8',
          }}
        />
      )}

      {safeCoords && (
        <Polyline
          positions={safeCoords}
          pathOptions={{
            color: '#059669',
            weight: 5,
            opacity: 0.95,
          }}
        />
      )}
    </>
  );
}

