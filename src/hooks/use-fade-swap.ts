import { useMemo, useRef } from 'react';
import { flushSync } from 'react-dom';

/** Όσοι έχουν ζητήσει λιγότερη κίνηση (και τα τεστ, όπου δεν υπάρχει matchMedia). */
export const lessMotion = () => typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Το σβήσιμο του παλιού περιεχομένου και η εμφάνιση του νέου: duration-200 (όπως το MOTION του kit) και duration-300 του Tailwind. */
const FADE_OUT_MS = 200;
export const FADE_IN_MS = 300;

/** Δείχνει ή κρύβει το περιεχόμενο που αλλάζει, σε τόσα ms. */
export type Show = (to: 'out' | 'in', ms: number) => void;

/** Το show για ένα στοιχείο ολόκληρο. */
export const showElement =
  (el: HTMLElement | null): Show =>
  (to, ms) => {
    if (!el) return;
    el.style.transition = `opacity ${ms}ms var(--ease-out)`;
    el.style.opacity = to === 'in' ? '1' : '0';
  };

/**
 * Κάθε αλλαγή με καρτέλα (ακολουθία, καρτέλες μέσα στο κείμενο, Ρυθμίσεις), ίδια παντού: το παλιό σβήνει, αλλάζει όσο δε
 * φαίνεται (change), και εμφανίζεται το νέο. Η καρτέλα επιλέγεται αμέσως (pick). Χωρίς κίνηση για όσους έχουν ζητήσει
 * λιγότερη.
 */
export function useFadeSwap() {
  const timer = useRef(0);
  return useMemo(() => {
    const cancel = () => window.clearTimeout(timer.current);
    const swap = ({ show, pick, change }: { show: Show; pick: () => void; change: () => void }) => {
      cancel();
      if (lessMotion()) return change();
      pick();
      show('out', FADE_OUT_MS);
      timer.current = window.setTimeout(() => {
        flushSync(change);
        // (Αφού φανεί στην οθόνη το πρώτο καρέ του νέου, που αργεί: αλλιώς η εμφάνιση τελείωνε πριν τη δει κανείς.)
        requestAnimationFrame(() => {
          timer.current = window.setTimeout(() => requestAnimationFrame(() => show('in', FADE_IN_MS)));
        });
      }, FADE_OUT_MS);
    };
    return { swap, cancel };
  }, []);
}
