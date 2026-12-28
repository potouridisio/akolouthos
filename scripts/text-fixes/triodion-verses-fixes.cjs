// Στίχοι Εσπερινού και Όρθρου στο texts.json που διέφεραν από το Τριώδιο και το Πεντηκοστάριο: όπως στην ίδια θέση του βιβλίου.
// Οι στίχοι των προκειμένων του Όρθρου διορθώνονται σε όλες τις Κυριακές του ίδιου ήχου.
// Σύγκριση όλων των ημερών με τα δύο βιβλία, 26/12/2026.
// Χρήση: node scripts/text-fixes/triodion-verses-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const PSALTER = path.join(__dirname, '../../src/data/books/psalter.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));

// Προκείμενα του Όρθρου: β΄, δ΄ και πλ. β΄ ήχος.
const TONE_2 = [
  'Κύριε ὁ Θεός μου, ἐπὶ σοὶ ἤλπισα.',
  'Κύριε ὁ Θεός μου, ἐπὶ σοὶ ἤλπισα· σῶσόν με ἐκ πάντων τῶν διωκόντων με καὶ ῥῦσαί με.',
];
const TONE_4 = [
  'Ὁ Θεός, ἐν τοῖς ὠσὶν ἡμῶν ἠκούσαμεν.',
  'Ὁ Θεός, ἐν τοῖς ὠσὶν ἡμῶν ἠκούσαμεν, καὶ οἱ πατέρες ἡμῶν ἀνήγγειλαν ἡμῖν ἔργον, ὃ εἰργάσω ἐν ταῖς ἡμέραις αὐτῶν, ἐν ἡμέραις ἀρχαίαις.',
];
const TONE_6 = [
  'Ὁ ποιμαίνων τὸν Ἰσραήλ, πρόσχες.',
  'Ὁ ποιμαίνων τὸν Ἰσραήλ, πρόσχες, ὁ ὁδηγῶν ὡσεὶ πρόβατα τὸν Ἰωσήφ.',
];
// Μεγάλα προκείμενα.
const WINGS = ['Σκεπασθήσομαι ἐν σκέπει τῶν πτερύγων σου.', 'Σκεπασθήσομαι ἐν τῇ σκέπῃ τῶν πτερύγων σου.'];
const HELPER = ['Ο Θεός μου βοηθός μου, ἐλπιῶ ἐπ᾽ αὐτόν.', 'Ὁ Θεός μου βοηθός μου, καὶ ἐλπιῶ ἐπ᾽ αὐτόν.'];
// Απόστιχα.
const THOMAS_1 = [
  'Εἰς πᾶσαν τὴν γῆν ἐξῆλθεν ὁ φθόγγος αὐτοῦ καὶ εἰς τὰ πέρατα τῆς οἰκουμένης τὰ ῥήματα αὐτοῦ.',
  'Ἐπαίνει, Ἱερουσαλήμ, τὸν Κύριον, αἴνει τὸν Θεόν σου, Σιών.',
];
const THOMAS_2 = [
  'Οἱ οὐρανοὶ διηγοῦνται δόξαν Θεοῦ, ποίησιν δὲ χειρῶν αὐτοῦ ἀναγγέλλει τὸ στερέωμα.',
  'Ὅτι ἐνίσχυσε τοὺς μοχλοὺς τῶν πυλῶν σου, εὐλόγησε τοὺς υἱούς σου ἐν σοί.',
];
const SAMARITAN = [
  'Ἔντεινε καὶ κατευοδοῦ καὶ βασίλευε ἕνεκεν ἀληθείας καὶ χρηστότητος.',
  'Ἔντεινον καὶ κατευοδοῦ καὶ βασίλευε ἕνεκεν ἀληθείας καὶ πρᾳότητος καὶ δικαιοσύνης.',
];
const FATHERS_1 = [
  'Εὐλογητὸς εἶ Κύριε ὁ Θεὸς τῶν πατέρων ἡμῶν, καὶ αἰνετὸν καὶ δεδοξασμένον τὸ ὄνομά σου εἰς τοὺς αἰῶνας.',
  'Πάντα τὰ ἔθνη κροτήσατε χεῖρας, ἀλαλάξατε τῷ Θεῷ ἐν φωνῇ ἀγαλλιάσεως.',
];
const FATHERS_2 = [
  'Συναγάγετε αὐτῷ τοὺς ὁσίους αὐτοῦ, τοὺς διατιθεμένους τὴν διαθήκην αὐτοῦ ἐπὶ θυσίαις.',
  'Ἀνέβη ὁ Θεὸς ἐν ἀλαλαγμῷ, Κύριος ἐν φωνῇ σάλπιγγος.',
];
// Ψυχοσάββατο της Πεντηκοστής: πρώτα ο δεύτερος στίχος, γιατί ο πρώτος παίρνει το κείμενο που είχε εκείνος.
const SOULS_2 = ['Θαυμαστὸς ὁ Θεὸς ἐν τοῖς ἁγίοις αὐτοῦ.', 'Αἱ ψυχαὶ αὐτῶν ἐν ἀγαθοῖς αὐλισθήσονται.'];
const SOULS_1 = ['Αἱ ψυχαὶ αὐτῶν ἐν ἀγαθοῖς αὐλισθήσονται.', 'Μακάριοι οὓς ἐξελέξω καὶ προσελάβου, Κύριε.'];

