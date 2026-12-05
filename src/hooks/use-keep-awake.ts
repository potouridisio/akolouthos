import { useEffect } from 'react';
import { isNative } from '../lib/native';

/**
 * Η οθόνη μένει αναμμένη όσο φαίνεται η σελίδα: στο αναλόγιο δεν πρέπει να σβήνει στη μέση ενός ύμνου.
 * (Στην εφαρμογή κινητού το κάνει η MainActivity: FLAG_KEEP_SCREEN_ON.) Ο browser αφήνει το κλείδωμα όταν η σελίδα
 * κρυφτεί, γι' αυτό ξαναζητείται όταν ξαναφανεί, και με το πρώτο άγγιγμα (όσοι browser το θέλουν μετά από ενέργεια).
 */
export function useKeepAwake(): void {
  useEffect(() => {
    if (isNative || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    let asking = false;
    const acquire = async () => {
      if (stopped || lock || asking || document.visibilityState !== 'visible') return;
      asking = true;
      try {
        const l = await navigator.wakeLock.request('screen');
        if (stopped) return void l.release();
        lock = l;
        l.addEventListener('release', () => {
          if (lock === l) lock = null;
        });
      } catch {
        /* χωρίς άδεια (π.χ. εξοικονόμηση ενέργειας): η οθόνη σβήνει όπως ορίζει η συσκευή */
      } finally {
        asking = false;
      }
    };
    void acquire();
    const again = () => void acquire();
    document.addEventListener('visibilitychange', again);
    document.addEventListener('pointerdown', again, { passive: true });
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', again);
      document.removeEventListener('pointerdown', again);
      void lock?.release();
    };
  }, []);
}
