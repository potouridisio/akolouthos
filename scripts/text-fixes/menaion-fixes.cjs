// Διορθώσεις του Εσπερινού στο texts.json όπου το αρχικό κείμενο δεν έχει ή αλλάζει ό,τι γράφει το ελληνικό Μηναίο
// (azbyka.ru/otechnik/greek/mineja-…) ή τα Δίπτυχα της Εκκλησίας της Ελλάδος:
//  - 17/12: ο Άγιος Διονύσιος Αιγίνης (Μέγας Εσπερινός: στιχηρά, αναγνώσματα, Λιτή, απόστιχα, απολυτίκιον)·
//  - 19/12: «Είσοδος δεν γίνεται», τρία μαρτυρικά απόστιχα χωρίς το νεκρώσιμο, μόνο το απολυτίκιο του Αγίου (Δίπτυχα)·
//  - 1/1: η Λιτή του Μεγάλου Βασιλείου (το αρχικό κείμενο δεν την έχει)·
//  - 30/6: τα στιχηρά «Έδωκας…» και τα απόστιχα της Συνάξεως των Αγίων Αποστόλων.
// Χρήση: node scripts/text-fixes/menaion-fixes.cjs <φάκελος με MM-DD.html> [--write]
const fs = require('fs');
const path = require('path');
const { mono } = require('./mono.cjs');
const { tokens, hymns, key } = require('./menaion-vespers.cjs');

const DIR = process.argv[2];
const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));

const part = (full, section) => full.find((p) => p.section === section);
const page = (mmdd) => tokens(fs.readFileSync(path.join(DIR, `${mmdd}.html`), 'utf8'));
/** Το κείμενο του Μηναίου που αρχίζει έτσι (μονοτονικό). */
const black = (toks, start) => {
  const x = toks.find((t) => t.black && key(t.black).startsWith(key(start)));
  if (!x) throw new Error('Δεν βρέθηκε: ' + start);
  return mono(x.black);
};
const hymn = (text, label, tone, melody) => ({ kind: 'hymn', text, label, tone, ...(melody ? { melody } : {}), book: 'Μηναίον', role: 'X' });
const say = (role, text) => ({ kind: 'say', role, text });
const done = [];

