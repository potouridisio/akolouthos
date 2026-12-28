// Αναζήτηση μέσα στην ακολουθία που φαίνεται: χωρίς τόνους, πνεύματα, κεφαλαία και σημεία στίξης («δι εγκρατειας» βρίσκει
// «Δι᾽ εγκρατείας»). Ψάχνει στο κείμενο της ακολουθίας, όχι στη σελίδα, ώστε να βρίσκει και ό,τι είναι σε κλειστό κομμάτι
// (π.χ. οι στίχοι πριν από τα στιχηρά): εκείνο ανοίγει.
import type { Block } from '../data/types';
import { substitute } from './format';

/** Ένας χαρακτήρας χωρίς σημάδια, πεζός· ό,τι δεν είναι γράμμα ή αριθμός γίνεται κενό. */
function bare(c: string): string {
  const b = c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ');
  return /^[\p{L}\p{N}]+$/u.test(b) ? b : ' ';
}

/** Μόνο γράμματα, πεζά, χωρίς σημάδια, με ένα κενό ανάμεσα στις λέξεις. */
export function findKey(s: string): string {
  return [...s].map(bare).join('').replace(/ +/g, ' ').trim();
}

export interface FindMatch {
  /** Ενότητα και κείμενο (θέσεις στην ακολουθία). */
  si: number;
  bi: number;
  /** Η στροφή, στα μεταβλητά (μία ανά γραμμή του κειμένου). */
  line?: number;
  /** Το πρώτο κείμενο του κλειστού κομματιού όπου βρίσκεται (ανοίγει για να φανεί). */
  fold?: number;
  /** Το κείμενο (η στροφή, στα μεταβλητά), όπως φαίνεται. */
  text: string;
}

/** Από πόσα γράμματα ξεκινά η αναζήτηση. */
export const FIND_MIN = 2;

type Sections = readonly { blocks: readonly Block[] }[];

/** Τα κείμενα κάθε ακολουθίας έτοιμα για αναζήτηση: το findKey όλων γίνεται μία φορά, όχι σε κάθε γράμμα. */
const prepared = new WeakMap<Sections, { key: string; match: FindMatch }[]>();

function searchable(sections: Sections): { key: string; match: FindMatch }[] {
  const ready = prepared.get(sections);
  if (ready) return ready;
  const out: { key: string; match: FindMatch }[] = [];
  const add = (match: FindMatch) => out.push({ key: findKey(match.text), match });
  sections.forEach((s, si) => {
    let foldStart = -1;
    s.blocks.forEach((b, bi) => {
      // (Όπως στη σελίδα: τα διαδοχικά κείμενα με το ίδιο «fold» είναι ένα κλειστό κομμάτι.)
      const fold = b.kind === 'choice' ? undefined : b.fold;
      const prev = s.blocks[bi - 1];
      const prevFold = !prev || prev.kind === 'choice' ? undefined : prev.fold;
      if (fold && fold !== prevFold) foldStart = bi;
      if (b.kind === 'var') {
        (b.text ? substitute(b.text).split('\n') : []).forEach((l, line) => {
          // («[[Ο Ειρμός]] κείμενο»: η κόκκινη επικεφαλίδα δεν είναι μέρος του κειμένου.)
          const text = l.replace(/^\[\[(.+?)\]\]\s*/, '$1 · ');
          add({ si, bi, line, ...(fold ? { fold: foldStart } : {}), text });
        });
      } else if (b.kind !== 'choice') {
        const text = substitute(b.text);
        add({ si, bi, ...(fold ? { fold: foldStart } : {}), text });
      }
    });
  });
  prepared.set(sections, out);
  return out;
}

/** Τα σημεία της ακολουθίας με τη φράση, με τη σειρά. */
export function findMatches(sections: Sections, query: string): FindMatch[] {
  const q = findKey(query);
  if (q.length < FIND_MIN) return [];
  return searchable(sections)
    .filter((x) => x.key.includes(q))
    .map((x) => x.match);
}

/** Πόσοι χαρακτήρες πριν από τη φράση στο απόσπασμα, και πόσοι συνολικά. */
const BEFORE = 40;
const SNIPPET = 140;

/** Απόσπασμα γύρω από τη φράση, με τα σημεία που ταιριάζουν (για τη λίστα αποτελεσμάτων). */
export function findSnippet(text: string, query: string): { text: string; mark: boolean }[] {
  const q = findKey(query);
  // Το κείμενο όπως το findKey, με τη θέση κάθε χαρακτήρα του στο αρχικό (για να τονιστεί το σωστό κομμάτι).
  let key = '';
  const at: number[] = [];
  [...text].forEach((c, i) => {
    const b = bare(c);
    if (b === ' ' && (key === '' || key.endsWith(' '))) return;
    for (const ch of b) {
      key += ch;
      at.push(i);
    }
  });
  const k = q ? key.indexOf(q) : -1;
  const chars = [...text];
  const start = k >= 0 ? at[k]! : 0;
  const end = k >= 0 ? at[k + q.length - 1]! + 1 : 0;
  let from = Math.max(0, start - BEFORE);
  // (Από αρχή λέξης.)
  if (from > 0) {
    const sp = chars.indexOf(' ', from);
    from = sp >= 0 && sp < start ? sp + 1 : from;
  }
  const to = Math.min(chars.length, Math.max(end, from + SNIPPET));
  const parts: { text: string; mark: boolean }[] = [];
  if (from > 0) parts.push({ text: '…', mark: false });
  const push = (s: string, mark: boolean) => s && parts.push({ text: s, mark });
  push(chars.slice(from, start).join(''), false);
  push(chars.slice(start, end).join(''), true);
  push(chars.slice(end, to).join(''), false);
  if (to < chars.length) parts.push({ text: '…', mark: false });
  return parts;
}
