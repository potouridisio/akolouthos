import { useEffect, useState } from 'react';
import type { Church } from '../data/types';
import { fetchNearestChurches } from '../lib/overpass';
import { canLocate, currentPosition, locationPermission } from '../lib/native';

/**
 * Αυτόματος ναός: όσο είναι ενεργό, σε κάθε άνοιγμα βρίσκει τη θέση και διαλέγει τον κοντινότερο ναό.
 * Την πρώτη φορά ο browser ζητά άδεια τοποθεσίας. Αν αρνηθεί κανείς, δεν ξαναρωτά (ο ναός διαλέγεται με το χέρι).
 * Επιστρέφει αν ψάχνει ακόμα (για την ένδειξη «Αναζήτηση ναού…»).
 */
export function useNearestChurch(enabled: boolean, current: Church | null, onFound: (c: Church) => void): boolean {
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    if (!enabled || !canLocate()) return;
    let cancelled = false;
    const locate = async () => {
      setSearching(true);
      try {
        const p = await currentPosition({ enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 });
        const found = await fetchNearestChurches(p.coords.latitude, p.coords.longitude);
        if (!cancelled && found[0] && found[0].id !== current?.id) onFound(found[0]);
      } catch {
        /* χωρίς άδεια ή δίκτυο: μένει ο τελευταίος ναός */
      } finally {
        if (!cancelled) setSearching(false);
      }
    };
    // (Αν έχει αρνηθεί κανείς, δεν ξαναρωτά. Στην εφαρμογή κινητού μέσω του plugin του Capacitor.)
    void locationPermission().then((st) => {
      if (!cancelled && st !== 'denied') void locate();
    });
    return () => {
      cancelled = true;
      setSearching(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);
  return searching;
}
