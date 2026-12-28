// Στίχοι των αποστίχων (Εσπερινού και Αίνων) στο texts.json που ήταν κομμένοι: ολόκληροι, όπως στην ίδια θέση του Μηναίου.
// Σύγκριση όλων των ημερών με το Μηναίο, 26/12/2026.
// Χρήση: node scripts/text-fixes/menaion-verses-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));

const NATIVITY = [
  'Ἐκ γαστρὸς πρὸ ἑωσφόρου ἐγέννησά σε. Ὤμοσε Κύριος καὶ οὐ μεταμεληθήσεται.',
  'Ἐκ γαστρὸς πρὸ ἑωσφόρου ἐγέννησά σε. Ὤμοσε Κύριος καὶ οὐ μεταμεληθήσεται· Σὺ ἱερεὺς εἰς τὸν αἰῶνα κατὰ τὴν τάξιν Μελχισεδέκ.',
];
const SAINTS = [
  'Θαυμαστὸς ὁ Θεὸς ἐν τοῖς ἁγίοις αὐτοῦ.',
  'Θαυμαστὸς ὁ Θεὸς ἐν τοῖς ἁγίοις αὐτοῦ· ὁ Θεὸς Ἰσραήλ, αὐτὸς δώσει δύναμιν καὶ κραταίωσιν τῷ λαῷ αὐτοῦ· εὐλογητὸς ὁ Θεός.',
];
const SOUND = [
  'Εἰς πᾶσαν τὴν γῆν ἐξῆλθεν ὁ φθόγγος αὐτοῦ καὶ εἰς τὰ πέρατα τῆς οἰκουμένης τὰ ῥήματα αὐτοῦ.',
  'Εἰς πᾶσαν τὴν γῆν ἐξῆλθεν ὁ φθόγγος αὐτοῦ καὶ εἰς τὰ πέρατα τῆς οἰκουμένης τὰ ῥήματα αὐτοῦ· ἐν τῷ ἡλίῳ ἔθετο τὸ σκήνωμα αὐτοῦ.',
];

/** Ημέρα, ακολουθία, σελιδοδείκτης των αποστίχων, στίχος. */
const FIXES = [
  ['2026-11-03', 'vespers', 'aposticha', SAINTS],
  ['2026-11-11', 'vespers', 'aposticha', SAINTS],
  ['2026-12-17', 'vespers', 'aposticha', SAINTS],
  ['2026-12-26', 'vespers', 'aposticha', NATIVITY],
  ['2026-12-28', 'vespers', 'aposticha', NATIVITY],
  ['2026-12-28', 'matins', 'doxology', NATIVITY],
  ['2026-12-29', 'vespers', 'aposticha', NATIVITY],
  ['2026-12-29', 'matins', 'doxology', SAINTS],
  ['2026-12-30', 'vespers', 'aposticha', NATIVITY],
  ['2026-12-30', 'matins', 'doxology', NATIVITY],
  ['2026-12-31', 'vespers', 'aposticha', NATIVITY],
  ['2027-01-22', 'vespers', 'aposticha', SOUND],
  ['2027-01-22', 'matins', 'doxology', SAINTS],
];

let done = 0;
for (const [date, service, section, [from, to]] of FIXES) {
  const items = data.days[date][service].full.filter((p) => p.section === section).flatMap((p) => p.items);
  const text = (x) => x.text?.normalize('NFC');
  if (items.some((x) => x.kind === 'verse' && text(x) === to.normalize('NFC'))) continue;
  const hits = items.filter((x) => x.kind === 'verse' && text(x) === from.normalize('NFC'));
  if (hits.length !== 1) throw new Error(`${date} ${service}: ${hits.length} στίχοι αντί για 1`);
  hits[0].text = to;
  done++;
}
console.log('Στίχοι που συμπληρώθηκαν:', done);
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
