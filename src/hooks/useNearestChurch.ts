import { useEffect } from 'react';
import type { Church } from '../data/types';
import { fetchNearbyChurches } from '../lib/overpass';

/**
 * Κοντινότερος ναός από προεπιλογή: αν δεν έχει επιλεγεί ναός και η άδεια τοποθεσίας
 * έχει ήδη δοθεί, βρίσκει σιωπηλά τον πλησιέστερο. Δεν εμφανίζει αίτημα άδειας στο άνοιγμα.
 */
export function useNearestChurch(enabled: boolean, onFound: (c: Church) => void): void {
  useEffect(() => {
    if (!enabled || !window.isSecureContext || !navigator.permissions || !navigator.geolocation) return;
    let cancelled = false;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((perm) => {
        if (perm.state !== 'granted' || cancelled) return;
        navigator.geolocation.getCurrentPosition(
          async (p) => {
            try {
              const found = await fetchNearbyChurches(p.coords.latitude, p.coords.longitude);
              if (!cancelled && found[0]) onFound(found[0]);
            } catch {
              /* χωρίς δίκτυο: ο χρήστης επιλέγει από την τοπική λίστα */
            }
          },
          () => {},
          { enableHighAccuracy: false, timeout: 15_000, maximumAge: 600_000 },
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);
}
