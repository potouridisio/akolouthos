// Παράρτημα της Οκτωήχου → src/data/imported/octoechos-appendix.json
//   photagogika[ήχος 1…8]: Φωταγωγικά κατ' ήχον («εκ τρίτου ψαλλόμενα», π.χ. στις καθημερινές της Τεσσαρακοστής)
//   exaposteilaria[ημέρα 1…6]: εξαποστειλάριο «της όλης εβδομάδος» με το θεοτοκίο του (Δευτέρα των Ασωμάτων κ.λπ.)
import { writeFileSync } from 'node:fs';
import { parsePage } from './parse-azbyka.mjs';
import { toMonotonic } from './monotonic.mjs';

const OUT = 'src/data/imported/octoechos-appendix.json';
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/΄|'|’/g, '').replace(/\s+/g, ' ').trim();
const TONES = { 'Α': 1, 'Β': 2, 'Γ': 3, 'Δ': 4, 'ΠΛ. Α': 5, 'ΠΛ. Β': 6, 'ΒΑΡΥΣ': 7, 'ΠΛ. Δ': 8 };
const DAYS = { 'ΤΗ ΔΕΥΤΕΡΑ': 1, 'ΤΗ ΤΡΙΤΗ': 2, 'ΤΗ ΤΕΤΑΡΤΗ': 3, 'ΤΗ ΠΕΜΠΤΗ': 4, 'ΤΗ ΠΑΡΑΣΚΕΥΗ': 5, 'ΤΩ ΣΑΒΒΑΤΩ': 6 };

// Φωταγωγικά
const photagogika = {};
let tone = 0;
for (const x of parsePage('.cache/azbyka/okt-10.html')) {
  const h = fold(x.kind === 'text' ? (x.red ?? '') : x.text);
  const t = /^ΗΧΟΣ (.+)$/.exec(h);
  if (t && TONES[t[1]]) {
    tone = TONES[t[1]];
    continue;
  }
  if (tone && x.kind === 'text' && !x.red && !photagogika[tone] && x.text.length > 40) photagogika[tone] = toMonotonic(x.text);
}

// Εξαποστειλάρια της εβδομάδος
const exaposteilaria = {};
let day = 0;
let label = '';
for (const x of parsePage('.cache/azbyka/okt-11.html')) {
  const head = x.kind === 'text' ? (x.red ?? '') : x.text;
  const h = fold(head);
  if (DAYS[h]) {
    day = DAYS[h];
    exaposteilaria[day] = {};
    label = '';
    continue;
  }
  if (!day) continue;
  if (x.kind !== 'text' || (x.red && x.text.length < 45)) {
    label = toMonotonic(`${head} ${x.kind === 'text' ? x.text : ''}`.trim());
    continue;
  }
  if (x.text.length < 40) continue;
  const L = fold(label);
  const slot = /ΘΕΟΤΟΚΙΟΝ/.test(L) && exaposteilaria[day].text ? 'theotokion' : /ΝΕΚΡΩΣΙΜΟΝ/.test(L) ? 'text2' : 'text';
  if (!exaposteilaria[day][slot]) {
    exaposteilaria[day][slot] = toMonotonic(x.text);
    exaposteilaria[day][`${slot}Label`] = label;
  }
  label = '';
}

writeFileSync(
  OUT,
  JSON.stringify({
    source: { title: 'Οκτώηχος · Φωταγωγικά κατ᾽ ήχον, Εξαποστειλάρια της εβδομάδος', url: 'https://azbyka.ru/otechnik/greek/oktoih-na-grecheskom-jazyke-v-sovremennoj-orfografii/' },
    photagogika,
    exaposteilaria,
  }),
);
console.log('φωταγωγικά:', Object.keys(photagogika).join(' '));
console.log('εξαποστειλάρια:', Object.entries(exaposteilaria).map(([d, e]) => `${d}${e.text ? 'Ε' : '-'}${e.theotokion ? 'Θ' : '-'} (${e.theotokionLabel ?? ''})`).join(' | '));
