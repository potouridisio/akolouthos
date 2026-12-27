import { useSyncExternalStore } from 'react';

/**
 * Πού βρίσκεται η ανάγνωση και ποιες μπάρες φαίνονται. Έξω από την κατάσταση του App: αλλάζει ενώ κυλά η σελίδα, και εκεί κάθε
 * αλλαγή ξανασχεδίαζε όλη την ακολουθία (η κύλιση πάγωνε). Έτσι ξανασχεδιάζονται μόνο οι μπάρες που τη διαβάζουν.
 */
export interface ReadingState {
  /** Η ενότητα στη γραμμή ανάγνωσης (null πριν από την πρώτη). */
  section: string | null;
  /** Φαίνεται η πάνω μικρή μπάρα. */
  compact: boolean;
  /** Φαίνονται τα κουμπιά κάτω. */
  floating: boolean;
}

export interface ReadingStore {
  get: () => ReadingState;
  set: (patch: Partial<ReadingState>) => void;
  subscribe: (fn: () => void) => () => void;
}

export function createReadingStore(): ReadingStore {
  let state: ReadingState = { section: null, compact: false, floating: false };
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(patch) {
      const next = { ...state, ...patch };
      if (next.section === state.section && next.compact === state.compact && next.floating === state.floating) return;
      state = next;
      for (const fn of listeners) fn();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export function useReading<K extends keyof ReadingState>(store: ReadingStore, key: K): ReadingState[K] {
  const get = () => store.get()[key];
  return useSyncExternalStore(store.subscribe, get, get);
}
