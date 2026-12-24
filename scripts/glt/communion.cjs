// Τα κείμενα της Ακολουθίας της Θείας Μεταλήψεως και της Ευχαριστίας μετά τη Θεία Μετάληψη, από το Ωρολόγιον
// (Greek Liturgical Texts, glt.goarch.org/texts/Oro/Communion και Thanks). Τα κείμενα σε πολυτονικό, οι οδηγίες και
// οι επικεφαλίδες σε μονοτονικό, όπως σε όλη την εφαρμογή. Τα κοινά (Τρισάγιο, Ψαλμοί, «Άξιόν εστιν», απολυτίκια)
// δεν παίρνονται από εδώ αλλά από τα σταθερά της εφαρμογής.
// Χρήση: node scripts/glt/communion.cjs [--write]   (διαβάζει .cache/glt/pages/texts/Oro/{Communion,Thanks}.html)
const fs = require('node:fs');
const path = require('node:path');
const { mono: mono0 } = require('../dcs/mono.cjs');

const ROOT = path.join(__dirname, '..', '..');

function lines(name) {
  let s = fs.readFileSync(path.join(ROOT, '.cache/glt/pages/texts/Oro', `${name}.html`), 'utf8');
  s = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<br\s*\/?>|<\/p>|<\/h\d>|<\/tr>/gi, '\n').replace(/<[^>]+>/g, ' ');
  s = s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
  return s
    .split('\n')
    .map((l) => l.replace(/[ \t ]+/g, ' ').trim().normalize('NFC'))
    .filter(Boolean);
}

