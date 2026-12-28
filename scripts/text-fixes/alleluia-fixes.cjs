// Το αλληλουιάριο της Θείας Λειτουργίας με τους στίχους του, και το προκείμενο με τον στίχο του ολόκληρα, από τις φυλλάδες
// (alleluia-fixes.json, βγαίνει με το scripts/text-fixes/alleluia.py). Το αρχικό κείμενο έχει μόνο «Αλληλούϊα. Αλληλούϊα. Αλληλούϊα.»
// μετά τον Απόστολο· εδώ γίνεται κάρτα όπως το προκείμενο: «Αλληλουιάριον. Ήχος …», το «Αλληλούϊα» και οι στίχοι.
// Χρήση: node scripts/text-fixes/alleluia-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');
const { mono: toMono } = require('./mono.cjs');

/** Μονοτονικό, με την απόστροφο του αρχικού κειμένου (᾽). */
const mono = (s) => toMono(s).replace(/᾿/g, '᾽');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));
const FIXES = JSON.parse(fs.readFileSync(path.join(__dirname, 'alleluia-fixes.json'), 'utf8'));
const ALLELUIA = 'Αλληλούϊα. Αλληλούϊα. Αλληλούϊα.';

let al = 0;
let vs = 0;
let rf = 0;
for (const [date, fix] of Object.entries(FIXES)) {
  const rd = data.days[date]?.liturgy?.readings;
  if (!rd) continue;
  if (fix.refrain) {
    const v = rd.find((x) => x.kind === 'refrain' && x.text === fix.refrain.start);
    if (v) (v.text = mono(fix.refrain.text)), rf++;
  }
  if (fix.verse) {
    const v = rd.find((x) => x.kind === 'verse' && x.text === fix.verse.start);
    if (v) (v.text = mono(fix.verse.text)), vs++;
  }
  if (fix.alleluia) {
    const i = rd.findIndex((x) => x.kind === 'refrain' && x.text === ALLELUIA);
    if (i < 0 || rd[i - 1]?.src === 'prokeimenon') continue; // (ήδη)
    const tone = mono(`Ήχος ${fix.alleluia.tone}`).replace(/´/g, '΄');
    rd.splice(
      i,
      1,
      { kind: 'heading', text: `Αλληλουιάριον. ${tone}`, role: 'X', src: 'prokeimenon' },
      { kind: 'refrain', text: ALLELUIA, role: 'X', src: 'liturgical.verses' },
      ...fix.alleluia.verses.map((t) => ({ kind: 'verse', text: mono(t), src: 'liturgical.verses' })),
    );
    al++;
  }
}
console.log(`Αλληλουιάρια: ${al}, στίχοι προκειμένων: ${vs}, προκείμενα: ${rf}`);
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
