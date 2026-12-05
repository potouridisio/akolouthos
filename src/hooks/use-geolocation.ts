import { useCallback, useState } from 'react';
import { canLocate, freshPosition, isNative } from '../lib/native';

interface Position {
  lat: number;
  lon: number;
}

type GeoStatus = 'idle' | 'locating' | 'ok' | 'error';


function message(e: unknown): string {
  const err = e as GeolocationPositionError | undefined;
  if (err?.code === 1) return 'Δε δόθηκε άδεια για τη θέση σας (ρυθμίσεις του browser → Τοποθεσία).';
  if (err?.code === 3) return 'Ο εντοπισμός της θέσης άργησε πολύ. Δοκιμάστε ξανά.';
  return 'Δεν ήταν δυνατός ο εντοπισμός της θέσης.';
}

export function useGeolocation(): {
  status: GeoStatus;
  error: string | null;
  position: Position | null;
  request: () => Promise<Position>;
} {
  const [status, setStatus] = useState<GeoStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [position, setPosition] = useState<Position | null>(null);

  const request = useCallback(async () => {
    const fail = (msg: string): never => {
      setStatus('error');
      setError(msg);
      throw new Error(msg);
    };
    // (Στην εφαρμογή κινητού η θέση έρχεται από το plugin του Capacitor, με άδεια της εφαρμογής.)
    if (!isNative && !window.isSecureContext) {
      return fail('Ο εντοπισμός θέσης λειτουργεί μόνο μέσω HTTPS (π.χ. από τη διεύθυνση του GitHub Pages).');
    }
    if (!canLocate()) return fail('Η συσκευή δεν υποστηρίζει εντοπισμό θέσης.');
    setStatus('locating');
    setError(null);
    let p: Pick<GeolocationPosition, 'coords'>;
    try {
      p = await freshPosition();
    } catch (e) {
      return fail(message(e));
    }
    const pos = { lat: p.coords.latitude, lon: p.coords.longitude };
    setPosition(pos);
    setStatus('ok');
    return pos;
  }, []);

  return { status, error, position, request };
}