// ───────────── 17/12: Άγιος Διονύσιος ─────────────
{
  const full = data.days['2026-12-17'].vespers.full;
  const b02 = part(full, 'entrance').items;
  if (!b02.some((x) => x.kind === 'say' && /^Σοφία\. Ορθοί/.test(x.text))) {
    const toks = page('12-17');
    // Είσοδος
    b02.unshift(say('D', 'Σοφία. Ορθοί.'));
    // Κύριε εκέκραξα: στίχοι ι΄, του Προφήτου γ΄, των Παίδων γ΄, του Αγίου δ΄. Και νυν το Προεόρτιον του Μηναίου.
    const b01 = part(full, 'lord-i-have-cried');
    const saint = ['Δεῦτε, ὁ χορὸς Αἰγινητῶν', 'Ἔφης, Παγκρατίῳ', 'Ὅτε, σοῦ τὸ πνεῦμα', 'Ὤφθης, ἡγουμένῳ'].map((s) =>
      hymn(black(toks, s), 'Του Αγίου', 'β΄', 'Ότε, εκ του ξύλου σε νεκρόν'),
    );
    const first = b01.items.findIndex((x) => x.kind === 'hymn');
    const stichera = [...b01.items.filter((x, i) => i >= first && x.kind === 'hymn' && /Προφήτου|Παίδων/.test(x.label)), ...saint];
    const verses = b01.items.filter((x) => x.kind === 'verse');
    const tail = b01.items.slice(b01.items.findIndex((x) => x.kind === 'glory'));
    const head = b01.items.filter((x) => x.kind === 'refrain');
    const keep = verses.length - stichera.length;
    b01.items = [...head, ...verses.slice(0, keep), ...verses.slice(keep).flatMap((v, i) => [v, stichera[i]]), ...tail];
    const theo = tail.find((x, i) => i > 0 && tail[i - 1].kind === 'bothnow');
    Object.assign(theo, { label: 'Προεόρτιον', tone: 'πλ. β΄', text: black(toks, 'Σπήλαιον εὐτρεπίζου') });
    // Αναγνώσματα
    const readings = [
      ['Παροιμιών το ανάγνωσμα.', 'Παροιμ. ι΄ 7 · γ΄ 13 – 16', 'Μνήμη δικαίου'],
      ['Παροιμιών το ανάγνωσμα.', 'Παροιμ. ι΄ 31 – 32 · ια΄ 1 – 12', 'Στόμα δικαίου'],
      ['Σοφίας Σολομώντος το ανάγνωσμα.', 'Σολ. δ΄ 7 – 15', 'Δίκαιος ἐὰν φθάσῃ'],
    ];
    part(full, 'prokeimenon').items.push(
      ...readings.flatMap(([t, h, s]) => [say('An', t), say('D', 'Σοφία. Πρόσχωμεν.'), { kind: 'heading', text: h, source: 'prophecy' }, { kind: 'read', text: black(toks, s), role: 'An', source: 'prophecy' }]),
    );
    // Εκτενής· τα απόστιχα σε δικό τους μέρος (για τη Λιτή πριν από αυτά)
    const b04 = part(full, 'fervent-litany');
    b04.items.unshift({ kind: 'ektenia' });
    const iApo = b04.items.findIndex((x) => x.kind === 'hymn');
    const apo = b04.items.splice(iApo);
    // Απόστιχα: του Προφήτου γ΄ και του Αγίου β΄, Δόξα των Παίδων, Και νυν Προεόρτιον.
    const gi = apo.findIndex((x) => x.kind === 'glory');
    apo.splice(
      gi,
      0,
      { kind: 'verse', text: 'Τίμιος εναντίον Κυρίου ο θάνατος των οσίων αυτού.', source: 'verses' },
      hymn(black(toks, 'Ἄνθος ἐκ γῆς Ζακύνθου'), 'Απόστιχα. Του Αγίου', 'πλ. α΄', 'Χαίροις ασκητικών'),
      { kind: 'verse', text: 'Οι ιερείς σου ενδύσονται δικαιοσύνην, και οι όσιοί σου αγαλλιάσονται.', source: 'verses' },
      hymn(black(toks, 'Ἔστερξας συμπαθῶς'), 'Απόστιχα. Του Αγίου', 'πλ. α΄', 'Χαίροις ασκητικών'),
    );
    const ati = apo.findIndex((x, i) => i > 0 && apo[i - 1].kind === 'bothnow');
    Object.assign(apo[ati], { label: 'Προεόρτιον', tone: 'πλ. δ΄', text: black(toks, 'Ὑπόδεξαι Βηθλεέμ') });
    // Λιτή: τα ιδιόμελα του Αγίου, Δόξα, Και νυν Προεόρτιον.
    const iLite = toks.findIndex((x) => x.red && /Εἰς τὴν λιτ/i.test(x.red));
    const iSt = toks.findIndex((x, i) => i > iLite && x.red && /Εἰς τὸν Στίχ/.test(x.red));
    const lite = [];
    for (const h of hymns(toks.slice(iLite, iSt))) {
      if (h.label === 'Δοξαστικόν') lite.push({ kind: 'glory' });
      if (/Θεοτοκίον/.test(h.label)) lite.push({ kind: 'bothnow' });
      const label = h.label === 'Ιδιόμελον' ? 'Στιχηρά ιδιόμελα' : /Θεοτοκίον/.test(h.label) ? 'Προεόρτιον' : h.label;
      lite.push(hymn(mono(h.text), label, h.tone));
    }
    full.splice(full.indexOf(b04) + 1, 0, { section: 'litia', items: lite }, { section: 'aposticha', items: apo });
    // Απολυτίκια: των Παίδων και του Προφήτου, του Αγίου· Δόξα Και νυν Θεοτοκίον του α΄ ήχου.
    const b09 = part(full, 'apolytikia').items;
    const ap = b09.findIndex((x) => x.kind === 'hymn' && /^Μεγάλα τα της πίστεως/.test(x.text));
    b09.splice(ap + 1, 0, hymn(mono('Τῆς Ζακύνθου τὸν γόνον καὶ Αἰγίνης τὸν πρόεδρον, τὸν φρουρὸν μονῆς τῶν Στροφάδων, Διονύσιον ἅπαντες, τιμήσωμεν συμφώνως οἱ πιστοί, βοῶντες πρὸς αὐτὸν εἰλικρινῶς, σαῖς λιταῖς τοὺς τὴν σὴν μνήμην ἐπιτελοῦντας σῷζε καὶ βοῶντάς σοι· Δόξα τῷ σὲ δοξάσαντι Χριστῷ, δόξα τῷ σὲ θαυμαστώσαντι, δόξα τῷ δωρησαμένῳ σε ἡμῖν, πρέσβυν ἀκοίμητον.'), 'Απολυτίκιον του Αγίου', 'α΄'));
    const th = b09.findIndex((x, i) => i > 0 && b09[i - 1].kind === 'glorybothnow' && x.kind === 'hymn');
    Object.assign(b09[th], {
      tone: 'α΄',
      text: 'Του Γαβριήλ φθεγξαμένου σοι Παρθένε το Χαίρε, συν τη φωνή εσαρκούτο ο των όλων Δεσπότης, εν σοι τη αγία κιβωτώ, ως έφη ο δίκαιος Δαυΐδ. Εδείχθης πλατυτέρα των ουρανών, βαστάσασα τον Κτίστην σου. Δόξα τω ενοικήσαντι εν σοι· δόξα τω προελθόντι εκ σου· δόξα τω ελευθερώσαντι ημάς, διά του τόκου σου.',
    });
    done.push('17/12');
  }
}

