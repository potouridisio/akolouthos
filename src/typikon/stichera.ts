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

const VERSE_COUNTS: Record<string, number> = { δ: 4, ς: 6, ϛ: 6, Ϛ: 6, στ: 6, η: 8, ι: 10 };

/** Πόσους στίχους ορίζει το βιβλίο («ιστώμεν Στίχους ς΄…»), από την επικεφαλίδα του πρώτου στιχηρού. */
export function rubricVerses(label: string | undefined): number | undefined {
  // «Στίχους ς΄», «στίχους Ϛ΄», «Στίχ. ι΄».
  const m = /[Σσ]τίχ(?:ους|\.)\s*(στ|[δςϛϚηι])΄/.exec(label ?? '');
  return m ? VERSE_COUNTS[m[1]!] : undefined;
}

/**
 * Γεμίζει τις θέσεις επαναλαμβάνοντας κάθε στιχηρό («δευτερούντες αυτά»), όταν τα κείμενα
 * είναι λιγότερα και χωρούν ακριβώς (π.χ. 3 στιχηρά σε 6 στίχους).
 */
export function repeatToFill(texts: string[] | undefined, count: number): string[] | undefined {
  if (!texts || texts.length === 0 || texts.length >= count || count % texts.length !== 0) return texts;
  const k = count / texts.length;
  return texts.flatMap((s) => Array.from({ length: k }, () => s));
}

/** Ανάπτυξη ομάδων στιχηρών σε μεμονωμένα μεταβλητά. */
export function expandStichera(groups: StichiraGroup[]): VariableBlock[] {
  const out: VariableBlock[] = [];
  for (const g of groups) {
    for (let i = 0; i < g.count; i++) {
      const n = i + 1;
      out.push(
        v(`Στιχηρόν ${n}/${g.count} · ${g.label}`, { book: g.ref.book, path: [...g.ref.path, `${n}ο`] }, g.texts?.[i]),
      );
    }
  }
  return out;
}

/**
 * Εναλλαγή στίχων και στιχηρών.
 * Οι στίχοι δίνονται από τον πρώτο προς τον τελευταίο. Με k στιχηρά, οι πρώτοι
 * (στίχοι − k) διαβάζονται χωρίς στιχηρό. Από εκεί και πέρα κάθε στίχος ακολουθείται από ένα στιχηρό.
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
