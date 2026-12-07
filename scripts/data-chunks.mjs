// Plugin του Vite: οι ακολουθίες των ημερών από τις φυλλάδες του uoa (src/data/uoa/days.json, scripts/uoa/days.py) σε
// κομμάτια ανά μήνα, που φορτώνονται όταν χρειάζονται (όχι όλα στο κύριο bundle).
//   virtual:uoa/YYYY-MM → οι ημέρες ενός μήνα
//   virtual:uoa/index   → οι μήνες (με τα imports τους) και το διάστημα κάλυψης (από τα ίδια τα δεδομένα)
// Κάθε κομμάτι ως JSON.parse(«…»): γρηγορότερο από ένα τεράστιο αντικείμενο JavaScript.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DIR = resolve('src/data/uoa');
const UOA = 'virtual:uoa/';

/** Κρατά μόνο τα κλειδιά που περνούν το φίλτρο. */
const pick = (obj, keep) => Object.fromEntries(Object.entries(obj).filter(([k]) => keep(k)));

export function dataChunks() {
  const asModule = (value) => `export default JSON.parse(${JSON.stringify(JSON.stringify(value))});`;
  return {
    name: 'analogion-data-chunks',
    resolveId(id) {
      return id.startsWith(UOA) ? `\0${id}` : null;
    },
    load(id) {
      if (!id.startsWith(`\0${UOA}`)) return null;
      const path = resolve(DIR, 'days.json');
      this.addWatchFile(path);
      const days = JSON.parse(readFileSync(path, 'utf8'));
      const month = id.slice(1 + UOA.length);
      if (month === 'index') {
        // Κάλυψη: από την πρώτη ως την τελευταία ημέρα με φυλλάδα.
        const covered = Object.keys(days).sort();
        const months = [...new Set(Object.keys(days).map((k) => k.slice(0, 7)))].sort();
        const loaders = months.map((m) => `  ${JSON.stringify(m)}: () => import(${JSON.stringify(UOA + m)}),`).join('\n');
        return `export const from = ${JSON.stringify(covered[0])};\nexport const to = ${JSON.stringify(covered.at(-1))};\nexport const months = {\n${loaders}\n};\n`;
      }
      return asModule(pick(days, (k) => k.startsWith(`${month}-`)));
    },
  };
}
