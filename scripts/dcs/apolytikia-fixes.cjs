// Τα απολυτίκια όπως ψάλλονται στην Εκκλησία της Ελλάδος, όπου το DCS (GOA) δίνει το κοινό απολυτίκιο (π.χ. 8/12, ο Όσιος
// Παταπίος: «Θείας κλήσεως», ήχος γ΄, αντί του κοινού των Οσίων «Εν σοι Πάτερ»). Σε όλη την ημέρα (Εσπερινός, Όρθρος,
// Λειτουργία): το απολυτίκιο, και το θεοτοκίο που ακολουθεί («Δόξα… Και νυν…») στον ήχο του νέου απολυτικίου.
// Χρήση: node scripts/dcs/apolytikia-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');
const { mono } = require('./mono.cjs');

const WRITE = process.argv.includes('--write');
const DCS = path.join(__dirname, '../../src/data/imported/dcs.json');
const data = JSON.parse(fs.readFileSync(DCS, 'utf8'));
const FIXES = JSON.parse(fs.readFileSync(path.join(__dirname, 'apolytikia-fixes.json'), 'utf8'));

let n = 0;
for (const f of FIXES) {
  const text = mono(f.text).replace(/᾿/g, '᾽');
  const theo = mono(f.theotokion).replace(/᾿/g, '᾽');
  // Κάθε λίστα στοιχείων της ημέρας: το απολυτίκιο και (μετά το «Δόξα… Και νυν…») το θεοτοκίο του.
  const visit = (items) => {
    items.forEach((x, i) => {
      // (Και όπου έχει ήδη εφαρμοστεί: για να αλλάζει το θεοτοκίο.)
      if (x?.kind !== 'hymn' || !((x.text ?? '').startsWith(f.from) || (x.text ?? '').startsWith(text.slice(0, 30)))) return;
      Object.assign(x, { text, tone: f.tone, ...(f.melody ? { melody: f.melody } : {}) });
      n++;
      const next = items[i + 1]?.kind === 'glorybothnow' ? items[i + 2] : undefined;
      if (next?.kind === 'hymn' && /Θεοτοκίον/.test(next.label ?? '')) Object.assign(next, { text: theo, tone: f.tone });
    });
  };
  const walk = (o) => {
    if (Array.isArray(o)) {
      if (o.some((x) => x?.kind === 'hymn')) visit(o);
      o.forEach(walk);
    } else if (o && typeof o === 'object') Object.values(o).forEach(walk);
  };
  walk(data.days[f.date]);
}
console.log(`Απολυτίκια: ${n}`);
if (WRITE) fs.writeFileSync(DCS, JSON.stringify(data));
