// Το «Θεός Κύριος» του Όρθρου όπως στα ελληνικά βιβλία (users.uoa.gr/~nektar/fyllades) και όπως ψάλλεται στην ενορία
// (9/12/2026): ο α΄ στίχος «Εξομολογείσθε τω Κυρίω, ότι αγαθός, ότι εις τον αιώνα το έλεος αυτού» (όχι «και επικαλείσθε
// το όνομα το άγιον αυτού» του αρχικού κειμένου), και το «Θεός Κύριος» μετά από κάθε στίχο (όχι μόνο πριν από τους στίχους).
// Και με ένα μόνο απολυτίκιο: το απολυτίκιο, «Δόξα» και πάλι το ίδιο, «Και νυν» και το θεοτοκίο («Δόξα. Τὸ αὐτό. Καὶ
// νῦν. Θεοτοκίον», φυλλάδες· έτσι και στην ενορία, 8/12/2026), όπου το αρχικό κείμενο το έχει μία φορά.
// Χρήση: node scripts/text-fixes/god-is-the-lord-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));
const FIRST = 'Εξομολογείσθε τω Κυρίω, ότι αγαθός, ότι εις τον αιώνα το έλεος αυτού.';

let n = 0;
const visit = (items) => {
  for (let i = 0; i < items.length; i++) {
    const x = items[i];
    if (x?.kind !== 'refrain' || !/^Θεός Κύριος/.test(x.text ?? '')) continue;
    let j = i + 1;
    let changed = false;
    while (items[j]?.kind === 'verse') {
      const v = items[j];
      if (/Εξομολογείσθε τω Κυρίω και επικαλείσθε/.test(v.text ?? '')) {
        v.text = v.text.replace(/Εξομολογείσθε τω Κυρίω και επικαλείσθε το όνομα το άγιον αυτού\./, FIRST);
        changed = true;
      }
      // μετά από κάθε στίχο το «Θεός Κύριος» (αν δεν υπάρχει ήδη)
      if (items[j + 1]?.kind !== 'refrain') {
        items.splice(j + 1, 0, { ...x });
        changed = true;
      }
      j += 2;
    }
    // Ένα απολυτίκιο και μετά το θεοτοκίο: «Δόξα», το ίδιο, «Και νυν».
    const h = items[j];
    if (h?.kind === 'hymn' && !/Θεοτοκίον/.test(h.label ?? '')) {
      const nx = items[j + 1];
      const theo = (k) => items[k]?.kind === 'hymn' && /Θεοτοκίον/.test(items[k].label ?? '');
      const again = { ...h, label: 'Το αυτό' };
      if (nx?.kind === 'glorybothnow' && theo(j + 2)) {
        items.splice(j + 1, 1, { kind: 'glory' }, again, { kind: 'bothnow' });
        changed = true;
      } else if (nx?.kind === 'glory' && items[j + 2]?.kind === 'bothnow' && theo(j + 3)) {
        items.splice(j + 2, 0, again);
        changed = true;
      }
    }
    if (changed) n++;
  }
};
const walk = (o) => {
  if (Array.isArray(o)) {
    if (o.some((x) => x?.kind === 'refrain')) visit(o);
    o.forEach(walk);
  } else if (o && typeof o === 'object') Object.values(o).forEach(walk);
};
walk(data.days);
console.log(`Θεός Κύριος: ${n}`);
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
