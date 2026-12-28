// Για τις παλιές διορθώσεις αυτού του φακέλου, που δουλεύουν σε ένα αρχείο με όλες τις ημέρες και με τις παλιές ονομασίες:
//   node scripts/text-fixes/texts.mjs export   βιβλία και ημέρες → .cache/texts.json
//   (διόρθωση)
//   node scripts/text-fixes/texts.mjs import   .cache/texts.json → βιβλία και ημέρες
// Για μία διόρθωση σε ένα κείμενο δε χρειάζεται: αρκεί το αρχείο του βιβλίου (src/data/books).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { joinDays, listMonths, loadBooks, loadMonth, saveAll, splitDays } from '../books.mjs';

const FILE = '.cache/texts.json';

/** Τα μέρη κάθε ακολουθίας: παλιός αριθμός → όνομα. */
const SECTIONS = {
  vespers: { '01': 'lord-i-have-cried', '02': 'entrance', '03': 'prokeimenon', '04': 'fervent-litany', lite: 'litia', '05': 'aposticha', '06': 'canon', '09': 'apolytikia' },
  matins: {
    '01': 'six-psalms', '02': 'god-is-the-lord', '03': 'kathismata', '04': 'evlogitaria', '05': 'anavathmoi', '08': 'psalm-50', '08k': 'kontakion',
    '06': 'synaxarion', '07': 'katavasiai', '09': 'ninth-ode', '10': 'exaposteilaria', '11': 'lauds', '12': 'doxology',
  },
  liturgy: {
    '01': 'lord-i-have-cried', '02': 'entrance', '03': 'readings', '04': 'apostle', '05': 'gospel', '06': 'great-entrance', '07': 'anaphora', '08': 'communion', '09': 'dismissal',
  },
};
/** Το είδος κάθε στοιχείου: παλιός κωδικός → όνομα. */
const SOURCES = {
  'le.go': 'gospel', 'le.ep': 'apostle', 'le.pr': 'prophecy', 'sy.me': 'synaxarion', 'sy.mv': 'movable-synaxarion',
  'liturgical.verses': 'verses', 'menaion.verses': 'menaion-verses', 'movable.verses': 'movable-verses',
};
const flip = (o) => Object.fromEntries(Object.entries(o).map(([a, b]) => [b, a]));

function rename(days, { keys, sources, sections, from, to }) {
  const walk = (v) => {
    if (Array.isArray(v)) return v.map(walk);
    if (!v || typeof v !== 'object') return v;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [keys[k] ?? k, (k === 'src' || k === 'source') && typeof x === 'string' ? (sources[x] ?? x) : walk(x)]));
  };
  const out = walk(days);
  for (const day of Object.values(out))
    for (const s of Object.keys(SECTIONS))
      day[s]?.full?.forEach((p, i, all) => {
        const { [from]: name, [to]: same, ...rest } = p;
        const n = name ?? same;
        all[i] = { [to]: sections[s][n] ?? n, ...rest };
      });
  return out;
}
export const fromOld = (days) => rename(days, { keys: { src: 'source', dcs: 'original', entranceDcs: 'entranceOriginal' }, sources: SOURCES, sections: SECTIONS, from: 'bk', to: 'section' });
export const toOld = (days) =>
  rename(days, {
    keys: { source: 'src', original: 'dcs', entranceOriginal: 'entranceDcs' },
    sources: flip(SOURCES),
    sections: Object.fromEntries(Object.entries(SECTIONS).map(([k, v]) => [k, flip(v)])),
    from: 'section',
    to: 'bk',
  });

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'export') {
    const days = joinDays(loadBooks(), Object.assign({}, ...listMonths().map(loadMonth)));
    mkdirSync('.cache', { recursive: true });
    writeFileSync(FILE, JSON.stringify({ days: toOld(days) }));
  } else if (process.argv[2] === 'import') saveAll(splitDays(fromOld(JSON.parse(readFileSync(FILE, 'utf8')).days), loadBooks()));
  else throw new Error('export ή import');
}
