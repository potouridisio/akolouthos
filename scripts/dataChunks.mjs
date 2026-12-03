// Plugin του Vite: τα μεγάλα βιβλία σε μικρά κομμάτια που φορτώνονται όταν χρειάζονται (όχι όλα στο κύριο bundle).
//   virtual:menaion/MM   → οι ημέρες ενός μήνα του Μηναίου (από το src/data/imported/menaion.json, που μένει η μία πηγή)
//   virtual:feast-kai-nyn → τα «Και νυν» που είναι «Της εορτής» (απαιτούν σάρωση όλων των βιβλίων: γίνεται εδώ, στο build)
// Κάθε κομμάτι ως JSON.parse(«…»): γρηγορότερο από ένα τεράστιο αντικείμενο JavaScript.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DIR = resolve('src/data/imported');
const PREFIX = 'virtual:menaion/';
const KAI_NYN = 'virtual:feast-kai-nyn';

export function dataChunks() {
  const read = (file) => JSON.parse(readFileSync(resolve(DIR, file), 'utf8'));
  const asModule = (value) => `export default JSON.parse(${JSON.stringify(JSON.stringify(value))});`;
  return {
    name: 'analogion-data-chunks',
    resolveId(id) {
      if (id.startsWith(PREFIX) || id === KAI_NYN) return `\0${id}`;
      return null;
    },
    load(id) {
      if (id.startsWith(`\0${PREFIX}`)) {
        const file = resolve(DIR, 'menaion.json');
        this.addWatchFile(file);
        const month = id.slice(PREFIX.length + 1);
        const days = Object.fromEntries(Object.entries(read('menaion.json').days).filter(([k]) => k.startsWith(`${month}-`)));
        return asModule(days);
      }
      if (id === `\0${KAI_NYN}`) {
        const out = new Set();
        for (const file of ['menaion.json', 'triodion.json', 'pentecostarion.json']) {
          this.addWatchFile(resolve(DIR, file));
          for (const day of Object.values(read(file).days))
            for (const svc of Object.values(day ?? {}))
              if (svc && typeof svc === 'object')
                for (const [k, h] of Object.entries(svc))
                  if (k.endsWith('Theotokion') && h?.text && /εορτ/i.test(h.label ?? '')) out.add(h.text);
        }
        return asModule([...out]);
      }
      return null;
    },
  };
}
