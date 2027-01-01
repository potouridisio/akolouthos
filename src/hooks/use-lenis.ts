import Lenis, { type LenisOptions } from 'lenis';
import { type RefObject, useEffect, useRef } from 'react';

/** Ξεκινά και σταματά αργά (η προεπιλογή του Lenis ξεκινά με όλη την ταχύτητα). */
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Ομαλή κύλιση (Lenis) σε μια περιοχή. Στην αφή μένει η φυσική κύλιση της συσκευής. Null για όσους έχουν ζητήσει λιγότερη κίνηση
 * (και στα τεστ, όπου δεν υπάρχει matchMedia): τότε κυλά ο browser.
 */
export function useLenis(area: RefObject<HTMLElement | null>, options?: LenisOptions): RefObject<Lenis | null> {
  const lenis = useRef<Lenis | null>(null);
  useEffect(() => {
    const el = area.current;
    if (!el || typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const l = new Lenis({ wrapper: el, content: (el.firstElementChild as HTMLElement | null) ?? el, autoRaf: true, lerp: 0.12, ...options });
    lenis.current = l;
    return () => {
      l.destroy();
      lenis.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area]);
  return lenis;
}
