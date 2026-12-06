// Οι ψαλμοί με στιχηρά («Κύριε εκέκραξα», Αίνοι) όπως στη Σύνοψη: η επικεφαλίδα κάθε ψαλμού, το «Στίχοι» πριν από τον
// πρώτο στίχο που ακολουθείται από στιχηρό, και οι στίχοι που λείπουν ανάμεσα σε δύο στίχους του ψαλμού.
import type { Block } from '../data/types';
import { r, t } from '../data/build';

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
  /** Χωρίς συμπλήρωση (π.χ. Διακαινήσιμος, όπου το DCS συντομεύει τους ψαλμούς). */
  noFill?: boolean;
}

export function markPsalms(blocks: Block[], { heads, verses, noFill }: PsalmMarks): Block[] {
  const index = new Map(verses.map((s, i) => [key(s), i]));
  const out: Block[] = [];
  let last = -1;
  // (Από την αρχή του πρώτου ψαλμού συμπληρώνονται και οι στίχοι πριν από τον πρώτο που υπάρχει.)
  let started = false;
  let marked = blocks.some((b) => b.kind === 'rubric' && b.text === 'Στίχοι');
  const head = (text: string) => {
    const h = heads.find(([re]) => re.test(text))?.[1];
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
      if (heads[0]?.[0].test(b.text)) started = true;
      head(b.text);
      if (!marked && b.role === 'St' && blocks[i + 1]?.kind === 'var') {
        out.push(r('Στίχοι'));
        marked = true;
      }
    }
    out.push(b);
  });
  return out;
}
