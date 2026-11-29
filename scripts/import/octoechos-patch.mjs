// Συμπλήρωση της Οκτωήχου από την πολυτονική έκδοση (azbyka.ru, «Октоих на греческом языке»), μόνο όπου
// η έκδοση σε σύγχρονη ορθογραφία δεν έχει κείμενο: απόστιχα του Όρθρου (π.χ. Σάββατο α΄ και δ΄ ήχου,
// Τετάρτη γ΄ ήχου). Τρέχει μετά το octoechos.mjs και διορθώνει το src/data/imported/octoechos.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { parsePage } from './parse-azbyka.mjs';
import { toMonotonic, normalizeLabel as L } from './monotonic.mjs';

const OUT = 'src/data/imported/octoechos.json';
const DAYS = ['ΔΕΥΤΕΡΑ', 'ΤΡΙΤΗ', 'ΤΕΤΑΡΤΗ', 'ΠΕΜΠΤΗ', 'ΠΑΡΑΣΚΕΥΗ', 'ΣΑΒΒΑΤΟΝ'];
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const M = (s) => toMonotonic(s);

const data = JSON.parse(readFileSync(OUT, 'utf8'));
const report = [];
for (const [tone, t] of Object.entries(data.tones)) {
  const week = t.weekdays ?? t.weekday ?? t.days;
  const missing = Object.keys(week).filter((d) => !(week[d].orthros.aposticha ?? []).length);
  if (!missing.length) continue;
  const items = parsePage(`.cache/azbyka/oktpoly-${tone}.html`);
  for (const d of missing) {
    // Ενότητα της ημέρας: από «ΣΑΒΒΑΤΟΝ Α΄ ΗΧΟΣ» έως την επόμενη ημέρα.
    const name = DAYS[Number(d)];
    const start = items.findIndex((x) => x.text.length < 40 && fold((x.red ?? '') + ' ' + x.text).includes(name) && /ΗΧΟΣ/.test(fold(x.text + (x.red ?? ''))));
    if (start < 0) {
      report.push(`${tone}/${d}: δεν βρέθηκε η ημέρα`);
      continue;
    }
    let end = items.findIndex((x, i) => i > start && x.text.length < 40 && DAYS.some((n) => n !== name && fold(x.text).startsWith(n)) && /ΗΧΟΣ/.test(fold(x.text)));
    if (end < 0) end = items.length;
    const lit = items.findIndex((x, i) => i > start && i < end && /ΕΙΣ ΤΗΝ ΛΕΙΤΟΥΡΓΙΑΝ/.test(fold(x.kind === 'text' ? (x.red ?? x.text) : x.text)));
    const stop = lit > 0 ? lit : end;
    // Τα τελευταία απόστιχα πριν από τη Λειτουργία: του Όρθρου.
    let ap = -1;
    for (let i = start; i < stop; i++) {
      const h = fold(items[i].kind === 'text' ? (items[i].red ?? '') : items[i].text);
      if (/^ΑΠΟΣΤΙΧΑ|^ΕΙΣ ΤΟΝ ΣΤΙΧΟΝ/.test(h)) ap = i;
    }
    if (ap < 0) {
      report.push(`${tone}/${d}: χωρίς απόστιχα`);
      continue;
    }
    const hymns = [];
    let theotokion = null;
    let label = null;
    let verse = null;
    for (let i = ap + 1; i < stop; i++) {
      const x = items[i];
      const h = fold(x.kind === 'text' ? (x.red ?? '') : x.text);
      if (x.kind !== 'text') {
        if (/ΘΕΟΤΟΚΙΟΝ/.test(h)) {
          const k = items.findIndex((y, j) => j > i && j < stop && y.kind === 'text' && !y.red && y.text.length > 40);
          if (k > 0) theotokion = { text: M(items[k].text), label: L(M(x.text)) };
          break;
        }
        label = label ? `${label} · ${x.text}` : x.text;
        continue;
      }
      if (/^ΣΤΙΧ/.test(h)) {
        verse = M(x.text.trim());
        continue;
      }
      if (x.text.length > 40) {
        hymns.push({ text: M(x.text), ...(label ? { label: L(M(label)) } : {}), ...(verse ? { verse } : {}) });
        label = null;
        verse = null;
      }
    }
    if (hymns.length) {
      week[d].orthros.aposticha = hymns;
      if (theotokion && !week[d].orthros.apostichaTheotokion) week[d].orthros.apostichaTheotokion = theotokion.text;
      report.push(`${tone}/${d}: ${hymns.length} απόστιχα${theotokion ? ' + θεοτοκίο' : ''}`);
    }
  }
}
writeFileSync(OUT, JSON.stringify(data));
console.log(report.join('\n') || 'τίποτα για συμπλήρωση');
