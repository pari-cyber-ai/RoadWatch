import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '../../lib/constants';

const PIN_ICON = L.divIcon({
  className: 'roadwatch-picker-pin',
  html: `<div style="
    width: 28px;
    height: 28px;
    border-radius: 9999px 9999px 9999px 0;
    transform: rotate(-45deg);
    background: #0f172a;
    border: 3px solid #f59e0b;
    box-shadow: 0 4px 10px rgba(15, 23, 42, 0.4);
  "></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
});

function ClickAndRecenter({ position, onSelect }) {
  const map = useMap();

  useMapEvents({
    click(e) {
      onSelect({ latitude: e.latlng.lat, longitude: e.latlng.lng });
    },
  });

  useEffect(() => {
    if (position) {
      map.flyTo([position.latitude, position.longitude], Math.max(map.getZoom(), 15), {
        duration: 0.6,
      });
    }
  }, [position, map]);

  return null;
}

export default function LocationPickerMap({ position, onChange }) {
  const markerPos = useMemo(
    () => (position ? [position.latitude, position.longitude] : DEFAULT_MAP_CENTER),
    [position]
  );

  return (
    <div className="h-64 w-full overflow-hidden rounded-xl border border-slate-300 bg-slate-100">
      <MapContainer
        center={markerPos}
        zoom={DEFAULT_MAP_ZOOM}
        className="h-full w-full"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ClickAndRecenter position={position} onSelect={onChange} />

        {position && (
          <Marker
            position={[position.latitude, position.longitude]}
            icon={PIN_ICON}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const { lat, lng } = e.target.getLatLng();
                onChange({ latitude: lat, longitude: lng });
              },
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}

