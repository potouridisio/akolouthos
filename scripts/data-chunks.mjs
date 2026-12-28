// Plugin του Vite: τα κείμενα των ημερών σε κομμάτια ανά μήνα, που φορτώνονται όταν χρειάζονται (όχι όλα στο κύριο
// bundle). Ενώνει τις ημέρες (src/data/days) με τα κείμενα των βιβλίων (src/data/books).
//   virtual:days/YYYY-MM → οι ημέρες ενός μήνα
//   virtual:days/index   → οι μήνες (με τα imports τους) και το διάστημα κάλυψης (από τα ίδια τα δεδομένα)
// Κάθε κομμάτι ως JSON.parse(«…»): γρηγορότερο από ένα τεράστιο αντικείμενο JavaScript.
import { BOOK_FILES, BOOKS_DIR, DAYS_DIR, joinDays, listMonths, loadBooks, loadMonth } from './books.mjs';

const DAYS = 'virtual:days/';

/** Κάθε κείμενο μία φορά (το αντίστροφο: src/lib/pack-strings.ts). */
export function packStrings(data) {
  const index = new Map();
  const value = (v) => {
    if (typeof v === 'string') {
      if (!index.has(v)) index.set(v, index.size);
      return index.get(v);
    }
    if (typeof v === 'number') {
      if (!Number.isInteger(v) || v < 0) throw new Error(`packStrings: μόνο ακέραιοι ≥ 0 (${v})`);
      return -1 - v;
    }
    if (Array.isArray(v)) return v.map(value);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, value(x)]));
    return v;
  };
  return [value(data), [...index.keys()]];
}

export function dataChunks() {
  /** Τα βιβλία διαβάζονται μία φορά για όλους τους μήνες. */
  let books = null;
  return {
    name: 'analogion-data-chunks',
    buildStart() {
      books = null;
    },
    watchChange() {
      books = null;
    },
    resolveId(id) {
      return id.startsWith(DAYS) ? `\0${id}` : null;
    },
    load(id) {
      if (!id.startsWith(`\0${DAYS}`)) return null;
      const month = id.slice(1 + DAYS.length);
      if (month === 'index') {
        const months = listMonths();
        for (const m of months) this.addWatchFile(`${DAYS_DIR}/${m}.json`);
        // Κάλυψη: οι ημέρες με Όρθρο (ο Εσπερινός της τελευταίας ημέρας ανήκει στην επόμενη).
        const covered = months.flatMap((m) => Object.entries(loadMonth(m)).filter(([, d]) => d.matins).map(([iso]) => iso)).sort();
        const loaders = months.map((m) => `  ${JSON.stringify(m)}: () => import(${JSON.stringify(DAYS + m)}),`).join('\n');
        return `export const from = ${JSON.stringify(covered[0])};\nexport const to = ${JSON.stringify(covered.at(-1))};\nexport const months = {\n${loaders}\n};\n`;
      }
      this.addWatchFile(`${DAYS_DIR}/${month}.json`);
      for (const f of BOOK_FILES) this.addWatchFile(`${BOOKS_DIR}/${f}.json`);
      const days = joinDays((books ??= loadBooks()), loadMonth(month));
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(packStrings(days)))});`;
    },
  };
}
