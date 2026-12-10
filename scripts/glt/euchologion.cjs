// Τα κείμενα του Ευχολογίου (Τρισάγιον υπέρ κεκοιμημένων, Μικρός Αγιασμός) από τα Greek Liturgical Texts της
// Αρχιεπισκοπής Αμερικής (glt.goarch.org/texts/Euch), σε μονοτονικό, όπως όλα τα κείμενα της εφαρμογής.
// Χρήση: node scripts/glt/euchologion.cjs [--write]   (διαβάζει .cache/glt/pages/texts/Euch/*.html)
// Μόνο ό,τι δεν υπάρχει ήδη στην εφαρμογή· τα κοινά (Τρισάγιο, Ψαλμοί, Δεήσεις) από τα δικά μας σταθερά.
const fs = require('node:fs');
const path = require('node:path');
const { mono: mono0 } = require('../dcs/mono.cjs');

const ROOT = path.join(__dirname, '..', '..');
const mono = (s) => mono0(s).replace(/᾿/g, '᾽');

function lines(name) {
  let s = fs.readFileSync(path.join(ROOT, '.cache/glt/pages/texts/Euch', `${name}.html`), 'utf8');
  s = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<br\s*\/?>|<\/p>|<\/h\d>|<\/tr>/gi, '\n').replace(/<[^>]+>/g, ' ');
  s = s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
  return s
    .split('\n')
    .map((l) => l.replace(/[ \t ]+/g, ' ').trim())
    .filter(Boolean);
}

