// Plugin του Vite: τα μεγάλα βιβλία σε μικρά κομμάτια που φορτώνονται όταν χρειάζονται (όχι όλα στο κύριο bundle).
// Τα JSON του src/data/imported μένουν η μία πηγή: τα κομμάτια παράγονται από αυτά στο build.
//   virtual:menaion/MM         → οι ημέρες ενός μήνα του Μηναίου
//   virtual:octoechos/base     → η Οκτώηχος χωρίς τους ήχους (πηγή, εωθινά): μικρό, στο κύριο bundle
//   virtual:octoechos/N        → ένας ήχος της Οκτωήχου (1–8)
//   virtual:lectionary/base    → τα μικρά μέρη του Αποστολοευαγγελίου (ήχοι, καθημερινές, κοινωνικό, Πάθη): στο κύριο bundle
//   virtual:lectionary/cycle   → τα αναγνώσματα του κινητού κύκλου (όλα εκτός από του Μηνολογίου)
//   virtual:lectionary/MM      → τα αναγνώσματα του Μηνολογίου («F:MM-DD») ενός μήνα
//   virtual:feast-kai-nyn      → τα «Και νυν» που είναι «Της εορτής» (απαιτούν σάρωση όλων των βιβλίων: γίνεται εδώ)
// Κάθε κομμάτι ως JSON.parse(«…»): γρηγορότερο από ένα τεράστιο αντικείμενο JavaScript.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const DIR = resolve('src/data/imported');
const MENAION = 'virtual:menaion/';
const OCTOECHOS = 'virtual:octoechos/';
const LECTIONARY = 'virtual:lectionary/';
const BOTH_NOW = 'virtual:feast-kai-nyn';
const DCS = 'virtual:dcs/';

/** Κρατά μόνο τα κλειδιά που περνούν το φίλτρο. */
const pick = (obj, keep) => Object.fromEntries(Object.entries(obj).filter(([k]) => keep(k)));

export function dataChunks() {
  const asModule = (value) => `export default JSON.parse(${JSON.stringify(JSON.stringify(value))});`;
  return {
    name: 'analogion-data-chunks',
    resolveId(id) {
      if (id.startsWith(MENAION) || id.startsWith(OCTOECHOS) || id.startsWith(LECTIONARY) || id.startsWith(DCS) || id === BOTH_NOW) return `\0${id}`;
      return null;
    },
    load(id) {
      if (!id.startsWith('\0virtual:')) return null;
      const read = (file) => {
        const path = resolve(DIR, file);
        this.addWatchFile(path);
        return JSON.parse(readFileSync(path, 'utf8'));
      };
      const name = id.slice(1);
      if (name.startsWith(MENAION)) {
        const month = name.slice(MENAION.length);
        return asModule(pick(read('menaion.json').days, (k) => k.startsWith(`${month}-`)));
      }
      if (name.startsWith(DCS)) {
        // Τα μεταβλητά από το GOA Digital Chant Stand, ανά μήνα («YYYY-MM»).
        const month = name.slice(DCS.length);
        return asModule(pick(read('dcs.json').days, (k) => k.startsWith(`${month}-`)));
      }
      if (name.startsWith(OCTOECHOS)) {
        const part = name.slice(OCTOECHOS.length);
        const { tones, ...rest } = read('octoechos.json');
        return asModule(part === 'base' ? rest : (tones[part] ?? null));
      }
      if (name.startsWith(LECTIONARY)) {
        const part = name.slice(LECTIONARY.length);
        const { gospel, apostle, ...rest } = read('lectionary.json');
        if (part === 'base') return asModule(rest);
        const keep = part === 'cycle' ? (k) => !k.startsWith('F:') : (k) => k.startsWith(`F:${part}-`);
        return asModule({ gospel: pick(gospel, keep), apostle: pick(apostle, keep) });
      }
      if (name === BOTH_NOW) {
        const out = new Set();
        for (const file of ['menaion.json', 'triodion.json', 'pentecostarion.json'])
          for (const day of Object.values(read(file).days))
            for (const svc of Object.values(day ?? {}))
              if (svc && typeof svc === 'object')
                for (const [k, h] of Object.entries(svc))
                  if (k.endsWith('Theotokion') && h?.text && /εορτ/i.test(h.label ?? '')) out.add(h.text);
        return asModule([...out]);
      }
      return null;
    },
  };
}
