// Τα απολυτίκια όπως ψάλλονται στην Εκκλησία της Ελλάδος, όπου το αρχικό κείμενο δίνει το κοινό απολυτίκιο (π.χ. 8/12, ο Όσιος
// Παταπίος: «Θείας κλήσεως», ήχος γ΄, αντί του κοινού των Οσίων «Εν σοι Πάτερ»). Σε όλη την ημέρα (Εσπερινός, Όρθρος,
// Λειτουργία): το απολυτίκιο, και το θεοτοκίο που ακολουθεί («Δόξα… Και νυν…») στον ήχο του νέου απολυτικίου.
// Χρήση: node scripts/text-fixes/apolytikia-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));
const FIXES = JSON.parse(fs.readFileSync(path.join(__dirname, 'apolytikia-fixes.json'), 'utf8'));

let n = 0;
for (const f of FIXES) {
  const text = f.text.replace(/᾿/g, '᾽');  // πολυτονικά, όπως όλα τα λειτουργικά κείμενα
  // Θεοτοκία από τον πίνακα της Οκτωήχου (ήχος, ημέρα, θέση): στον Εσπερινό και στο «Θεὸς Κύριος» το `theotokion`,
  // στο τέλος του Όρθρου το `theotokionEnd`.
  const theo = f.theotokion.replace(/᾿/g, '᾽');
  const theoEnd = (f.theotokionEnd ?? f.theotokion).replace(/᾿/g, '᾽');
  // Κάθε λίστα στοιχείων της ημέρας: το απολυτίκιο και (μετά το «Δόξα… Και νυν…») το θεοτοκίο του.
  const visit = (items, svc) => {
    items.forEach((x, i) => {
      // (Και όπου έχει ήδη εφαρμοστεί: για να αλλάζει το θεοτοκίο.)
      if (x?.kind !== 'hymn' || !((x.text ?? '').startsWith(f.from) || (x.text ?? '').startsWith(text.slice(0, 30)))) return;
      Object.assign(x, { text, tone: f.tone, ...(f.melody ? { melody: f.melody } : {}), ...(f.book ? { book: f.book } : {}) });
      // (Η ετικέτα μόνο όπου δεν είναι η πρώτη «Απολυτίκιον. …»: π.χ. «Του Προδρόμου» → «Των Αγίων».)
      if (f.setLabel && !/^(Απολυτίκιον|Το αυτό)/.test(x.label ?? '')) x.label = f.setLabel;
      n++;
      // («Δόξα… Και νυν…» μαζί, ή χωριστά στον Όρθρο: «Δόξα· Το αυτό· Και νυν· Θεοτοκίον».)
      const sep = items[i + 1]?.kind;
      const next = ['glorybothnow', 'bothnow'].includes(sep) ? items[i + 2] : undefined;
      // (Στον Όρθρο: το τέλος είναι κάθε σημείο εκτός από το «Θεὸς Κύριος».)
      const end = svc === 'matins' && !items.some((y) => y?.kind === 'refrain' && /^Θε[οὸ]ς Κύριος/.test(y.text ?? ''));
      if (next?.kind === 'hymn' && /Θεοτοκίον/.test(next.label ?? '')) Object.assign(next, { text: end ? theoEnd : theo, tone: f.tone });
    });
  };
  const walk = (o, svc) => {
    if (Array.isArray(o)) {
      if (o.some((x) => x?.kind === 'hymn')) visit(o, svc);
      o.forEach((x) => walk(x, svc));
    } else if (o && typeof o === 'object') Object.values(o).forEach((x) => walk(x, svc));
  };
  for (const [svc, o] of Object.entries(data.days[f.date] ?? {})) walk(o, svc);
}
console.log(`Απολυτίκια: ${n}`);
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
