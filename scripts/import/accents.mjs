// Τόνοι που λείπουν από τις πηγές → src/data/imported/*.json (τρέχει ΤΕΛΕΥΤΑΙΟ, μετά από όλους τους importers).
//
// Μερικές εκδόσεις (κυρίως «σύγχρονης ορθογραφίας») τυπώνουν λέξεις χωρίς τόνο: «Ησαϊας», «Χριστε», «αϋλως».
// Δεν μαντεύουμε: για κάθε άτονη πολυσύλλαβη λέξη ψάχνουμε την ίδια λέξη ΜΕ τόνο μέσα στη δική μας βάση,
// και τη διορθώνουμε μόνο αν μία τονισμένη μορφή κυριαρχεί καθαρά. Τα εγκλιτικά («εστιν», «ποτε», «τινες»)
// τονίζονται κατά το μονοτονικό (κάθε πολυσύλλαβη λέξη παίρνει τόνο).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const DIR = 'src/data/imported';
const FILES = readdirSync(DIR).filter((f) => f.endsWith('.json'));

const ENCLITICS = {
  εστιν: 'εστίν', εστι: 'εστί', εστε: 'εστέ', εσμεν: 'εσμέν', ποτε: 'ποτέ',
  τινες: 'τινές', τινα: 'τινά', τινι: 'τινί', τινος: 'τινός', τινων: 'τινών', τινας: 'τινάς',
  φησιν: 'φησίν', φησι: 'φησί', φημι: 'φημί',
  // Μήνες (τίτλοι του Μηναίου, χωρίς τόνους στην πηγή).
  ιανουαριου: 'ιανουαρίου', φεβρουαριου: 'φεβρουαρίου', μαρτιου: 'μαρτίου', απριλιου: 'απριλίου', μαιου: 'μαΐου', μαϊου: 'μαΐου',
  ιουνιου: 'ιουνίου', ιουλιου: 'ιουλίου', αυγουστου: 'αυγούστου', σεπτεμβριου: 'σεπτεμβρίου', οκτωβριου: 'οκτωβρίου',
  νοεμβριου: 'νοεμβρίου', δεκεμβριου: 'δεκεμβρίου',
};

const ACCENT = /[άέήίόύώΆΈΉΊΌΎΏΐΰ]/;
const WORD = /[\p{Script=Greek}]+/gu;
/** Σύγκριση χωρίς τόνους και διαλυτικά, με πεζά. */
const bare = (w) => w.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ');
/** Πολυσύλλαβη (δίφθογγοι = μία συλλαβή). */
function syllables(w) {
  const s = bare(w).replace(/αι|ει|οι|ου|υι|αυ|ευ|ηυ/g, 'a');
  return (s.match(/[αεηιουωa]/g) ?? []).length;
}
const isCaps = (w) => w === w.toUpperCase();

// 1. Λεξικό από όλη τη βάση: bare → { τονισμένη μορφή (πεζά) → πλήθος }.
const data = Object.fromEntries(FILES.map((f) => [f, JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8'))]));
const dict = new Map();
const each = (o, fn) => {
  if (typeof o === 'string') return fn(o);
  if (Array.isArray(o)) return o.map((x) => each(x, fn));
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'url' ? v : each(v, fn)]));
  return o;
};
for (const f of FILES) each(data[f], (s) => {
  for (const w of s.match(WORD) ?? []) {
    if (!ACCENT.test(w) || isCaps(w)) continue;
    const b = bare(w);
    const m = dict.get(b) ?? new Map();
    const lw = w.toLowerCase();
    m.set(lw, (m.get(lw) ?? 0) + 1);
    dict.set(b, m);
  }
  return s;
});

/** Η κυρίαρχη τονισμένη μορφή, αν υπάρχει (≥ 2 εμφανίσεις και ≥ 90% των τονισμένων). */
function accented(b) {
  const m = dict.get(b);
  if (!m) return null;
  const all = [...m.entries()].sort((a, c) => c[1] - a[1]);
  const total = all.reduce((n, [, c]) => n + c, 0);
  const [best, n] = all[0];
  return n >= 2 && n / total >= 0.9 ? best : null;
}

/** Ίδια κεφαλαιοποίηση με την αρχική λέξη. */
function likeCase(orig, form) {
  return orig[0] === orig[0].toUpperCase() ? form[0].toUpperCase() + form.slice(1) : form;
}

// 1β. Λέξεις κομμένες από τη σελιδοποίηση της πηγής: «νεό- τητος» → «νεότητος», «εγέ νετο» → «εγένετο».
// Ενώνονται μόνο αν η ενωμένη λέξη υπάρχει στη βάση και ένα από τα κομμάτια δεν είναι λέξη.
const known = new Set();
for (const f of FILES) each(data[f], (s) => {
  for (const w of s.match(WORD) ?? []) known.add(bare(w));
  return s;
});
const counts = new Map();
for (const f of FILES) each(data[f], (s) => {
  for (const w of s.match(WORD) ?? []) counts.set(bare(w), (counts.get(bare(w)) ?? 0) + 1);
  return s;
});
const rare = (w) => (counts.get(bare(w)) ?? 0) <= 3;
/** Ίδιες λέξεις, ίδιοι τόνοι: τα κομμάτια που ενώθηκαν εφαρμόζονται και ως πλήθη. */
function joinBroken(s) {
  return s
    .replace(/([\p{Script=Greek}]+)- (\p{Ll}[\p{Script=Greek}]*)/gu, (m, a, b) => (known.has(bare(a + b)) ? a + b : m))
    .replace(/([\p{Script=Greek}]+) (\p{Ll}[\p{Script=Greek}]*)/gu, (m, a, b) =>
      rare(a) && rare(b) && (counts.get(bare(a + b)) ?? 0) >= 2 ? a + b : m,
    );
}

// 2. Διόρθωση.
const fixes = new Map();
for (const f of FILES) {
  const out = each(data[f], (s0) =>
    joinBroken(s0).replace(WORD, (w, off, str) => {
      if (ACCENT.test(w) || isCaps(w) || syllables(w) < 2) return w;
      const lw = w.toLowerCase();
      // Έγκλιση: αν η προηγούμενη λέξη πήρε δεύτερο τόνο («Άξιόν εστιν»), το εγκλιτικό μένει άτονο.
      const prev = /([\p{Script=Greek}]+)[^\p{Script=Greek}]*$/u.exec(str.slice(0, off))?.[1] ?? '';
      // (Και μετά από τονισμένο μονοσύλλαβο εγκλιτικό: «τούτό μού εστι».)
      const accents = (prev.match(/[άέήίόύώΆΈΉΊΌΎΏΐΰ]/g) ?? []).length;
      const encliticAfterAccent = ENCLITICS[lw] && (accents >= 2 || (accents === 1 && syllables(prev) === 1));
      if (encliticAfterAccent) return w;
      const to = ENCLITICS[lw] ?? accented(bare(w));
      if (!to) return w;
      const r = likeCase(w, to);
      fixes.set(`${w}→${r}`, (fixes.get(`${w}→${r}`) ?? 0) + 1);
      return r;
    }),
  );
  writeFileSync(`${DIR}/${f}`, JSON.stringify(out));
}
const total = [...fixes.values()].reduce((a, b) => a + b, 0);
console.log(`τόνοι: ${total} διορθώσεις σε ${fixes.size} μορφές`);
console.log([...fixes].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, n]) => `${k} (${n})`).join(', '));
