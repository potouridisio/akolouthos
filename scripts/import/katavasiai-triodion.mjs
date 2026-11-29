// Καταβασίες του Τριωδίου («Υγράν διοδεύσας», ήχος πλ. δ΄) → src/data/imported/katavasiai-triodion.json
// Ποιοι ειρμοί: όπως τους δίνει το ίδιο το Τριώδιο στον κανόνα του ήχου πλ. δ΄ (π.χ. Πέμπτη της Τυρινής):
// α΄ Υγράν διοδεύσας, γ΄ Ουρανίας αψίδος, δ΄ Εισακήκοα Κύριε, ε΄ Ίνα τι με απώσω, ς΄ Ιλάσθητί μοι Σωτήρ,
// ζ΄ Παίδες Εβραίων, η΄ Επταπλασίως κάμινον, θ΄ Εξέστη επί τούτω. Το πλήρες κείμενο από το Ειρμολόγιο
// (αναζήτηση με αρχή, ωδή και ήχο πλ. δ΄).
import { readFileSync, writeFileSync } from 'node:fs';
import { toMonotonic } from './monotonic.mjs';

const FILE = '.cache/azbyka/irmologij-i-samoglasny-na-grecheskom-jazyke_.html';
const OUT = 'src/data/imported/katavasiai-triodion.json';
const ODES = [
  [1, 'Ὑγρὰν διοδεύσας'],
  [3, 'Οὐρανίας ἁψῖδος'],
  [4, 'Εἰσακήκοα Κύριε'],
  [5, 'Ἵνα τί με ἀπώσω'],
  [6, 'Ἱλάσθητί μοι Σωτήρ'],
  [7, 'Παῖδες Ἑβραίων'],
  [8, 'Ἑπταπλασίως κάμινον'],
  [9, 'Ἐξέστη ἐπὶ τούτῳ'],
];
const LETTER = { 1: 'α', 3: 'γ', 4: 'δ', 5: 'ε', 6: 'ς', 7: 'ζ', 8: 'η', 9: 'θ' };
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'`]/g, '΄');

// Κάθε εγγραφή: «Αρχή, Εἱρμὸς α΄, Ἦχος πλ. δ΄» και μετά οι στίχοι του ειρμού έως την επόμενη εγγραφή.
const lines = readFileSync(FILE, 'utf8').replace(/<[^>]+>/g, '|').split('|').map((s) => s.replace(/&nbsp;/g, ' ').trim()).filter(Boolean);
const isEntry = (s) => /, (Εἱρμὸς|ἀπολυτίκιον|κοντάκιον|στιχηρόν|προσόμοιον|ἰδιόμελον)/i.test(s) || /, Ἦχος /.test(s);
const odes = {};
const missing = [];
for (const [n, incipit] of ODES) {
  const i = lines.findIndex((s) => fold(s).startsWith(fold(incipit)) && new RegExp(`ειρμος ${LETTER[n]}΄?, ηχος πλ\\. δ`).test(fold(s)));
  if (i < 0) {
    missing.push(n);
    continue;
  }
  const verse = [];
  for (let j = i + 1; j < lines.length && !isEntry(lines[j]); j++) verse.push(lines[j]);
  odes[n] = toMonotonic(verse.join(' ').replace(/\s+/g, ' ').trim());
}
writeFileSync(OUT, JSON.stringify({ source: { title: 'Ειρμολόγιο · ήχος πλ. δ΄ (καταβασίες του Τριωδίου)', url: 'https://azbyka.ru/otechnik/greek/irmologij-i-samoglasny-na-grecheskom-jazyke/' }, odes }));
console.log('ωδές:', Object.keys(odes).join(' '), '· λείπουν:', missing.join(' ') || '—');
for (const [n, t] of Object.entries(odes)) console.log(n, t.slice(0, 90));
