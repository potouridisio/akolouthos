// Απολυτίκιο δεύτερου Αγίου της ημέρας ως επιλογή στον Εσπερινό (προεπιλογή: όπως το Μηναίο ή το Πεντηκοστάριο).
// Αλλάζουν μόνο τα απολυτίκια· όλα τα άλλα μένουν ίδια. Μόνο όπου το Τυπικό δίνει στον Άγιο ακολουθία «ἐξ ἰδιαιτέρας
// φυλλάδος» (ή τη δέχεται σε τοπική εορτή) και το κείμενο υπάρχει σε ελληνική φυλλάδα:
//  - 16/12, Άγιος Μόδεστος: «Θείων ἔργων σου» (saint.gr/13277), όπως ψάλθηκε σε ενορία (15/12/2026 εσπέρας)· θεοτοκίο
//    από τον πίνακα της Οκτωήχου (ήχος γ΄, Τρίτη εσπέρας). Όχι του Ιερομάρτυρος Μοδέστου της 18/12.
//  - 19/2, Αγία Φιλοθέη: «ψάλλεται ἐκ τῆς ἰδιαιτέρας φυλλάδος αὐτῆς». Κείμενο και θεοτοκίο: glt Feb/19b, uoa 19/2/2017, 2023.
//  - 27/5, Άγιος Ιωάννης ο Ρώσος: «συμψάλλεται». Κείμενο: glt May/27b· θεοτοκίο στον ήχο του Αγίου, όπως 4/6.
//  - 11/6, Άγιος Λουκάς ο Ιατρός: συμψάλλεται (Τυπικόν 2023). Κείμενο: uoa 11/6/2017· «Και νυν» της Αναλήψεως, όπως 14/6.
//  - 29/11, Άγιος Φιλούμενος: όπως ψάλθηκε σε ενορία (28/11/2026 εσπέρας). Κείμενο: filoumenos.com,
//    agiosnikolaospolemidion.cy, estavromenos.net· θεοτοκίο του ήχου· αναγνώσματα Ιερομάρτυρος, όπως 25/11.
// preferred: προεπιλογή ο Άγιος. readings: και τα αναγνώσματά του.
// replace: στη θέση του απολυτικίου της ημέρας (με δικό του θεοτοκίο)· αλλιώς μετά από αυτό, στο «Δόξα».
// Μετά από αυτό: own-apolytikia.cjs (το δικό του απολυτίκιο του Αγίου αντί του κοινού).
// Χρήση: node scripts/dcs/alt-apolytikia.cjs [--write]
const fs = require('fs');
const path = require('path');

const DCS = path.join(__dirname, '../../src/data/imported/dcs.json');
const data = JSON.parse(fs.readFileSync(DCS, 'utf8'));

/** Τα απολυτίκια μιας ημέρας: από τον πρώτο ώς τον τελευταίο ύμνο, με τα «Δόξα» και «Και νυν» ανάμεσα. */
function hymnsOf(date) {
  const items = data.days[date].vespers.full.find((p) => p.bk === '09').items;
  // (Μετά το own-apolytikia.cjs: τα απολυτίκια του Μηναίου.)
  const common = data.days[date].vespers.apolytikionChoice?.common;
  if (common) return common.items;
  const last = items.map((x) => x.kind).lastIndexOf('hymn');
  return items.slice(items.findIndex((x) => x.kind === 'hymn'), last + 1);
}

const once = (h) => ({ ...h, text: h.text.replace(/\s*\(3\)$/, '') });
const theotokion = (tone, text) => ({ kind: 'hymn', text, label: 'Θεοτοκίον', tone, book: 'Οκτώηχος', role: 'X' });

/** Τα αναγνώσματα μιας ημέρας (από το πρώτο «το ανάγνωσμα»). */
function readingsOf(date) {
  const items = data.days[date].vespers.full.find((p) => p.bk === '03').items;
  return items.slice(items.findIndex((x) => x.kind === 'say' && x.role === 'An'));
}

