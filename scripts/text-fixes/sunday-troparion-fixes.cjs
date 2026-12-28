// Κυριακές στο texts.json:
//  1. Κυριακές σε πλάγιο ήχο ή βαρύ: μετά τη Δοξολογία «Ἀναστὰς ἐκ τοῦ μνήματος», όχι «Σήμερον σωτηρία» (α΄ ως δ΄ ήχος).
//     Δίπτυχα 2026, 27/12 («Ἀναστὰς ἐκ τοῦ μνήματος» ἢ «Σήμερον σωτηρία»)· έτσι και οι φυλλάδες των Κυριακών 2011–2023.
//  2. 27/12/2026: στο συναξάρι και οι στίχοι του Ιακώβου και του Δαυίδ (φυλλάδα της 27/12/2020).
//  3. 27/12/2026: το ειδικό αλληλουιάριο της Κυριακής μετά τη Χριστού Γέννηση (Δίπτυχα 2026· φυλλάδες 28/12/2014, 27/12/2020).
// Ξανατρέχει χωρίς διπλοεγγραφές. Χρήση: node scripts/text-fixes/sunday-troparion-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');

const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const RISEN =
  'Ἀναστὰς ἐκ τοῦ μνήματος, καὶ τὰ δεσμὰ διαρρήξας τοῦ ᾅδου, ἔλυσας τὸ κατάκριμα τοῦ θανάτου, Κύριε, πάντας ἐκ τῶν παγίδων τοῦ ἐχθροῦ ῥυσάμενος· ἐμφανίσας σεαυτὸν τοῖς Ἀποστόλοις σου, ἐξαπέστειλας αὐτοὺς ἐπὶ τὸ κήρυγμα, καὶ δι᾽ αὐτῶν τὴν εἰρήνην παρέσχες τῇ οἰκουμένῃ, μόνε πολυέλεε.';
const COUPLETS = [
  'Σὺ τέκτονος παῖς, ἀλλ᾽ ἀδελφὸς Κυρίου,',
  'Τοῦ πάντα τεκτήναντος ἐν λόγῳ μάκαρ.',
  'Ἐγὼ τί φήσω, μαρτυροῦντος Κυρίου·',
  '«Τὸν Δαυῒδ εὗρον, ὡς ἐμαυτοῦ καρδίαν»;',
];

const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));
for (const [day, d] of Object.entries(data.days)) {
  if (new Date(`${day}T12:00:00Z`).getUTCDay() !== 0) continue;
  const items = (d.matins?.full ?? []).flatMap((p) => p.items.map((x) => ({ section: p.section, x })));
  const hypakoe = items.find(({ x }) => /^Υπακοή\. Ήχος/.test(x.label ?? ''))?.x.label;
  if (!hypakoe || !/πλ\.|βαρύς/.test(hypakoe)) continue;
  for (const { section, x } of items) {
    if (section !== 'doxology' || !x.text?.normalize('NFC').startsWith('Σήμερον σωτηρία τῷ κόσμῳ')) continue;
    x.text = RISEN;
    console.log(day, hypakoe);
  }
}

const syn = data.days['2026-12-27'].matins.full.find((p) => p.section === 'synaxarion').items;
const last = syn.findIndex((x) => x.text?.normalize('NFC').startsWith('Ὡς ἐκλεγέντα φύλακα ταύτης'));
if (last < 0) throw new Error('Δε βρέθηκε ο στίχος του Ιωσήφ');
if (!syn[last + 1].stichoi) {
  syn.splice(last + 1, 0, ...COUPLETS.map((text) => ({ ...syn[last], text })));
  console.log('2026-12-27: στίχοι Ιακώβου και Δαυίδ');
}

const readings = data.days['2026-12-27'].liturgy.readings;
const al = readings.findIndex((x) => x.kind === 'refrain' && x.text.normalize('NFC').startsWith('Ἀλληλούϊα'));
if (al < 0) throw new Error('Δε βρέθηκε το «Αλληλούϊα» της Λειτουργίας');
if (readings[al - 1].kind !== 'heading') {
  readings.splice(
    al,
    1,
    { kind: 'heading', text: 'Αλληλουιάριον. Ήχος β΄. Ψαλμός 131', role: 'X', source: 'prokeimenon', book: 'Μηναίον' },
    { ...readings[al], source: 'menaion-verses' },
    { kind: 'verse', text: 'Μνήσθητι, Κύριε, τοῦ Δαυῒδ καὶ πάσης τῆς πρᾳότητος αὐτοῦ.', source: 'menaion-verses' },
    {
      kind: 'verse',
      text: 'Ὤμοσε Κύριος τῷ Δαυῒδ ἀλήθειαν καὶ οὐ μὴ ἀθετήσει αὐτήν· ἐκ καρποῦ τῆς κοιλίας σου θήσομαι ἐπὶ τοῦ θρόνου σου.',
      source: 'menaion-verses',
    },
  );
  console.log('2026-12-27: αλληλουιάριο');
}
if (process.argv.includes('--write')) fs.writeFileSync(TEXTS, JSON.stringify(data));
