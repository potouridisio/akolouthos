// Τα κείμενα ανά βιβλίο και οι ημέρες:
//   src/data/books/<βιβλίο>.json   κάθε κείμενο μία φορά: { "<αριθμός>": "κείμενο" } ή { text, tone, melody }
//   src/data/days/YYYY-MM.json     τι λέγεται κάθε ημέρα, με τη σειρά· κάθε στοιχείο δείχνει στο βιβλίο του (ref: «menaion/11-09.3»)
// joinDays: οι ημέρες ολόκληρες, με τα κείμενα στη θέση τους (για την εφαρμογή, scripts/data-chunks.mjs).
// splitDays: το αντίστροφο. Τα κείμενα που υπάρχουν ήδη κρατούν τον αριθμό τους.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export const BOOKS_DIR = resolve('src/data/books');
export const DAYS_DIR = resolve('src/data/days');

/** Οι ύμνοι: το αρχείο κατά το βιβλίο που γράφει η παραπομπή τους. */
const BY_BOOK = {
  Μηναίον: 'menaion',
  Τριώδιον: 'triodion',
  Πεντηκοστάριον: 'pentecostarion',
  Παρακλητική: 'parakletike',
  Οκτώηχος: 'octoechos',
  Ειρμολόγιον: 'heirmologion',
  Ωρολόγιον: 'horologion',
  Ιερατικόν: 'hieratikon',
};
/** Όσα δεν έχουν παραπομπή: κατά το είδος τους. */
const BY_SOURCE = {
  gospel: 'gospel',
  apostle: 'apostle',
  prophecy: 'prophetologion',
  synaxarion: 'synaxarion',
  'movable-synaxarion': 'synaxarion',
  prokeimenon: 'prokeimena',
  'menaion-verses': 'prokeimena',
  'movable-verses': 'prokeimena',
  verses: 'verses',
  ephymnion: 'verses',
};
/**
 * Ύμνοι που δεν είναι στα παραπάνω βιβλία: απολυτίκια Αγίων από φυλλάδες, εκεί που το Μηναίο δίνει κοινό. Χωρίς βιβλίο στην
 * κάρτα τους (οι πηγές τους: scripts/text-fixes/own-apolytikia.json, alt-apolytikia.cjs).
 */
const SUPPLEMENT = 'supplement';
/** Ό,τι δεν είναι ύμνος και δεν έχει βιβλίο (εκφωνήσεις, απαντήσεις, επικεφαλίδες, σταθερά μέρη). */
const ORDINARY = 'ordinary';

/** Τι σημαίνει η παραπομπή σε ένα αρχείο, ώστε να μη γράφεται σε κάθε στοιχείο. */
const IMPLIED = {
  ...Object.fromEntries(Object.entries(BY_BOOK).map(([book, file]) => [file, { book }])),
  gospel: { source: 'gospel' },
  apostle: { source: 'apostle' },
  prophetologion: { source: 'prophecy' },
  synaxarion: { source: 'synaxarion' },
  prokeimena: { source: 'prokeimenon' },
  verses: { source: 'verses' },
  [SUPPLEMENT]: {},
  [ORDINARY]: {},
};
export const BOOK_FILES = Object.keys(IMPLIED);

const isItem = (v) => 'kind' in v;
/** Εφαρμόζει το f σε κάθε στοιχείο (kind), σε όποιο βάθος. */
function mapItems(v, f) {
  if (Array.isArray(v)) return v.map((x) => mapItems(x, f));
  if (!v || typeof v !== 'object') return v;
  if (isItem(v)) return f(v);
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mapItems(x, f)]));
}

export function joinDays(books, days) {
  return mapItems(days, ({ ref, ...item }) => {
    if (!ref) return item;
    const slash = ref.indexOf('/');
    const file = ref.slice(0, slash);
    const entry = books[file]?.[ref.slice(slash + 1)];
    if (entry === undefined) throw new Error(`Δεν υπάρχει το κείμενο ${ref}`);
    return { ...IMPLIED[file], ...item, ...(typeof entry === 'string' ? { text: entry } : entry) };
  });
}

/** Το ορθόδοξο Πάσχα (νέο ημερολόγιο), ως αριθμός ημέρας. */
function pascha(year) {
  const d = (19 * (year % 19) + 15) % 30;
  const e = (2 * (year % 4) + 4 * (year % 7) - d + 34) % 7;
  const m = Math.floor((d + e + 114) / 31);
  return Date.UTC(year, m - 1, ((d + e + 114) % 31) + 1 + 13) / 864e5;
}
const TONES = ['α΄', 'β΄', 'γ΄', 'δ΄', 'πλ. α΄', 'πλ. β΄', 'βαρύς', 'πλ. δ΄'];

