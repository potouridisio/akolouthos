// Οι ψαλμοί με στιχηρά («Κύριε εκέκραξα», Αίνοι) όπως στη Σύνοψη: η επικεφαλίδα κάθε ψαλμού, το «Στίχοι» πριν από τον
// πρώτο στίχο που ακολουθείται από στιχηρό, και οι στίχοι που λείπουν ανάμεσα σε δύο στίχους του ψαλμού.
import type { Block } from '../data/types';
import { r, t } from '../data/build';
import { loose } from '../lib/greek';

/** Το κλειδί σύγκρισης ενός στίχου: τα πρώτα γράμματα, χωρίς τόνους και στίξη. */
const key = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[^\p{L}]/gu, '')
    .toLowerCase()
    .slice(0, 25);

export interface PsalmMarks {
  /** Η αρχή κάθε ψαλμού και η επικεφαλίδα του. */
  heads: [RegExp, string][];
  /** Οι στίχοι με τη σειρά τους, για να συμπληρωθούν όσοι λείπουν. */
  verses: string[];
  /** Χωρίς συμπλήρωση (π.χ. Διακαινήσιμος, όπου το αρχικό κείμενο συντομεύει τους ψαλμούς). */
  noFill?: boolean;
  /**
   * Ο στίχος από τον οποίο ψάλλονται οι στίχοι, αν είναι πριν από τον πρώτο με στιχηρό: εκεί το «Στίχοι» (π.χ. στο
   * «Κύριε εκέκραξα» από το «Ρύσαί με», όπως στην ενορία, 8/12/2026).
   */
  versesFrom?: string;
}

/** Το κείμενο της κλειστής γραμμής για n στίχους. */
export const versesFold = (n: number) => (n === 1 ? '1 στίχος' : `${n} στίχοι`);

/**
 * Οι στίχοι πριν από τα στιχηρά (πριν από το «Στίχοι»), κλειστοί: πολλοί ψάλτες τους παραλείπουν. Από τον πρώτο στίχο
 * (St) ώς το «Στίχοι», χωρίς την επικεφαλίδα ψαλμού ακριβώς πριν από το «Στίχοι». Τουλάχιστον δύο στίχοι.
 */
export function foldBeforeStichera(blocks: Block[]): Block[] {
  const end0 = blocks.findIndex((b) => b.kind === 'rubric' && b.text === 'Στίχοι');
  const start = blocks.findIndex((b) => b.kind === 'text' && b.role === 'St');
  if (end0 < 0 || start < 0 || start > end0) return blocks;
  let end = end0;
  while (end > start && blocks[end - 1]!.kind === 'rubric') end--;
  const n = blocks.slice(start, end).filter((b) => b.kind === 'text').length;
  if (n < 2) return blocks;
  const label = versesFold(n);
  return blocks.map((b, i) => (i >= start && i < end && b.kind !== 'var' ? { ...b, fold: label } : b));
}

export function markPsalms(blocks: Block[], { heads, verses, noFill, versesFrom }: PsalmMarks): Block[] {
  const index = new Map(verses.map((s, i) => [key(s), i]));
  const out: Block[] = [];
  let last = -1;
  // (Από την αρχή του πρώτου ψαλμού συμπληρώνονται και οι στίχοι πριν από τον πρώτο που υπάρχει.)
  let started = false;
  let marked = blocks.some((b) => b.kind === 'rubric' && b.text === 'Στίχοι');
  const head = (text: string) => {
    const h = heads.find(([re]) => loose(re).test(text))?.[1];
    const prev = out.at(-1);
    if (h && !(prev?.kind === 'rubric' && prev.text === h)) out.push(r(h));
  };
  blocks.forEach((b, i) => {
    if (b.kind === 'text') {
      // (Μόνο ένας στίχος, όχι ολόκληρος ο ψαλμός σε ένα κείμενο, όπως στους Αίνους των καθημερινών.)
      const j = index.get(key(b.text));
      if (j !== undefined && b.text.length <= verses[j]!.length * 1.5) {
        // Οι στίχοι που παραλείπει η πηγή, χωρίς στιχηρό.
        if (!noFill && (last >= 0 || started) && j > last + 1)
          for (const s of verses.slice(last + 1, j)) {
            head(s);
            out.push(t(s, 'St'));
          }
        if (j > last) last = j;
      }
      if (heads[0] && loose(heads[0][0]).test(b.text)) started = true;
      head(b.text);
      if (!marked && b.role === 'St' && blocks[i + 1]?.kind === 'var') {
        out.push(r('Στίχοι'));
        marked = true;
      }
    }
    // (Όπου τα στιχηρά του Αγίου λείπουν: η ένδειξη είναι στη θέση του πρώτου.)
    if (!marked && b.kind === 'rubric' && loose(/^Τα στιχηρά .*δεν υπάρχουν/).test(b.text)) {
      out.push(r('Στίχοι'));
      marked = true;
    }
    out.push(b);
  });
  if (versesFrom) {
    const from = out.findIndex((b) => b.kind === 'text' && b.role === 'St' && key(b.text) === key(versesFrom));
    const mark = out.findIndex((b) => b.kind === 'rubric' && b.text === 'Στίχοι');
    if (from >= 0 && mark > from) {
      out.splice(mark, 1);
      out.splice(from, 0, r('Στίχοι'));
    }
  }
  return out;
}
