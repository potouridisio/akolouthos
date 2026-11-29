import type { Block, Ref, VariableBlock } from '../data/types';
import { t, v } from '../data/build';
import { greekNumeral } from '../calendar';

export interface StichiraGroup {
  /** π.χ. «Αναστάσιμα» ή «του Αγίου» */
  label: string;
  count: number;
  ref: Ref;
  /** Γνωστά κείμενα κατά σειρά (τα υπόλοιπα μόνο παραπομπή). */
  texts?: string[];
}

/** Ανάπτυξη ομάδων στιχηρών σε μεμονωμένα μεταβλητά. */
export function expandStichera(groups: StichiraGroup[]): VariableBlock[] {
  const out: VariableBlock[] = [];
  for (const g of groups) {
    for (let i = 0; i < g.count; i++) {
      const n = i + 1;
      out.push(
        v(`Στιχηρό ${n}/${g.count} · ${g.label}`, { book: g.ref.book, path: [...g.ref.path, `${n}ο`] }, g.texts?.[i]),
      );
    }
  }
  return out;
}

/**
 * Εναλλαγή στίχων και στιχηρών.
 * Οι στίχοι δίνονται από τον πρώτο προς τον τελευταίο. Με k στιχηρά, οι πρώτοι
 * (στίχοι − k) διαβάζονται χωρίς στιχηρό· από εκεί και πέρα κάθε στίχος ακολουθείται από ένα στιχηρό.
 * Αν τα στιχηρά είναι περισσότερα από τους στίχους, τα επιπλέον μπαίνουν χωρίς στίχο στην αρχή.
 */
export function interleave(verses: string[], stichera: VariableBlock[], numbered = true): Block[] {
  const n = verses.length;
  const k = stichera.length;
  const out: Block[] = [];
  const extra = Math.max(0, k - n);
  for (let i = 0; i < extra; i++) out.push(stichera[i]!);
  verses.forEach((verse, i) => {
    const remaining = n - i; // αρίθμηση στίχων από το τέλος: ι΄, θ΄, … α΄
    const label = numbered ? `${greekNumeral(remaining)} ` : '';
    out.push(t(`${label}${verse}`, 'St'));
    const sIdx = i - (n - (k - extra)) + extra;
    if (i >= n - (k - extra) && stichera[sIdx]) out.push(stichera[sIdx]!);
  });
  return out;
}

/** «Εις στίχους ι΄» κ.λπ. */
export function versesRubric(k: number): string {
  return `Ιστώμεν στίχους ${greekNumeral(k)} και ψάλλομεν τα στιχηρά.`;
}
