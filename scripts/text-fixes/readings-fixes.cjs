// Το κείμενο των αναγνωσμάτων (Απόστολος, Ευαγγέλιο Όρθρου και Λειτουργίας) όπως στα βιβλία της Εκκλησίας της Ελλάδος:
// το αρχικό κείμενο έχει σε πολλά σημεία άλλη γραφή (π.χ. Ιωάν. 10:3 «καλεί» αντί «φωνεί», Ιωάν. 1:42 «Ιωνά» αντί «Ιωάννου»).
// Οι διορθώσεις (readings-fixes.json) βγήκαν λέξη προς λέξη από τις φυλλάδες users.uoa.gr/~nektar/fyllades/mousika/2026/
// (Όρθρος, Θεία και Εσπερινή Λειτουργία, πεδίο pdf), μόνο εκεί όπου τα δύο κείμενα στοιχίζονται και η διαφορά δεν είναι τυπογραφική.
// Κάθε διόρθωση: στην ημέρα date, στο ανάγνωσμα που αρχίζει με item, το from (μετά το before) γίνεται to (πολυτονικό
// του PDF, εδώ σε μονοτονικό)· at: η θέση στο αρχικό κείμενο, για κομμάτια που επαναλαμβάνονται·
// orig/fixed: αποτύπωμα του κειμένου πριν και μετά, ώστε να μην ξαναεφαρμόζεται. Χρήση: node scripts/text-fixes/readings-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { mono } = require('./mono.cjs');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));
const FIXES = JSON.parse(fs.readFileSync(path.join(__dirname, 'readings-fixes.json'), 'utf8'));

/** Τα κείμενα (Απόστολος, Ευαγγέλια) της ημέρας. */
function readings(day) {
  const lit = day.liturgy?.readings ?? [];
  const mat = (day.matins?.full ?? []).flatMap((p) => p.items);
  const full = (day.liturgy?.full ?? []).flatMap((p) => p.items);
  return [...lit, ...mat, ...full].filter((x) => (x.kind === 'read' || x.kind === 'say') && (x.text ?? '').length > 200);
}

/** Κεφαλαίο ή μικρό πρώτο γράμμα όπως στο κείμενο που αντικαθίσταται. */
function sameCase(to, from) {
  if (!to || !from) return to;
  const f = from[0];
  if (f === f.toLowerCase() && f !== f.toUpperCase()) return to[0].toLowerCase() + to.slice(1);
  if (f === f.toUpperCase() && f !== f.toLowerCase()) return to[0].toUpperCase() + to.slice(1);
  return to;
}

let applied = 0;
let already = 0;
const missing = [];
// ανά ανάγνωσμα, από το τέλος προς την αρχή, ώστε οι θέσεις να μένουν σωστές
const groups = new Map();
for (const f of FIXES) {
  const k = `${f.date}|${f.item}`;
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(f);
}
for (const fixes of groups.values()) {
  const { date, item } = fixes[0];
  const day = data.days[date];
  const hash = (t) => crypto.createHash('sha1').update(t).digest('hex').slice(0, 12);
  // και με το αποτύπωμα: μια διόρθωση μπορεί να αλλάζει και την αρχή
  const it = day && (readings(day).find((x) => [fixes[0].orig, fixes[0].fixed].includes(hash(x.text))) ?? readings(day).find((x) => x.text.startsWith(item)));
  if (!it) {
    missing.push(`${date}: ${item}`);
    continue;
  }
  if (hash(it.text) === fixes[0].fixed) {
    already += fixes.length;
    continue;
  }
  if (hash(it.text) !== fixes[0].orig) {
    missing.push(`${date}: άλλαξε το κείμενο: ${item}`);
    continue;
  }
  let s = it.text;
  const at = [];
  for (const f of fixes) {
    const to = sameCase(mono(f.to), f.from);
    // η εμφάνιση που είναι πιο κοντά στη θέση f.at (το ίδιο κομμάτι μπορεί να επαναλαμβάνεται, π.χ. Ματθ. 6)
    const near = (needle) => {
      let best = -1;
      for (let j = s.indexOf(needle); j >= 0; j = s.indexOf(needle, j + 1)) {
        if (best < 0 || Math.abs(j + f.before.length - f.at) < Math.abs(best + f.before.length - f.at)) best = j;
      }
      return best;
    };
    const i = near(f.before + f.from);
    if (i < 0 || Math.abs(i + f.before.length - f.at) > 200) {
      missing.push(`${date}: …${f.before}[${f.from}]`);
      continue;
    }
    at.push({ i: i + f.before.length, len: f.from.length, to });
  }
  for (const a of at.sort((x, y) => y.i - x.i)) {
    s = s.slice(0, a.i) + a.to + s.slice(a.i + a.len);
    applied++;
  }
  if (hash(s) !== fixes[0].fixed) throw new Error(`${date}: άλλο αποτέλεσμα: ${item}`);
  it.text = s;
}
console.log(`Αναγνώσματα: ${applied} διορθώσεις, ${already} ήδη, ${missing.length} δεν βρέθηκαν`);
for (const m of missing) console.log('  ', m);
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
