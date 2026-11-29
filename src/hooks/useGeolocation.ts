import { useCallback, useState } from 'react';

export interface Position {
  lat: number;
  lon: number;
}

export type GeoStatus = 'idle' | 'locating' | 'ok' | 'error';

export function useGeolocation(): {
  status: GeoStatus;
  error: string | null;
  position: Position | null;
  request: () => Promise<Position>;
} {
  const [status, setStatus] = useState<GeoStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [position, setPosition] = useState<Position | null>(null);

  const request = useCallback(
    () =>
      new Promise<Position>((resolve, reject) => {
        if (!('geolocation' in navigator)) {
          const msg = 'Η συσκευή δεν υποστηρίζει εντοπισμό θέσης.';
          setStatus('error');
          setError(msg);
          reject(new Error(msg));
          return;
        }
        setStatus('locating');
        setError(null);
        navigator.geolocation.getCurrentPosition(
          (p) => {
            const pos = { lat: p.coords.latitude, lon: p.coords.longitude };
            setPosition(pos);
            setStatus('ok');
            resolve(pos);
          },
          (e) => {
            const msg =
              e.code === e.PERMISSION_DENIED
                ? 'Δεν δόθηκε άδεια για τη θέση σας.'
                : 'Δεν ήταν δυνατός ο εντοπισμός της θέσης.';
            setStatus('error');
            setError(msg);
            reject(new Error(msg));
          },
          { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
        );
      }),
    [],
  );

  return { status, error, position, request };
}
