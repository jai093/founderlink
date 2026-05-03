/**
 * Haversine formula — calculates the straight-line distance (in metres)
 * between two GPS coordinates on the Earth's surface.
 */
export function getDistanceMeters(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6_371_000; // Earth radius in metres
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Returns a promise that resolves to the device's current GPS position.
 * Rejects with a human-readable message if permission is denied.
 */
export function getCurrentPosition(): Promise<GeolocationCoordinates> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported on this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(pos.coords),
      (err) => {
        const messages: Record<number, string> = {
          1: 'Location permission denied. Please allow location access to use Nearby Mode.',
          2: 'Could not determine your location. Try moving to an open area.',
          3: 'Location request timed out. Please try again.',
        };
        reject(new Error(messages[err.code] ?? 'Unknown location error.'));
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 }
    );
  });
}

/** Proximity radius in metres — users beyond this are ignored */
export const NEARBY_RADIUS_METERS = 30;