/** Η αρχή του αριθμού: ημέρα του μήνα (Μηναίο), απόσταση από το Πάσχα (Τριώδιο, Πεντηκοστάριο) ή ήχος (Παρακλητική). */
function groupOf(file, iso, tone) {
  if (file === 'menaion' || file === 'synaxarion' || file === SUPPLEMENT) return `${iso.slice(5)}.`;
  if (file === 'triodion' || file === 'pentecostarion') {
    const year = Number(iso.slice(0, 4)) + (Number(iso.slice(5, 7)) >= 9 ? 1 : 0);
    const n = Date.parse(`${iso}T00:00:00Z`) / 864e5 - pascha(year);
    return `pascha${n < 0 ? '' : '+'}${n}.`;
  }
  if (file === 'parakletike' || file === 'octoechos' || file === 'heirmologion') return tone ? `tone${TONES.indexOf(tone) + 1}.` : 'other.';
  return '';
}

export function splitDays(full, oldBooks = {}) {
  const books = Object.fromEntries(BOOK_FILES.map((f) => [f, {}]));
  const ids = {};
  const next = {};
  const contentKey = (e) => JSON.stringify(typeof e === 'string' ? [e] : [e.text, e.tone, e.melody]);
  for (const file of BOOK_FILES) {
    ids[file] = new Map();
    for (const [id, e] of Object.entries(oldBooks[file] ?? {})) {
      ids[file].set(contentKey(e), id);
      const [, group, n] = /^(.*?)(\d+)$/.exec(id);
      next[file + group] = Math.max(next[file + group] ?? 0, Number(n));
    }
  }
  const days = Object.fromEntries(
    Object.entries(full).map(([iso, day]) => [
      iso,
      mapItems(day, (item) => {
        const { text, tone, melody, ...rest } = item;
        if (text === undefined) return item;
        let file = (item.book && BY_BOOK[item.book]) || (!item.book && item.source && BY_SOURCE[item.source]) || (item.kind === 'hymn' ? SUPPLEMENT : ORDINARY);
        const entry = tone || melody ? { text, ...(tone && { tone }), ...(melody && { melody }) } : text;
        const key = contentKey(entry);
        let id = ids[file].get(key);
        if (!id) {
          const group = groupOf(file, iso, tone);
          next[file + group] = (next[file + group] ?? 0) + 1;
          id = `${group}${next[file + group]}`;
          ids[file].set(key, id);
        }
        books[file][id] = entry;
        for (const [k, v] of Object.entries(IMPLIED[file])) if (rest[k] === v) delete rest[k];
        // (Πάντα με την ίδια σειρά, ώστε να μην αλλάζουν γραμμές χωρίς λόγο.)
        const { kind, role, label, source, ...others } = rest;
        return { kind, ref: `${file}/${id}`, ...(role && { role }), ...(label && { label }), ...(source && { source }), ...others };
      }),
    ]),
  );
  return { books, days };
}

// ───────────── Αρχεία ─────────────

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const loadBooks = () =>
  Object.fromEntries(BOOK_FILES.filter((f) => existsSync(`${BOOKS_DIR}/${f}.json`)).map((f) => [f, readJson(`${BOOKS_DIR}/${f}.json`)]));
/** Οι μήνες που υπάρχουν («2026-11»), με τη σειρά. */
export const listMonths = () =>
  readdirSync(DAYS_DIR)
    .filter((f) => /^\d{4}-\d\d\.json$/.test(f))
    .map((f) => f.slice(0, 7))
    .sort();
export const loadMonth = (month) => readJson(`${DAYS_DIR}/${month}.json`);

/** JSON με ένα στοιχείο σε κάθε γραμμή, ώστε κάθε διόρθωση να φαίνεται καθαρά στο git. */
function format(v, indent = '') {
  if (!v || typeof v !== 'object' || isItem(v)) return JSON.stringify(v);
  const array = Array.isArray(v);
  const inner = indent + ' ';
  const rows = array ? v.map((x) => format(x, inner)) : Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${format(x, inner)}`);
  if (!rows.length) return array ? '[]' : '{}';
  if (array && v.every((x) => typeof x !== 'object')) return JSON.stringify(v);
  return `${array ? '[' : '{'}\n${rows.map((r) => inner + r).join(',\n')}\n${indent}${array ? ']' : '}'}`;
}

const byId = ([a], [b]) => a.localeCompare(b, 'en', { numeric: true });

export function saveAll({ books, days }) {
  for (const file of BOOK_FILES) {
    const rows = Object.entries(books[file]).sort(byId).map(([id, e]) => ` ${JSON.stringify(id)}: ${JSON.stringify(e)}`);
    writeFileSync(`${BOOKS_DIR}/${file}.json`, `{\n${rows.join(',\n')}\n}\n`);
  }
  const months = {};
  for (const iso of Object.keys(days).sort()) (months[iso.slice(0, 7)] ??= {})[iso] = days[iso];
  for (const [m, v] of Object.entries(months)) writeFileSync(`${DAYS_DIR}/${m}.json`, `${format(v)}\n`);
}
