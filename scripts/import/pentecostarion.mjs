// Εισαγωγή του Πεντηκοσταρίου (azbyka.ru, πολυτονικό → μονοτονικό) → src/data/imported/pentecostarion.json
// Διαβάζει μόνο τα αποθηκευμένα .cache/azbyka/pent-N.html. Κλειδί: απόσταση από το Πάσχα (λειτουργική ημέρα).
import { writeFileSync, mkdirSync } from 'node:fs';
import { parsePage } from './parse-azbyka.mjs';
import { parseDay, summary } from './day.mjs';
import { toMonotonic } from './monotonic.mjs';

const CACHE = '.cache/azbyka';
const OUT = 'src/data/imported/pentecostarion.json';
const PAGES = 10;
const DAY_INDEX = { ΔΕΥΤΕΡΑ: 1, ΤΡΙΤΗ: 2, ΤΕΤΑΡΤΗ: 3, ΠΕΜΠΤΗ: 4, ΠΑΡΑΣΚΕΥΗ: 5, ΣΑΒΒΑΤΩ: 6 };
/** Ημέρα σε κεφαλαία επικεφαλίδα, στην αρχή ή μετά από «ΤΗ/ΤΩ» (π.χ. «Η ΑΝΑΛΗΨΙΣ… ΤΗ ΠΕΜΠΤΗ ΤΗΣ ς΄ ΕΒΔΟΜΑΔΟΣ»). */
const DAY_RE = /(?:^|Τ[ΗΩ] )(ΔΕΥΤΕΡΑ|ΤΡΙΤΗ|ΤΕΤΑΡΤΗ|ΠΕΜΠΤΗ|ΠΑΡΑΣΚΕΥΗ|ΣΑΒΒΑΤΩ)(?![Α-Ω])/;

/** Η πηγή είναι πολυτονική: μετατροπή πριν από την ανάλυση, ώστε να ταιριάζουν οι ίδιοι κανόνες. */
function monoItems(items) {
  return items.map((x) => ({ ...x, text: toMonotonic(x.text), ...(x.red ? { red: toMonotonic(x.red) } : {}) }));
}

/** Κυριακή κάθε σελίδας: 1 → Πάσχα (0), 2 → Διακαινήσιμος (Δευτέρα = +1), n ≥ 3 → 7·(n−2). */
const sundayOffset = (page) => (page <= 2 ? 0 : 7 * (page - 2));

const days = {};
for (let page = 1; page <= PAGES; page++) {
  const items = monoItems(parsePage(`${CACHE}/pent-${page}.html`));
  const heads = [];
  items.forEach((x, i) => {
    // Η επικεφαλίδα ημέρας είναι είτε κόκκινη γραμμή είτε σύντομο κείμενο σε κεφαλαία.
    const raw = x.kind === 'red' ? x.text : x.kind === 'text' && !x.red && x.text.length < 130 ? x.text : '';
    // Κεφαλαία επικεφαλίδα: χωρίς πεζά γράμματα, εκτός από το «ς» της αρίθμησης («ς΄ ΕΒΔΟΜΑΔΟΣ»).
    const t = raw && !/[α-ρσ-ωάέήίόύώ]/.test(raw) ? raw : '';
    const m = DAY_RE.exec(t);
    // «ΤΗ ΔΕΥΤΕΡΑ ΓΕΩ…» = εναλλακτική όταν πέφτει ο Άγιος Γεώργιος: χωριστή ημέρα με κλειδί «1-george».
    if (m) heads.push({ i, day: DAY_INDEX[m[1]], title: t, alt: /ΓΕΩ/.test(t) });
  });
  // «Αποδίδοται η … εορτή» χωρίς επικεφαλίδα ημέρας (π.χ. Παρασκευή της Ζ΄ εβδομάδος, απόδοση της Αναλήψεως):
  // αρχίζει η επόμενη ημέρα.
  items.forEach((x, i) => {
    if (x.kind !== 'text' || x.red || !/^Αποδίδοται /.test(x.text)) return;
    const prev = heads.filter((h) => h.i < i).at(-1);
    if (prev && !heads.some((h) => h.day === prev.day + 1 && !h.alt)) heads.push({ i, day: prev.day + 1, title: x.text.trim() });
  });
  heads.sort((a, b) => a.i - b.i);
  const firstDay = heads[0]?.i ?? items.length;
  const base = sundayOffset(page);
  if (page !== 2) {
    // Η Κυριακή: από την αρχή της σελίδας έως την πρώτη καθημερινή.
    const sunday = items.slice(0, firstDay);
    days[base] = { title: toMonotonic(page === 1 ? 'Κυριακή του Πάσχα' : `Κυριακή (Πάσχα +${base})`), page, ...parseDay(sunday, page === 1 ? 'ΟΡΘΡΟΝ' : 'ΜΙΚΡΩ ΕΣΠΕΡΙΝΩ') };
  }
  heads.forEach((h, k) => {
    const end = heads.slice(k + 1).find((x) => x.i > h.i)?.i ?? items.length;
    const chunk = items.slice(h.i + 1, end);
    days[h.alt ? `${base + h.day}-george` : base + h.day] = { title: h.title, page, ...parseDay(chunk, 'ΕΣΠΕΡΙΝΩ') };
  });
}

// Κατηχητικός λόγος του Ιωάννου του Χρυσοστόμου (Όρθρος του Πάσχα, σελίδα 1).
{
  const items = monoItems(parsePage(`${CACHE}/pent-1.html`));
  const cat = items.find((x) => x.kind === 'text' && /^Ει τις ευσεβής και φιλόθεος/.test(x.text));
  if (cat && days[0]) days[0].orthros = { ...(days[0].orthros ?? {}), catechetical: cat.text };
}

mkdirSync('src/data/imported', { recursive: true });
writeFileSync(
  OUT,
  JSON.stringify({
    source: {
      title: 'Πεντηκοστάριο (πολυτονική έκδοση, σε μονοτονικό)',
      url: 'https://azbyka.ru/otechnik/greek/tsvetnaja-triod-na-grecheskom-jazyke/',
      retrieved: new Date().toISOString().slice(0, 10),
    },
    days,
  }),
);
for (const off of Object.keys(days).sort((a, b) => parseFloat(a) - parseFloat(b))) {
  console.log(String(off).padStart(3), summary(days[off]), '|', days[off].title.slice(0, 45));
}
