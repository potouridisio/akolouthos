import { useEffect } from 'react';
import type { Church } from '../data/types';
import { fetchNearestChurches } from '../lib/overpass';

/**
 * Αυτόματος ναός: όσο είναι ενεργό, σε κάθε άνοιγμα βρίσκει τη θέση και διαλέγει τον κοντινότερο ναό.
 * Την πρώτη φορά ο browser ζητά άδεια τοποθεσίας· αν αρνηθεί κανείς, δεν ξαναρωτά (ο ναός διαλέγεται με το χέρι).
 */
export function useNearestChurch(enabled: boolean, current: Church | null, onFound: (c: Church) => void): void {
  useEffect(() => {
    if (!enabled || !window.isSecureContext || !navigator.geolocation) return;
    let cancelled = false;
    const locate = () =>
      navigator.geolocation.getCurrentPosition(
        async (p) => {
          try {
            const found = await fetchNearestChurches(p.coords.latitude, p.coords.longitude);
            if (!cancelled && found[0] && found[0].id !== current?.id) onFound(found[0]);
          } catch {
            /* χωρίς δίκτυο: μένει ο τελευταίος ναός */
          }
        },
        () => {},
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
      );
    // Χωρίς Permissions API (π.χ. παλιό Safari): ρωτάμε απευθείας.
    if (!navigator.permissions) locate();
    else
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((perm) => {
          if (!cancelled && perm.state !== 'denied') locate();
        })
        .catch(locate);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);
}
