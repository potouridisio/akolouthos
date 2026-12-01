import { useCallback, useState } from 'react';

export interface Position {
  lat: number;
  lon: number;
}

export type GeoStatus = 'idle' | 'locating' | 'ok' | 'error';

function getPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));
}

function message(e: unknown): string {
  const err = e as GeolocationPositionError | undefined;
  if (err?.code === 1) return 'Δεν δόθηκε άδεια για τη θέση σας (ρυθμίσεις του browser → Τοποθεσία).';
  if (err?.code === 3) return 'Ο εντοπισμός της θέσης άργησε πολύ· δοκιμάστε ξανά.';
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
    if (!window.isSecureContext) {
      return fail('Ο εντοπισμός θέσης λειτουργεί μόνο μέσω HTTPS (π.χ. από τη διεύθυνση του GitHub Pages).');
    }
    if (!('geolocation' in navigator)) return fail('Η συσκευή δεν υποστηρίζει εντοπισμό θέσης.');
    setStatus('locating');
    setError(null);
    let p: GeolocationPosition;
    try {
      // Πρώτα γρήγορη θέση από δίκτυο/Wi-Fi (αρκεί για ναούς σε ακτίνα χιλιομέτρων)· το GPS μέσα σε κτίριο αργεί.
      p = await getPosition({ enableHighAccuracy: false, timeout: 8_000, maximumAge: 300_000 });
    } catch (e) {
      if ((e as GeolocationPositionError).code === 1) return fail(message(e));
      try {
        // Εφεδρικά: GPS.
        p = await getPosition({ enableHighAccuracy: true, timeout: 10_000, maximumAge: 600_000 });
      } catch (e2) {
        return fail(message(e2));
      }
    }
    const pos = { lat: p.coords.latitude, lon: p.coords.longitude };
    setPosition(pos);
    setStatus('ok');
    return pos;
  }, []);

  return { status, error, position, request };
}