/** Καθαρισμός: σημάδια επανάληψης όπως στην εφαρμογή, όνομα «(δείνα)», αρχικό γράμμα της ακροστιχίδας κολλητά. */
function clean(s) {
  return s
    .replace(/\s*\[\.{3,}\]\s*/g, ' (δείνα) ')
    .replace(/\s*\((?:ἐκ )?γ['΄ʹ]\)\s*\.?/g, ' (τρις)')
    .replace(/\s*\(δίς\)/g, ' (δις)')
    // Οι υπόλοιπες αγκύλες της σελίδας («[τοῦ ἁγίου τῆς ἡμέρας]») σε παρενθέσεις, όπως στην εφαρμογή.
    .replace(/\[([^\].]+)\]/g, '($1)')
    .replace(/¬/g, '')
    // Τελεία πριν από πεζό: τυπογραφικό της σελίδας αντί για κόμμα («Αὐτὸς οὖν. φιλάνθρωπε Βασιλεῦ. ὁ δοὺς»).
    .replace(/\.\s+(?=\p{Ll})/gu, ', ')
    .replace(/\s+([,.·;])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

const T = lines('Trisagion');
const A = lines('Agiasmos');
/** Γραμμή n (από 1, όπως στο κείμενο της σελίδας) με προαιρετική αφαίρεση ετικέτας ή κατάληξης. */
/** Τυπογραφικά της σελίδας, μόνο τόνοι και πνεύματα (όχι λέξεις). */
const TYPOS = [
  ['ἀνέθεμην', 'ἀνεθέμην'],
  ['Θεονυμφε', 'Θεόνυμφε'],
  ['Ὁ άναστὰς', 'Ὁ ἀναστὰς'],
  ['καταργησῃ', 'καταργήσῃ'],
  ['ῥῦσαὶ', 'ῥῦσαι'],
];
const at = (L, n, cut, acrostic = false) => {
  let s = L[n - 1];
  if (s === undefined) throw new Error(`γραμμή ${n}`);
  if (cut) s = s.replace(cut, '');
  // Τροπάριο της ακροστιχίδας: το αρχικό γράμμα είναι χωριστά στη σελίδα («Ἀ νυμνοῦμεν»). Όχι τα άρθρα «Ὁ», «Ἡ».
  if (acrostic) s = s.replace(/^([^\sὉἩὮ]) (\p{Ll})/u, '$1$2');
  for (const [a, b] of TYPOS) s = s.split(a).join(b);
  return mono(clean(s));
};
const acro = (L, n) => at(L, n, undefined, true);

// Τρισάγιον (γραμμές της σελίδας). Ο αριθμός της γραμμής ελέγχεται με την αρχή του κειμένου.
const TRISAGION = {
  restWithSpirits: at(T, 11),
  inYourRest: at(T, 12),
  youAreOurGod: at(T, 14),
  onlyPure: at(T, 16),
  forRepose: at(T, 18),
  thatTheLord: at(T, 19, /\s*Παράσχου Κύριε\.?\s*$/),
  godOfSpirits: at(T, 21),
  resurrection: at(T, 22, /\s*Ἀμήν\.?\s*$/),
  dismissal: at(T, 24),
  memoryPriest: at(T, 25),
  memoryChoir: at(T, 26),
  christIsRisen: at(T, 30),
  havingRisen: at(T, 31),
  paschalDismissal: at(T, 39),
  trulyRisen: at(T, 43),
};

// Μικρός Αγιασμός.
const canon = [];
for (let n = 49; n <= 71; n++) canon.push(acro(A, n));
const AGIASMOS = {
  canonRubric: at(A, 47),
  canon, // ειρμός και τα τροπάρια κατ᾽ αλφάβητον (Α–Χ)
  trinityStich: at(A, 72, /\s*Τριαδικὸν\s*$/),
  trinity: acro(A, 73),
  theotokion: at(A, 75),
  rejoiceMountain: at(A, 77),
  byIntercessions: at(A, 79),
  // Στίχοι και τροπάρια των αγίων (Σταυρέ του Χριστού… Παντελεήμον… προπάτορες)
  saints: [80, 82, 84, 86, 88, 90, 92, 94, 96, 98].map((n) => [at(A, n), at(A, n + 1)]),
  storm: at(A, 101),
  trinityGlory: at(A, 103),
  rejoiceAgain: at(A, 105),
  heirmosEnd: at(A, 107),
  holyAreYou: at(A, 110, /\s*Ἀμήν\.?\s*$/),
  troparia: [113, 114, 115, 116].map((n) => at(A, n)),
  prokeimenon: at(A, 122),
  prokeimenonVerse: at(A, 124, /^Στίχος\.\s*/),
  apostleTitle: at(A, 126, /\s*\(Κεφ\..*$/),
  apostle: at(A, 128),
  gospelTitle: at(A, 134, /\s*Πρόσχωμεν\..*$/),
  gospel: at(A, 136),
  waterPetitions: [150, 151, 152, 153, 154, 155, 156].map((n) => at(A, n)),
  greatPrayer: at(A, 162),
  shortPrayerRubric: at(A, 163),
  shortPrayer: at(A, 164),
  shortPrayerEkph: at(A, 165, /\s*Ἀμήν\.?\s*$/),
  bowPrayer: at(A, 170, /\s*Ἀμήν\.?\s*$/),
  crossRubric: at(A, 171),
  saveLord: at(A, 173),
  sprinkleRubric: at(A, 174),
  yourGifts: at(A, 176),
  venerateRubric: at(A, 177),
  unmercenariesRubric: at(A, 178),
  unmercenaries: at(A, 180),
  inclineTheotokion: at(A, 182),
  ladyAccept: at(A, 184),
  orthodoxPetition: at(A, 186),
  mercyPetition: at(A, 188),
  dismissal: at(A, 196),
};

// Έλεγχος: οι γραμμές που περιμένουμε (αν άλλαξε η σελίδα, σταματά).
const expect = [
  [TRISAGION.restWithSpirits, /^Μετά πνευμάτων/],
  [TRISAGION.dismissal, /^Ο και νεκρών/],
  [TRISAGION.trulyRisen, /^Αληθώς ανέστη/],
  [AGIASMOS.canon[0], /^Η το χαίρε/],
  [AGIASMOS.canon[22], /^Χαίρε κόσμου/],
  [AGIASMOS.saints[9][1], /^Των αγίων και δικαίων προπατόρων/],
  [AGIASMOS.apostle, /^Αδελφοί, ο αγιάζων/],
  [AGIASMOS.gospel, /^Τω καιρώ εκείνω, ανέβη/],
  [AGIASMOS.dismissal, /^Χριστός ο αληθινός/],
];
for (const [s, re] of expect) if (!re.test(s)) throw new Error(`Άλλαξε η σελίδα: «${s.slice(0, 40)}» ≠ ${re}`);

const out = `// Παράγεται από το scripts/glt/euchologion.cjs (Greek Liturgical Texts, glt.goarch.org/texts/Euch), σε μονοτονικό.
// Μην το αλλάζετε με το χέρι.
export const TRISAGION_TEXTS = ${JSON.stringify(TRISAGION, null, 2)} as const;

export const AGIASMOS_TEXTS = ${JSON.stringify(AGIASMOS, null, 2)} as const;
`;
if (process.argv.includes('--write')) {
  fs.writeFileSync(path.join(ROOT, 'src/data/euchologion-texts.ts'), out);
  console.log('src/data/euchologion-texts.ts');
} else console.log(out);