const each = (dates, service, section, ...verses) => dates.flatMap((d) => verses.map((v) => [d, service, section, v]));
/** Ημέρα, ακολουθία, σελιδοδείκτης, στίχος. */
const FIXES = [
  ...each(['2026-12-06', '2027-01-31', '2027-03-28', '2027-05-16'], 'matins', 'anavathmoi', TONE_2),
  ...each(['2026-12-20', '2027-02-14', '2027-04-11', '2027-05-30'], 'matins', 'anavathmoi', TONE_4),
  ...each(['2026-11-08', '2027-01-03', '2027-02-28', '2027-06-13'], 'matins', 'anavathmoi', TONE_6),
  ...each(['2027-03-22', '2027-04-05', '2027-04-19', '2027-05-08'], 'vespers', 'prokeimenon', WINGS),
  ...each(['2027-05-07'], 'vespers', 'prokeimenon', HELPER),
  ...each(['2027-05-11', '2027-05-12', '2027-05-13', '2027-05-14'], 'matins', 'doxology', THOMAS_1, THOMAS_2),
  ...each(['2027-06-03', '2027-06-04', '2027-06-05'], 'matins', 'doxology', SAMARITAN),
  ...each(['2027-06-14'], 'vespers', 'aposticha', FATHERS_1, FATHERS_2),
];

const nfc = (s) => s?.normalize('NFC');
let done = 0;
/** Αλλάζει τον ένα στίχο `from` της λίστας· αν έχει ήδη αλλάξει, τίποτα. */
function fix(items, [from, to], where) {
  const hits = items.filter((x) => x.kind === 'verse' && nfc(x.text) === nfc(from));
  if (!hits.length && items.some((x) => x.kind === 'verse' && nfc(x.text) === nfc(to))) return;
  if (hits.length !== 1) throw new Error(`${where}: ${hits.length} στίχοι αντί για 1`);
  hits[0].text = to;
  done++;
}
const itemsOf = (date, service, section) => data.days[date][service].full.filter((p) => p.section === section).flatMap((p) => p.items);

for (const [date, service, section, verse] of FIXES) {
  fix(itemsOf(date, service, section), verse, `${date} ${service}`);
  // Ο Εσπερινός κρατά απόστιχα και προκείμενο και σε δικά τους πεδία.
  const own = service === 'vespers' && data.days[date].vespers[section === 'aposticha' ? 'aposticha' : 'prokeimenon'];
  if (Array.isArray(own) && own.some((x) => nfc(x.text) === nfc(verse[0]))) fix(own, verse, `${date} πεδίο`);
}
const souls = itemsOf('2027-06-19', 'matins', 'doxology');
if (souls.some((x) => nfc(x.text) === nfc(SOULS_2[0]))) {
  fix(souls, SOULS_1, '2027-06-19');
  fix(souls, SOULS_2, '2027-06-19');
}
console.log('Στίχοι που διορθώθηκαν:', done);

// Ορθογραφικά του Ψαλτηρίου που είχαν περάσει και στους στίχους.
const TYPOS = [
  ['εἱσήκουσάς', 'εἰσήκουσάς'],
  ['ἐν σκέπει τῶν πτερύγων', 'ἐν τῇ σκέπῃ τῶν πτερύγων'],
  ['Ο Θεός μου βοηθός μου', 'Ὁ Θεός μου βοηθός μου'],
];
const spell = (json, name) =>
  TYPOS.reduce((s, [from, to]) => {
    const n = s.split(from).length - 1;
    if (n) console.log(`${name}: «${from}» → «${to}»`, n);
    return s.split(from).join(to);
  }, json);
const fixed = spell(JSON.stringify(data), 'texts');
const before = fs.readFileSync(PSALTER, 'utf8');
const psalter = spell(before, 'psalter');
if (WRITE) {
  fs.writeFileSync(TEXTS, fixed);
  if (psalter !== before) fs.writeFileSync(PSALTER, psalter);
}