// ───────────── 19/12: Δίπτυχα ─────────────
{
  const full = data.days['2026-12-19'].vespers.full;
  const b02 = part(full, 'entrance').items;
  const ei = b02.findIndex((x) => x.kind === 'say' && /^Σοφία\. Ορθοί/.test(x.text));
  if (ei >= 0) {
    b02.splice(ei, 1);
    // Χωρίς Είσοδο, χωρίς την εκτενή μετά τα αναγνώσματα (όπως ο απλός Εσπερινός του αρχικού κειμένου).
    const b04 = part(full, 'fervent-litany').items;
    if (b04[0]?.kind === 'ektenia') b04.shift();
    // Τα απόστιχα: χωρίς το νεκρώσιμο («Πάντα ματαιότης») και τον στίχο πριν από αυτό.
    const apo = (part(full, 'aposticha') ?? part(full, 'fervent-litany')).items;
    const ni = apo.findIndex((x) => x.kind === 'hymn' && /^Πάντα ματαιότης/.test(x.text));
    if (ni < 0) throw new Error('19/12: δεν βρέθηκε το νεκρώσιμο');
    apo.splice(apo[ni - 1]?.kind === 'verse' ? ni - 1 : ni, apo[ni - 1]?.kind === 'verse' ? 2 : 1);
    // Απολυτίκια: μόνο «Και τρόπων μέτοχος», Δόξα Και νυν «Το απ' αιώνος».
    const b09 = part(full, 'apolytikia').items;
    const gi = b09.findIndex((x) => x.kind === 'glory');
    const bi = b09.findIndex((x) => x.kind === 'bothnow');
    if (gi < 0 || bi < gi) throw new Error('19/12: απολυτίκια');
    b09.splice(gi, bi - gi + 1, { kind: 'glorybothnow' });
    done.push('19/12');
  }
}

// ───────────── 1/1: Λιτή του Μεγάλου Βασιλείου ─────────────
{
  const full = data.days['2027-01-01'].vespers.full;
  if (!part(full, 'litia')) {
    const toks = page('01-01');
    const iLite = toks.findIndex((x) => x.red && /Εἰς τὴν λιτ/i.test(x.red));
    const iApo = toks.findIndex((x, i) => i > iLite && x.red && /Ἀπόστιχα/.test(x.red));
    const lite = [];
    for (const h of hymns(toks.slice(iLite, iApo))) {
      if (h.label === 'Δοξαστικόν') lite.push({ kind: 'glory' });
      const feast = /^Συγκαταβαίνων/.test(mono(h.text));
      if (feast) lite.push({ kind: 'bothnow' });
      const label = feast ? 'Της Εορτής' : h.label === 'Ιδιόμελον' ? 'Στιχηρά ιδιόμελα' : h.label;
      lite.push(hymn(mono(h.text), label, h.tone));
    }
    full.splice(full.indexOf(part(full, 'aposticha')), 0, { section: 'litia', items: lite });
    done.push('1/1');
  }
}

// ───────────── 30/6: Σύναξις των Αγίων Αποστόλων ─────────────
{
  const full = data.days['2027-06-30'].vespers.full;
  const b01 = part(full, 'lord-i-have-cried').items;
  const old = b01.filter((x) => x.kind === 'hymn' && /^Ποίοις/.test(x.text));
  if (old.length) {
    const toks = page('06-30');
    const neu = ['Ἔδωκας καυχήματα', 'Ἔδωκας στηρίγματα', 'Ἔδωκας ὑπόδειγμα'];
    old.forEach((x, i) => Object.assign(x, { text: black(toks, neu[i]), tone: 'δ΄', melody: 'Έδωκας σημείωσιν' }));
    const apo = part(full, 'aposticha').items.filter((x) => x.kind === 'hymn');
    Object.assign(apo[0], { text: black(toks, 'Οὐρανόθεν τὴν χάριν'), melody: 'Ο εξ υψίστου κληθείς' });
    Object.assign(apo[1], { text: black(toks, 'Ὁ ἐξ ὑψίστου κληθείς') });
    done.push('30/6');
  }
}

console.log('Διορθώθηκαν:', done.join(', ') || '—');
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