/** Τυπογραφικά της σελίδας (μόνο σημάδια, όχι λέξεις). */
const TYPOS = [
  ['ΕYXΗ B´', 'ΕΥΧΗ Β´'],
  ['Ἐπεφάνης σήμεροv', 'Ἐπεφάνης σήμερον'],
  ['συγχώρησὸν μοι', 'συγχώρησόν μοι'],
  ['ἔνοχὸς εἰμι', 'ἔνοχός εἰμι'],
  ['σωτήριὸ', 'σωτήριό'],
];
/** Καθαρισμός: απόστροφος της εφαρμογής, κενά πριν από τη στίξη, «(γ´)» όπως στην εφαρμογή. */
function clean(s) {
  for (const [a, b] of TYPOS) s = s.split(a).join(b);
  return s
    .replace(/᾿/g, '᾽')
    .replace(/[´ʹ]/g, '΄')
    .replace(/\s*\(γ΄\)\s*\.?/g, ' (τρίς)')
    .replace(/\s+([,.·;!])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
const poly = (s) => clean(s);
/** Οδηγίες και επικεφαλίδες: μονοτονικό, πεζά με κεφαλαίο το πρώτο («ΕΥΧΗ Α΄» → «Ευχή Α΄»). */
const mono = (s) => mono0(clean(s)).replace(/᾿/g, '᾽');
const CAPS = { 'ΕΥΧΗ': 'Ευχή', 'ΣΤΙΧΟΙ ΔΙΔΑΚΤΙΚΟΙ': 'Στίχοι διδακτικοί', 'Ο ΚΑΝΩΝ': 'Ο Κανών', 'Τῌ ΕΠΑΥΡΙΟΝ': 'Τη επαύριον' };
const title = (s) => {
  let x = clean(s);
  for (const [a, b] of Object.entries(CAPS)) if (x.startsWith(a)) x = b + x.slice(a.length);
  return mono0(x).replace(/᾿/g, '᾽');
};

/** Διαβάζει τη σελίδα με τη σειρά: κάθε `take` ελέγχει ότι η γραμμή αρχίζει όπως περιμένουμε. */
function reader(L, name) {
  let i = 0;
  const peek = () => L[i] ?? '';
  const take = (start) => {
    const s = L[i];
    if (s === undefined || (start && !s.startsWith(start))) throw new Error(`${name}: γραμμή ${i + 1} «${(s ?? '').slice(0, 40)}» ≠ «${start}»`);
    i++;
    return s;
  };
  /** Στίχοι ως το επόμενο που δεν είναι στίχος: ενωμένοι σε μία παράγραφο ανά πρόταση. */
  const verses = (stop) => {
    const out = [];
    let cur = [];
    while (i < L.length && !stop(peek())) {
      cur.push(L[i++]);
      if (/[.!;]$/.test(cur.at(-1))) {
        out.push(poly(cur.join(' ')));
        cur = [];
      }
    }
    if (cur.length) out.push(poly(cur.join(' ')));
    return out;
  };
  return { take, peek, verses, skipTo: (start) => { while (i < L.length && !L[i].startsWith(start)) i++; } };
}

// ───────────── Πριν από τη Θεία Μετάληψη ─────────────
const C = reader(lines('Communion'), 'Communion');
C.skipTo('Μέλλων προσελθεῖν');
const canonRubric = mono(`${C.take('Μέλλων')} «Πιστεύω εἰς ἕνα Θεόν…», ${C.take('«')  && C.take('λέγε μετὰ κατανύξεως')}`);
C.take('Ο ΚΑΝΩΝ');
const odes = [];
while (C.peek().startsWith('ᾨδὴ')) {
  const heading = mono(C.take('ᾨδὴ'));
  const troparia = [];
  while (!C.peek().startsWith('Θεοτοκίον')) troparia.push(poly(C.take()));
  C.take('Θεοτοκίον');
  const ode = { heading, troparia, theotokion: poly(C.take()) };
  if (C.peek().startsWith('Κοντάκιον')) ode.kontakion = { heading: mono(C.take('Κοντάκιον')), text: poly(C.take()) };
  odes.push(ode);
}
C.take('Ἄξιόν ἐστιν');
C.skipTo('Καὶ τὰ λοιπὰ');
const canonEnd = mono(C.take('Καὶ τὰ λοιπὰ'));
C.take('Τῌ ΕΠΑΥΡΙΟΝ');
const morningRubric = mono(C.take('Τὴν πρωΐαν'));
C.skipTo('Ἦχος πλ.');
const tropariaTone = mono(C.take('Ἦχος'));
const troparion = poly(C.take('Τὰς ἀνομίας'));
C.take('Δόξα');
const troparionGlory = poly(C.take('Εἰς τὴν μετάληψιν'));
C.take('Καὶ νῦν');
const troparionTheotokion = poly(C.take('Πολλὰ τὰ πλήθη'));
const holyThursdayRubric = mono(C.take('Τῇ δὲ ἁγίᾳ'));
const holyThursday = poly(C.take('Ὅτε οἱ ἔνδοξοι'));
const prostrationRubric = mono(`${C.take('Κύριε, ἐλέησον')} ${C.take('μετανοίας')}`);
const teachingTitle = title(C.take('ΣΤΙΧΟΙ ΔΙΔΑΚΤΙΚΟΙ'));
const teachingSubtitle = mono(`${C.take('Περὶ τοῦ')} ${C.take('τοῖς Ἀχράντοις')}`);
const teachingAuthor = mono(C.take('Συμεὼν'));
const teaching = C.verses((l) => l.startsWith('Ἕτεροι'));
C.take('Ἕτεροι');
const teachingOther = C.verses((l) => l.startsWith('ΕΥΧΗ'));
const prayers = [];
while (/^(ΕΥΧΗ|ΕYXΗ|Εὐχὴ)/.test(C.peek())) {
  // «ΕΥΧΗ Γ´ (Ἰωάννου τοῦ Χρυσοστόμου)» ή «ΕΥΧΗ Α´» και από κάτω «Τοῦ Μεγάλου Βασιλείου».
  const h = clean(C.take());
  const m = /^(\S+ \S+?)\s*(?:\((.+)\))?$/.exec(h);
  const head = title(m[1]);
  let author = m[2] ? mono(m[2]) : null;
  if (!author) author = mono(C.take('Τοῦ'));
  if (author === 'του αυτού') author = 'Του αυτού';
  if (C.peek().startsWith('Ἐκ τῶν θείων')) {
    const subtitle = mono(C.take('Ἐκ τῶν θείων'));
    prayers.push({ heading: head, author, subtitle, text: C.verses((l) => /^Εὐχὴ/.test(l)) });
  } else prayers.push({ heading: head, author, text: [poly(C.take())] });
}
const goingRubric = mono(C.take('Ἀπερχόμενος'));
const goingAuthor = mono(C.take('Συμεὼν'));
const goingVerses = C.verses((l) => l.startsWith('Τὸ Τροπάριον'));
const supperRubric = mono(C.take('Τὸ Τροπάριον'));
const supper = poly(C.take('Τοῦ Δείπνου'));
const verses2Rubric = mono(C.take('Τοὺς παρόντας'));
const verses2 = C.verses((l) => l.startsWith('Τὰ τροπάρια'));
const lastRubric = mono(C.take('Τὰ τροπάρια'));
const lastTroparia = [poly(C.take('Ἔθελξας')), poly(C.take('Ἐν ταῖς λαμπρότησι'))];
const againRubric = mono(C.take('Καὶ πάλιν'));
C.take('Τοῦ Δείπνου');

// ───────────── Ευχαριστία ─────────────
const T = reader(lines('Thanks'), 'Thanks');
T.skipTo('Στίχοι προτρεπτικοί');
const thanksVersesRubric = mono(T.take('Στίχοι'));
const thanksVerses = T.verses((l) => l.startsWith('Δόξα σοι'));
const gloryToGod = poly(T.take('Δόξα σοι, ὁ Θεός'));
const thanksRubric = mono(T.take('Καὶ ἀμέσως'));
const thanks = [];
for (;;) {
  const author = mono(T.take());
  if (author.startsWith('Ο ιερεύς')) throw new Error('Thanks: Νυν απολύεις');
  const subtitle = T.peek().startsWith('Εἰς τὴν') ? mono(T.take()) : undefined;
  const text = author.startsWith('Συμεών') ? T.verses((l) => l === 'Ἀνωνύμου') : [poly(T.take())];
  thanks.push({ author, ...(subtitle ? { subtitle } : {}), text });
  if (!T.peek().startsWith('Ἀνωνύμου') && !T.peek().startsWith('Συμεὼν') && !T.peek().startsWith('Μεγάλου')) break;
}
const simeon = T.take('Ὁ ἱερ');
T.skipTo('Τὸ Ἀπολυτίκιον τῆς ἡμέρας');
const apolytikiaRubric = mono(T.take('Τὸ Ἀπολυτίκιον'));
T.skipTo('Εἰ ἐτελέσθη');
const basilRubric = mono(T.take('Εἰ ἐτελέσθη'));
T.skipTo('Ὦφθης');
T.take('Ὦφθης');
T.take('Καὶ τό');
const basilKontakion2 = poly(T.take('Οὐρανὸς πολύφωτος'));
const feastRubric = mono(T.take('Εἰ δε'));
T.skipTo('Ἐν ὀνόματι Κυρίου');
const inTheName = poly(T.take('Ἐν ὀνόματι Κυρίου'));
const mayGod = poly(T.take('Ὁ Ἱερ').replace(/^[^·]+·\s*/, ''));
const christLight = poly(T.take('Ὁ Προεστ').replace(/^[^·]+·\s*/, ''));

const out = {
  before: {
    canonRubric,
    odes,
    canonEnd,
    morningRubric,
    tropariaTone,
    troparion,
    troparionGlory,
    troparionTheotokion,
    holyThursdayRubric,
    holyThursday,
    prostrationRubric,
    teachingTitle,
    teachingSubtitle,
    teachingAuthor,
    teaching,
    teachingOther,
    prayers,
    goingRubric,
    goingAuthor,
    goingVerses,
    supperRubric,
    supper,
    verses2Rubric,
    verses2,
    lastRubric,
    lastTroparia,
    againRubric,
  },
  after: { thanksVersesRubric, thanksVerses, gloryToGod, thanksRubric, thanks, apolytikiaRubric, basilRubric, basilKontakion2, feastRubric, inTheName, mayGod, christLight },
};

// Έλεγχοι: πλήθος και αρχές (αν άλλαξε η σελίδα, σταματά).
const check = [
  [odes.length === 8, 'οκτώ ωδές (α΄, γ΄–θ΄)'],
  [odes.every((o) => o.troparia.length >= 2), 'τροπάρια ανά ωδή'],
  [odes[4].kontakion?.text.startsWith('Τὸν Ἄρτον'), 'κοντάκιο μετά την ς΄'],
  [prayers.length === 10, 'δέκα ευχές'],
  [prayers[9].text[0].startsWith('Πιστεύω, Κύριε'), 'Ευχή Ι΄'],
  [thanks.length === 5, 'πέντε ευχαριστήριες ευχές'],
  [thanks[4].text[0].startsWith('Παναγία Δέσποινα'), 'Παναγία Δέσποινα'],
  [simeon.includes('Νῦν ἀπολύεις'), 'Νυν απολύεις'],
  [mayGod.startsWith('Ὁ Θεὸς οἰκτειρήσαι'), 'Ο Θεός οικτειρήσαι'],
  [christLight.startsWith('Χριστέ, τὸ φῶς'), 'Χριστέ, το φως'],
];
for (const [ok, what] of check) if (!ok) throw new Error(`Άλλαξε η σελίδα: ${what}`);

const ts = `// Παράγεται από το scripts/glt/communion.cjs (Ωρολόγιον, glt.goarch.org/texts/Oro/Communion και Thanks).
// Μην το αλλάζετε με το χέρι.
export const COMMUNION_TEXTS = ${JSON.stringify(out, null, 2)} as const;
`;
if (process.argv.includes('--write')) {
  fs.writeFileSync(path.join(ROOT, 'src/data/communion-texts.ts'), ts);
  console.log('src/data/communion-texts.ts');
} else console.log(ts);
