import type { Feast } from '../data/types';
import { MENAION } from '../data/menaion';
import { MOVABLE, SPECIAL_SUNDAYS } from '../data/movable';

/** Αφαίρεση τόνων, πεζά, τελικό σίγμα → σ. */
export function normalizeGreek(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ς/g, 'σ');
}

/** Πού «ζει» κάθε εορτή: ημερομηνία Μηναίου ή απόσταση από το Πάσχα. */
type FeastHome = { kind: 'fixed'; key: string } | { kind: 'movable'; offset: number } | { kind: 'special' };

const HOMES = new Map<string, FeastHome>();
const BY_ID = new Map<string, Feast>();

for (const [key, list] of Object.entries(MENAION)) {
  for (const f of list) {
    HOMES.set(f.id, { kind: 'fixed', key });
    BY_ID.set(f.id, f);
  }
}
for (const [off, f] of Object.entries(MOVABLE)) {
  HOMES.set(f.id, { kind: 'movable', offset: Number(off) });
  BY_ID.set(f.id, f);
}
for (const s of SPECIAL_SUNDAYS) {
  HOMES.set(s.feast.id, { kind: 'special' });
  BY_ID.set(s.feast.id, s.feast);
}

export function feastById(id: string | undefined): Feast | null {
  return id ? (BY_ID.get(id) ?? null) : null;
}

export function feastHome(id: string): FeastHome | null {
  return HOMES.get(id) ?? null;
}

/** «(β΄ Αγίου)», «(γ΄ Αγίου)»…: οι άλλοι Άγιοι του Ναού, στις ετικέτες. */
export const otherSaintLabel = (i: number) => `(${['β΄', 'γ΄', 'δ΄', 'ε΄', 'στ΄', 'ζ΄', 'η΄', 'θ΄', 'ι΄'][i] ?? i + 2} Αγίου)`;

/**
 * Οι εορτές του Μηναίου που μπορούν να είναι Άγιος ναού: με γενική (για την απόλυση), με τη σειρά του έτους. (Το
 * απολυτίκιο έρχεται, όπου δεν είναι εδώ, από το εισαγμένο Μηναίο της ημέρας.)
 */
export function patronFeasts(): { feast: Feast; key: string }[] {
  return Object.entries(MENAION)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .flatMap(([key, list]) => list.filter((f) => f.genitive).map((feast) => ({ feast, key })));
}

const GENERIC_THEOTOKOS = '08-15-dormition';

/**
 * Αναγνώριση της εορτής ενός ναού από το όνομά του.
 * Κάθε εορτή έχει ομάδες ριζών. Ταιριάζει μια ομάδα όταν όλες οι ρίζες υπάρχουν.
 * Νικά η ομάδα με τις περισσότερες ρίζες και μετά με το μεγαλύτερο μήκος.
 * Τελευταία επιλογή: «Παναγία» / «Θεοτόκος» → 15 Αυγούστου.
 */
export function matchChurchFeast(name: string): Feast | null {
  const n = normalizeGreek(name);
  let best: { feast: Feast; score: number } | null = null;
  for (const f of BY_ID.values()) {
    for (const group of f.keywords ?? []) {
      if (group.every((stem) => n.includes(normalizeGreek(stem)))) {
        const score = group.length * 100 + group.reduce((a, s) => a + s.length, 0);
        if (!best || score > best.score) best = { feast: f, score };
      }
    }
  }
  if (best) return best.feast;
  if (/παναγι|θεοτοκ|panagia|theotokos/.test(n)) return feastById(GENERIC_THEOTOKOS);
  return null;
}
