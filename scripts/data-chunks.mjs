// Plugin του Vite: τα κείμενα του GOA Digital Chant Stand (src/data/imported/dcs.json) σε κομμάτια ανά μήνα, που
// φορτώνονται όταν χρειάζονται (όχι όλα στο κύριο bundle).
//   virtual:dcs/YYYY-MM → οι ημέρες ενός μήνα
// Κάθε κομμάτι ως JSON.parse(«…»): γρηγορότερο από ένα τεράστιο αντικείμενο JavaScript.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DIR = resolve('src/data/imported');
const DCS = 'virtual:dcs/';

/** Κρατά μόνο τα κλειδιά που περνούν το φίλτρο. */
const pick = (obj, keep) => Object.fromEntries(Object.entries(obj).filter(([k]) => keep(k)));

export function dataChunks() {
  const asModule = (value) => `export default JSON.parse(${JSON.stringify(JSON.stringify(value))});`;
  return {
    name: 'analogion-data-chunks',
    resolveId(id) {
      return id.startsWith(DCS) ? `\0${id}` : null;
    },
    load(id) {
      if (!id.startsWith(`\0${DCS}`)) return null;
      const path = resolve(DIR, 'dcs.json');
      this.addWatchFile(path);
      const month = id.slice(1 + DCS.length);
      return asModule(pick(JSON.parse(readFileSync(path, 'utf8')).days, (k) => k.startsWith(`${month}-`)));
    },
  };
}
