// Plugin του Vite: τα κείμενα του GOA Digital Chant Stand (src/data/imported/dcs.json) σε κομμάτια ανά μήνα, που
// φορτώνονται όταν χρειάζονται (όχι όλα στο κύριο bundle).
//   virtual:dcs/YYYY-MM → οι ημέρες ενός μήνα
//   virtual:dcs/index   → οι μήνες (με τα imports τους) και το διάστημα κάλυψης (από τα ίδια τα δεδομένα)
// Κάθε κομμάτι ως JSON.parse(«…»): γρηγορότερο από ένα τεράστιο αντικείμενο JavaScript.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DIR = resolve('src/data/imported');
const DCS = 'virtual:dcs/';

/** Κρατά μόνο τα κλειδιά που περνούν το φίλτρο. */
const pick = (obj, keep) => Object.fromEntries(Object.entries(obj).filter(([k]) => keep(k)));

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
  const asModule = (value) => `export default JSON.parse(${JSON.stringify(JSON.stringify(packStrings(value)))});`;
  return {
    name: 'analogion-data-chunks',
    resolveId(id) {
      return id.startsWith(DCS) ? `\0${id}` : null;
    },
    load(id) {
      if (!id.startsWith(`\0${DCS}`)) return null;
      const path = resolve(DIR, 'dcs.json');
      this.addWatchFile(path);
      const days = JSON.parse(readFileSync(path, 'utf8')).days;
      const month = id.slice(1 + DCS.length);
      if (month === 'index') {
        // Κάλυψη: οι ημέρες με Όρθρο (ο Εσπερινός της τελευταίας σελίδας περνά στην επόμενη ημέρα).
        const covered = Object.keys(days).filter((k) => days[k].matins).sort();
        const months = [...new Set(Object.keys(days).map((k) => k.slice(0, 7)))].sort();
        const loaders = months.map((m) => `  ${JSON.stringify(m)}: () => import(${JSON.stringify(DCS + m)}),`).join('\n');
        return `export const from = ${JSON.stringify(covered[0])};\nexport const to = ${JSON.stringify(covered.at(-1))};\nexport const months = {\n${loaders}\n};\n`;
      }
      return asModule(pick(days, (k) => k.startsWith(`${month}-`)));
    },
  };
}
