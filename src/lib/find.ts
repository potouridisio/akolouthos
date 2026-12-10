// Εύρεση μέσα στην ακολουθία που φαίνεται (όπως η «εύρεση» του browser): χωρίς τόνους, πνεύματα, κεφαλαία και σημεία
// στίξης («δι εγκρατειας» βρίσκει «Δι᾽ εγκρατείας»). Ψάχνει στο κείμενο της ακολουθίας, όχι στη σελίδα, ώστε να βρίσκει
// και ό,τι είναι σε κλειστό κομμάτι (π.χ. οι στίχοι πριν από τα στιχηρά): εκείνο ανοίγει.
import type { Block } from '../data/types';
import { substitute } from './format';

/** Μόνο γράμματα, πεζά, χωρίς σημάδια, με ένα κενό ανάμεσα στις λέξεις. */
export function findKey(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export interface FindMatch {
  /** Ενότητα και κείμενο (θέσεις στην ακολουθία). */
  si: number;
  bi: number;
  /** Η στροφή, στα μεταβλητά (μία ανά γραμμή του κειμένου). */
  line?: number;
  /** Το πρώτο κείμενο του κλειστού κομματιού όπου βρίσκεται (ανοίγει για να φανεί). */
  fold?: number;
}

/** Από πόσα γράμματα ξεκινά η εύρεση. */
export const FIND_MIN = 2;

/** Τα σημεία της ακολουθίας με τη φράση, με τη σειρά. */
export function findMatches(sections: { blocks: readonly Block[] }[], query: string): FindMatch[] {
  const q = findKey(query);
  if (q.length < FIND_MIN) return [];
  const out: FindMatch[] = [];
  sections.forEach((s, si) => {
    let foldStart = -1;
    s.blocks.forEach((b, bi) => {
      // (Όπως στη σελίδα: τα διαδοχικά κείμενα με το ίδιο «fold» είναι ένα κλειστό κομμάτι.)
      const fold = b.kind === 'var' || b.kind === 'choice' ? undefined : b.fold;
      const prev = s.blocks[bi - 1];
      const prevFold = !prev || prev.kind === 'var' || prev.kind === 'choice' ? undefined : prev.fold;
      if (fold && fold !== prevFold) foldStart = bi;
      const inFold = fold ? { fold: foldStart } : {};
      if (b.kind === 'var') {
        (b.text ? substitute(b.text).split('\n') : []).forEach((l, line) => {
          if (findKey(l).includes(q)) out.push({ si, bi, line });
        });
      } else if (b.kind !== 'choice' && findKey(substitute(b.text)).includes(q)) out.push({ si, bi, ...inFold });
    });
  });
  return out;
}

/** Το πρώτο σημείο από την ενότητα si και μετά (αλλιώς το πρώτο της ακολουθίας). */
export function firstFrom(matches: FindMatch[], si: number): number {
  const i = matches.findIndex((m) => m.si >= si);
  return i >= 0 ? i : 0;
}
