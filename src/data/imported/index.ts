/**
 * Τα κείμενα: οι φυλλάδες του uoa (users.uoa.gr/~nektar/fyllades), ανά ημέρα (src/data/uoa/days.json).
 * Είναι σε κομμάτια ανά μήνα (όχι από κάποιον server): φορτώνονται όταν χρειαστούν και ο service
 * worker τα αποθηκεύει όλα για χρήση χωρίς σύνδεση (βλ. scripts/data-chunks.mjs). Η ανάγνωση μένει σύγχρονη: ό,τι δεν
 * έχει φορτωθεί ακόμη επιστρέφει undefined και ζητείται, και μόλις έρθει, όσοι ακούν (η εφαρμογή) ξαναχτίζουν.
 */

import { months as MONTHS } from 'virtual:uoa/index';

type Loader = () => Promise<{ default: unknown }>;

/**
 * Λεξικό που διαβάζεται σύγχρονα αλλά τα δεδομένα του είναι σε κομμάτια: κάθε κλειδί ανήκει σε ένα κομμάτι
 * (chunkFor). Αν δεν έχει φορτωθεί, ζητείται και η τιμή είναι undefined (μόλις έρθει, η εφαρμογή ξαναχτίζει).
 * (Proxy: ο υπόλοιπος κώδικας το διαβάζει σαν απλό αντικείμενο, UOA_DAYS['2026-11-01'] κ.λπ.)
 */
function lazyDict<T>(
  chunkFor: (key: string) => string,
  select: (data: unknown, key: string) => T | undefined,
  names: string[],
  keysOf: (name: string, data: unknown) => string[],
): Record<string, T> {
  const value = (key: string) => {
    // (Μόνο κλειδιά με υπαρκτό κομμάτι: όχι π.χ. «toJSON» που ζητά το JSON.stringify.)
    const name = chunkFor(key);
    if (!(name in LOADERS)) return undefined;
    const data = chunk<unknown>(name);
    return data === undefined ? undefined : select(data, key);
  };
  const loadedKeys = () => names.flatMap((n) => (chunks.has(n) ? keysOf(n, chunks.get(n)) : []));
  return new Proxy({} as Record<string, T>, {
    get: (_t, key) => (typeof key === 'string' ? value(key) : undefined),
    has: (_t, key) => typeof key === 'string' && value(key) !== undefined,
    ownKeys: () => loadedKeys(),
    getOwnPropertyDescriptor: (_t, key) => {
      const v = typeof key === 'string' ? value(key) : undefined;
      return v === undefined ? undefined : { value: v, enumerable: true, configurable: true, writable: false };
    },
  });
}

/** Τα κομμάτια: «uoa-YYYY-MM», ένα ανά μήνα (από το scripts/data-chunks.mjs). */
const LOADERS: Record<string, Loader> = Object.fromEntries(Object.entries(MONTHS).map(([m, load]) => [`uoa-${m}`, load]));

const chunks = new Map<string, unknown>();
const pending = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let version = 0;

function loadChunk(name: string): Promise<void> {
  if (chunks.has(name)) return Promise.resolve();
  let p = pending.get(name);
  if (!p) {
    p = LOADERS[name]!()
      .then((m) => {
        chunks.set(name, m.default);
        version++;
        listeners.forEach((l) => l());
      })
      .catch(() => {
        // (Χωρίς σύνδεση και χωρίς αποθήκευση: θα ξαναζητηθεί την επόμενη φορά.)
        pending.delete(name);
      });
    pending.set(name, p);
  }
  return p;
}

/** Τα δεδομένα ενός κομματιού, αν έχει φορτωθεί. Αλλιώς ζητείται (και επιστρέφει undefined). */
function chunk<T = unknown>(name: string): T | undefined {
  const d = chunks.get(name) as T | undefined;
  if (d === undefined && name in LOADERS) void loadChunk(name);
  return d;
}

/** Φόρτωση κομματιών (π.χ. πριν από την πρώτη εμφάνιση). */
export function ensureData(names: string[]): Promise<void> {
  return Promise.all(names.filter((n) => n in LOADERS).map(loadChunk)).then(() => undefined);
}

/** Όλα τα κομμάτια (tests, στατικές σελίδες). */
export function preloadAllData(): Promise<void> {
  return ensureData(Object.keys(LOADERS));
}

/** Ειδοποίηση όταν φορτωθεί νέο κομμάτι (για useSyncExternalStore). */
export function subscribeData(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Αυξάνει με κάθε κομμάτι που φορτώνεται. */
export function dataVersion(): number {
  return version;
}

/** Τα κομμάτια που χρειάζεται μια ημέρα: ο μήνας της και οι γειτονικοί (Εσπερινός της επομένης κ.λπ.). */
export function dataFor(date: Date): string[] {
  const out: string[] = [];
  for (const d of [-1, 0, 1]) {
    const m = new Date(date.getFullYear(), date.getMonth() + d, 1);
    const name = `uoa-${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
    if (name in LOADERS) out.push(name);
  }
  return out;
}

// ───────────── Φυλλάδες του uoa ─────────────

/** Ενότητα φυλλάδας του uoa: [τίτλος, [[είδος, κείμενο], …]] (είδη: r οδηγία ή ετικέτα, p κείμενο). */
export type UoaSection = [string, ['r' | 'p', string][]];

/** Οι ακολουθίες μιας ημέρας από τη φυλλάδα της (scripts/uoa/days.py). */
export interface UoaDay {
  file: string[];
  /** Οι μνήμες της ημέρας, όπως στην αρχή της φυλλάδας. */
  memory?: string;
  vespers?: UoaSection[];
  matins?: UoaSection[];
  liturgy?: UoaSection[];
}

/** Οι ακολουθίες κάθε (λειτουργικής) ημέρας από τις φυλλάδες, κλειδί «YYYY-MM-DD» (κομμάτια ανά μήνα). */
export const UOA_DAYS = lazyDict<UoaDay>(
  (key) => `uoa-${key.slice(0, 7)}`,
  (data, key) => (data as Record<string, UoaDay>)[key],
  Object.keys(LOADERS),
  (_n, data) => Object.keys(data as object),
);
