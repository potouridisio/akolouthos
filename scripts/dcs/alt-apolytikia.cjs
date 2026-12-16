// Απολυτίκιο δεύτερου Αγίου της ημέρας ως επιλογή στον Εσπερινό, όπου το Μηναίο έχει ακολουθία μόνο του πρώτου
// (προεπιλογή: του Μηναίου). Αλλάζουν μόνο το απολυτίκιο και το θεοτοκίο του· όλα τα άλλα μένουν ίδια.
//  - 16/12, Άγιος Μόδεστος: «Θείων ἔργων σου» (saint.gr/13277), όπως ψάλθηκε σε ενορία (15/12/2026 εσπέρας)· θεοτοκίο
//    από τον πίνακα της Οκτωήχου (ήχος γ΄, Τρίτη εσπέρας). Όχι του Ιερομάρτυρος Μοδέστου της 18/12.
// Χρήση: node scripts/dcs/alt-apolytikia.cjs [--write]
const fs = require('fs');
const path = require('path');

const DCS = path.join(__dirname, '../../src/data/imported/dcs.json');
const data = JSON.parse(fs.readFileSync(DCS, 'utf8'));

const ALTS = [
  {
    date: '2026-12-16',
    title: 'Απολυτίκιο του Αγίου Μοδέστου',
    labels: { menaion: 'Προφήτου Αγγαίου', panegyric: 'Αγίου Μοδέστου' },
    keywords: [['μοδεστ']],
    label: 'Απολυτίκιον. Του Αγίου Μοδέστου',
    tone: 'γ΄',
    melody: 'Θείας πίστεως',
    text: 'Θείων ἔργων σου, τῇ ἐπιδείξει, πᾶσαν εὔφρανας, Σιὼν τὴν θείαν, τῶν Ἀποστόλων πλουτήσας τὴν ἔλλαμψιν, καὶ τῷ Σωτῆρι ὁσίως ἱερεύσας, ἱεραρχίᾳ καὶ βίου λαμπρότητι. Πάτερ Μόδεστε, Χριστὸν τὸν Θεὸν ἱκέτευε, δωρήσασθαι ἡμῖν τὸ μέγα ἔλεος.',
    theotokion:
      'Ῥάβδον δυνάμεως κεκτημένοι, τὸν Σταυρὸν τοῦ Υἱοῦ σου Θεοτόκε, ἐν αὐτῷ καταβάλλομεν, τῶν ἐχθρῶν τὰ φρυάγματα, οἱ πόθῳ σε ἀπαύστως μεγαλύνοντες.',
  },
];

for (const a of ALTS) {
  const v = data.days[a.date].vespers;
  const full = JSON.parse(JSON.stringify(v.full));
  const items = full.find((p) => p.bk === '09').items;
  const i = items.findIndex((x) => x.kind === 'hymn');
  if (items[i + 1]?.kind !== 'glorybothnow' || items[i + 2]?.label !== 'Θεοτοκίον') throw new Error(`${a.date}: απολυτίκια`);
  items[i] = { kind: 'hymn', text: a.text, label: a.label, tone: a.tone, melody: a.melody, book: 'Μηναίον', role: 'X' };
  Object.assign(items[i + 2], { text: a.theotokion, tone: a.tone });
  v.panegyric = { title: a.title, labels: a.labels, keywords: a.keywords, full };
  console.log(a.date, a.title);
}
if (process.argv.includes('--write')) fs.writeFileSync(DCS, JSON.stringify(data));
