// Πριν από κάθε αρχείο tests: όλα τα κομμάτια των βιβλίων (Μηναίο, Τριώδιο, Πεντηκοστάριο) φορτωμένα.
import { preloadAllData } from './data/imported';

// Το jsdom δεν έχει ResizeObserver (το ScrollArea της Radix με type="auto" το χρειάζεται). Όλοι οι browsers το έχουν.
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

await preloadAllData();
