import { useCallback, useState } from 'react';

export function useGeolocation() {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const getCurrentPosition = useCallback(() => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const msg = 'Geolocation is not supported by your browser.';
        setGeoError(msg);
        reject(new Error(msg));
        return;
      }

      setLocating(true);
      setGeoError('');

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocating(false);
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
        },
        (err) => {
          setLocating(false);
          const msg =
            err.code === 1
              ? 'Location permission denied. Please click on the map to set the pin.'
              : 'Unable to detect your GPS location. Please click on the map instead.';
          setGeoError(msg);
          reject(new Error(msg));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
      );
    });
  }, []);

  return { locating, geoError, getCurrentPosition };
}

