// Θεοτοκία των απολυτικίων ανά ήχο και ημέρα (Οκτώηχος, «Θεοτοκία εις έκαστον ήχον») → src/data/imported/theotokia.json
// Κλειδί ημέρας: η λειτουργική ημέρα (1 = Δευτέρα: «Τη Κυριακή εσπέρας και τη Δευτέρα πρωί» … 6 = Σάββατο).
// theosKyrios: μετά τα απολυτίκια στον Εσπερινό και στο «Θεός Κύριος»· endOrthros: στο τέλος του Όρθρου.
import { writeFileSync } from 'node:fs';
import { parsePage } from './parse-azbyka.mjs';
import { toMonotonic } from './monotonic.mjs';

const OUT = 'src/data/imported/theotokia.json';
const TONES = { 'Α': 1, 'Β': 2, 'Γ': 3, 'Δ': 4, 'ΠΛ. Α': 5, 'ΠΛ. Β': 6, 'ΒΑΡΥΝ': 7, 'ΒΑΡΥΣ': 7, 'ΠΛ. Δ': 8 };
const DAYS = [/ΚΥΡΙΑΚΗ ΕΣΠΕΡΑΣ/, /ΔΕΥΤΕΡΑ ΕΣΠΕΡΑΣ/, /ΤΡΙΤΗ ΕΣΠΕΡΑΣ/, /ΤΕΤΑΡΤΗ ΕΣΠΕΡΑΣ/, /ΠΕΜΠΤΗ ΕΣΠΕΡΑΣ/, /ΠΑΡΑΣΚΕΥΗ ΕΣΠΕΡΑΣ/];
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/΄|'|’/g, '').replace(/\s+/g, ' ').trim();

const items = parsePage('.cache/azbyka/okt-12.html');
const out = {};
let tone = 0;
let day = 0;
let slot = null;
for (const x of items) {
  const h = fold(x.kind === 'text' ? (x.red ?? '') : x.text);
  const t = /ΕΙΣ ΤΟΝ (.+?) ΗΧΟΝ/.exec(h);
  if (t && TONES[t[1].trim()]) {
    tone = TONES[t[1].trim()];
    out[tone] = {};
    continue;
  }
  const d = DAYS.findIndex((re) => re.test(h));
  if (d >= 0) {
    day = d + 1;
    out[tone][day] = {};
    continue;
  }
  if (/ΘΕΟΣ ΚΥΡΙΟΣ/.test(h)) {
    slot = 'theosKyrios';
    if (x.kind !== 'text' || x.red) continue;
  }
  if (/ΤΕΛΟΣ ΤΟΥ ΟΡΘΡΟΥ/.test(h)) {
    slot = 'endOrthros';
    if (x.kind !== 'text' || x.red) continue;
  }
  if (x.kind === 'text' && tone && day && slot && !out[tone][day][slot] && x.text.length > 40) {
    out[tone][day][slot] = toMonotonic(x.text);
  }
}
writeFileSync(OUT, JSON.stringify({ source: { title: 'Οκτώηχος · Θεοτοκία εις έκαστον ήχον', url: 'https://azbyka.ru/otechnik/greek/oktoih-na-grecheskom-jazyke-v-sovremennoj-orfografii/12' }, tones: out }));
for (const [t, ds] of Object.entries(out)) {
  console.log(`ήχος ${t}:`, Object.entries(ds).map(([d, v]) => `${d}${v.theosKyrios ? 'Θ' : '-'}${v.endOrthros ? 'Ο' : '-'}`).join(' '));
}