const ALTS = [
  {
    date: '2026-11-29',
    labels: ['Της ημέρας', 'Αγίου Φιλουμένου'],
    keywords: [['φιλουμεν']],
    preferred: true,
    readings: readingsOf('2026-11-25'),
    hymn: {
      label: 'Απολυτίκιον. Του Αγίου Φιλουμένου',
      tone: 'πλ. α΄',
      melody: 'Τον συνάναρχον Λόγον',
      text: 'Σαμαρείτιδος βίον, πάτερ, μιμούμενος, κατηκολούθησας χαίρων τῷ Ζωοδότῃ Χριστῷ, καὶ τὸ Φρέαρ Ἰακὼβ τανῦν κατέλαβες, ἔνθα ἐκέρδισας λαμπρῶς παραδείσου τὴν τρυφήν, ἀγῶσι τοῦ μαρτυρίου, Φιλούμενε ἱερομάρτυς, τῶν Ὀρθοδόξων νέον καύχημα.',
    },
    last: hymnsOf('2026-11-15').at(-1),
  },
  {
    date: '2026-12-16',
    labels: ['Προφήτου Αγγαίου', 'Αγίου Μοδέστου'],
    keywords: [['μοδεστ']],
    replace: true,
    hymn: {
      label: 'Απολυτίκιον. Του Αγίου Μοδέστου',
      tone: 'γ΄',
      melody: 'Θείας πίστεως',
      text: 'Θείων ἔργων σου, τῇ ἐπιδείξει, πᾶσαν εὔφρανας, Σιὼν τὴν θείαν, τῶν Ἀποστόλων πλουτήσας τὴν ἔλλαμψιν, καὶ τῷ Σωτῆρι ὁσίως ἱερεύσας, ἱεραρχίᾳ καὶ βίου λαμπρότητι. Πάτερ Μόδεστε, Χριστὸν τὸν Θεὸν ἱκέτευε, δωρήσασθαι ἡμῖν τὸ μέγα ἔλεος.',
    },
    last: theotokion(
      'γ΄',
      'Ῥάβδον δυνάμεως κεκτημένοι, τὸν Σταυρὸν τοῦ Υἱοῦ σου Θεοτόκε, ἐν αὐτῷ καταβάλλομεν, τῶν ἐχθρῶν τὰ φρυάγματα, οἱ πόθῳ σε ἀπαύστως μεγαλύνοντες.',
    ),
  },
  {
    date: '2027-02-19',
    labels: ['Της ημέρας', 'Αγίας Φιλοθέης'],
    keywords: [['φιλοθεη']],
    replace: true,
    hymn: {
      label: 'Απολυτίκιον. Της Αγίας Φιλοθέης',
      tone: 'πλ. α΄',
      melody: 'Τον συνάναρχον Λόγον',
      text: 'Ἀθηναίων ἡ πόλις ἡ περιώνυμος Φιλοθέην τιμᾷ τὴν Ὁσιομάρτυρα καὶ ἀσπάζεται αὐτῆς τὸ θεῖον λείψανον, ὅτι ἐβίωσε σεμνῶς καὶ μετήλλαξε τὸ ζῆν ἀθλήσει καὶ μαρτυρίῳ, καὶ πρεσβεύει πρὸς τὸν Σωτῆρα διδόναι πᾶσι τὸ θεῖον ἔλεος.',
    },
    last: hymnsOf('2027-06-06').at(-1),
  },
  {
    date: '2027-05-27',
    labels: ['Της ημέρας', 'Με Άγιο Ιωάννη'],
    keywords: [['ιωανν', 'ρωσ']],
    hymn: {
      label: 'Του Αγίου Ιωάννου του Ρώσου',
      tone: 'δ΄',
      melody: 'Ταχύ προκατάλαβε',
      text: 'Ἐκ γῆς ὁ καλέσας σε, πρὸς οὐρανίους μονάς, τηρεῖ καὶ μετὰ θάνατον ἀδιαλώβητον, τὸ σκῆνός σου Ὅσιε. Σὺ γὰρ ἐν τῇ Ἀσίᾳ, ὡς αἰχμάλωτος ἤχθης, ἔνθα καὶ ᾠκειώθης, τῷ Χριστῷ Ἰωάννη. Αὐτὸν οὖν ἱκέτευε, σωθῆναι τὰς ψυχὰς ἡμῶν.',
    },
  },
  {
    date: '2027-06-11',
    labels: ['Των Αποστόλων', 'Με Άγιο Λουκά'],
    keywords: [['λουκα', 'ιατρ'], ['λουκα', 'συμφερουπ'], ['λουκα', 'κριμαι']],
    hymn: {
      label: 'Του Αγίου Λουκά του Ιατρού',
      tone: 'πλ. α΄',
      melody: 'Τον συνάναρχον Λόγον',
      text: 'Ἰατρὸν καὶ ποιμένα, Λουκᾶν τιμήσωμεν, Συμφερουπόλεως ποίμνης, Ἀρχιερέα λαμπρόν, τὸν βαστάσαντα Χριστοῦ τὰ θεῖα στίγματα, τὰς ἐξορίας, τὰ δεινά, ἐγκλεισμοὺς ἐν φυλακαῖς, τὰς θλίψεις καὶ τὰ ὀνείδη, τὸν ἐπ᾽ ἐσχάτων φανέντα, ἐν τῇ Ῥωσίᾳ νέον ἅγιον.',
    },
    last: hymnsOf('2027-06-11').at(-1),
  },
];

for (const a of ALTS) {
  const day = hymnsOf(a.date);
  const toHymn = (h) => ({ kind: 'hymn', ...h, role: 'X' });
  const [first, sep, last, ...more] = day;
  const hymn = toHymn(a.hymn);
  // Μόνο της εορτής (μεθέορτα, π.χ. «Μεσούσης» 27/5): Δόξα του Αγίου, Και νυν πάλι της εορτής.
  const feast = first?.kind === 'hymn' && day.length === 1;
  if (!feast && (first?.kind !== 'hymn' || sep?.kind !== 'glorybothnow' || last?.kind !== 'hymn' || more.length)) throw new Error(`${a.date}: απολυτίκια`);
  const items = feast
    ? [once(first), { kind: 'glory' }, hymn, { kind: 'bothnow' }, once(first)]
    : a.replace ? [hymn, sep, a.last] : [first, { kind: 'glory' }, hymn, { kind: 'bothnow' }, a.last];
  const v = data.days[a.date].vespers;
  delete v.panegyric;
  const { common } = v.apolytikionChoice ?? {};
  v.apolytikionChoice = { labels: a.labels, keywords: a.keywords, items, ...(a.preferred && { preferred: true }), ...(a.readings && { readings: a.readings }), ...(common && { common }) };
  console.log(a.date, a.labels.join(' / '));
  for (const x of items) console.log('  ', x.kind === 'hymn' ? `${x.label} · ${x.tone} · ${x.text}` : x.kind);
}
if (process.argv.includes('--write')) fs.writeFileSync(DCS, JSON.stringify(data));
