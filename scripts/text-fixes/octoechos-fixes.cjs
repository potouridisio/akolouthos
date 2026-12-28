// Ύμνοι της Παρακλητικής όπως στην ελληνική Παρακλητική, όπου το αρχικό κείμενο έχει άλλον (π.χ. ήχος β΄, Τρίτη πρωί: το
// θεοτοκίο «Σε μεγαλύνομεν… Χαίρε η ράβδος», όχι «Χαίρε η πύλη η κεκλεισμένη»). Κάθε διόρθωση: ο ύμνος που αρχίζει με
// from, αμέσως μετά (με «Δόξα… Και νυν…» ανάμεσα) τον ύμνο που αρχίζει με after.
// Χρήση: node scripts/text-fixes/octoechos-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');
const { mono } = require('./mono.cjs');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));
const FIXES = JSON.parse(fs.readFileSync(path.join(__dirname, 'octoechos-fixes.json'), 'utf8'));

let n = 0;
const visit = (items) => {
  items.forEach((x, i) => {
    if (x?.kind !== 'hymn') return;
    for (const f of FIXES) {
      if (!(x.text ?? '').startsWith(f.from)) continue;
      const prev = items.slice(0, i).reverse().find((y) => y?.kind === 'hymn');
      if (!(prev?.text ?? '').startsWith(f.after)) continue;
      x.text = mono(f.text).replace(/᾿/g, '᾽');
      n++;
    }
  });
};
const walk = (o) => {
  if (Array.isArray(o)) {
    if (o.some((x) => x?.kind === 'hymn')) visit(o);
    o.forEach(walk);
  } else if (o && typeof o === 'object') Object.values(o).forEach(walk);
};
walk(data.days);
console.log(`Παρακλητική: ${n}`);
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
