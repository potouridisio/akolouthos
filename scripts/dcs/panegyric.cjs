// Οι πανηγυρικές ακολουθίες του Εσπερινού (όπου πανηγυρίζει ο Άγιος), δίπλα στην ακολουθία του Μηναίου στο dcs.json:
// days[ημέρα].vespers.panegyric = { title, keywords, full }. Η εφαρμογή τη δείχνει ως επιλογή, και προεπιλεγμένη όταν ο
// Ναός είναι του Αγίου (feastId, ή keywords: ομάδες ριζών που υπάρχουν όλες στο όνομα του Ναού).
//  - 8/12, Όσιος Πατάπιος: «Εσπερινός Αγίου Παταπίου», Ι.Ν. Αγίου Γεωργίου Κουλούρας Βέροιας (PDF).
//  - 17/12, Άγιος Διονύσιος: «Ακολουθία εορτάσιμος και πανηγυρική», users.uoa.gr/~nektar/fyllades/mousika/2026/
//    2026-12-17_agioy_dionysioy_e_(scores).pdf· τα ιδιόμελα (με παρτιτούρα στο PDF) από το ελληνικό Μηναίο.
// Τα κείμενα των PDF: panegyric-texts.json. Χρήση: node scripts/dcs/panegyric.cjs <φάκελος με MM-DD.html> [--write]
const fs = require('fs');
const path = require('path');
const { mono } = require('./mono.cjs');
const { tokens, key } = require('./menaion-vespers.cjs');

const DIR = process.argv[2];
const WRITE = process.argv.includes('--write');
const DCS = path.join(__dirname, '../../src/data/imported/dcs.json');
const data = JSON.parse(fs.readFileSync(DCS, 'utf8'));
const T = JSON.parse(fs.readFileSync(path.join(__dirname, 'panegyric-texts.json'), 'utf8'));

const clone = (x) => JSON.parse(JSON.stringify(x));
const part = (full, bk) => full.find((p) => p.bk === bk);
const hymn = (text, label, tone, melody) => ({ kind: 'hymn', text: mono(text), label, tone, ...(melody ? { melody } : {}), book: 'Μηναίον', role: 'X' });
const verse = (text) => ({ kind: 'verse', text, src: 'liturgical.verses' });
/** Ο ύμνος του DCS με την ίδια αρχή (καλύτερο κείμενο), αλλιώς του PDF. */
const allHymns = Object.values(data.days).flatMap((d) => (d.vespers?.full ?? []).flatMap((p) => p.items.filter((x) => x.kind === 'hymn')));
const fromDcs = (text) => allHymns.find((x) => key(x.text ?? '').slice(0, 40) === key(text).slice(0, 40))?.text ?? mono(text);
const menaion = (mmdd, start) => {
  const toks = tokens(fs.readFileSync(path.join(DIR, `${mmdd}.html`), 'utf8'));
  const x = toks.find((t) => t.black && key(t.black).startsWith(key(start)));
  if (!x) throw new Error('Δεν βρέθηκε: ' + start);
  return x.black;
};

/** Κύριε εκέκραξα: οι στίχοι, και στους τελευταίους οι ύμνοι· μετά Δόξα, Και νυν. */
function lordIHaveCried(items, stichera, glory, bothnow) {
  const verses = items.filter((x) => x.kind === 'verse');
  const keep = verses.length - stichera.length;
  return [
    ...items.filter((x) => x.kind === 'refrain'),
    ...verses.slice(0, keep),
    ...verses.slice(keep).flatMap((v, i) => [v, stichera[i]]),
    { kind: 'glory' },
    glory,
    { kind: 'bothnow' },
    bothnow,
  ];
}
/** Τα απόστιχα: ύμνοι και στίχοι, Δόξα, Και νυν, και ό,τι ακολουθεί στο DCS (Νυν απολύεις κ.λπ.). */
function aposticha(dcsItems, body, glory, bothnow) {
  const last = dcsItems.findLastIndex((x) => x.kind === 'hymn');
  return [...body, { kind: 'glory' }, glory, { kind: 'bothnow' }, bothnow, ...dcsItems.slice(last + 1)];
}

const done = [];

// ───────────── 8/12: Όσιος Πατάπιος ─────────────
{
  const day = data.days['2026-12-08'];
  const src = day.vespers.full;
  const P = T.patapios;
  const full = clone(src);
  const b01 = part(full, '01');
  const first = (t) => hymn(fromDcs(t), 'Του Αγίου', 'α΄', 'Πανεύφημοι Μάρτυρες');
  const second = (t) => hymn(t, 'Έτερα', 'δ΄', 'Ως γενναίον εν Μάρτυσι');
  b01.items = lordIHaveCried(
    b01.items,
    [first(P.sarkos), first(P.chorois), first(P.fostir), second(P.christo), second(P.aigyptou), second(P.korinthias)],
    hymn(P.dox, 'Δοξαστικόν', 'πλ. β΄'),
    hymn(fromDcs(P.spilaion), 'Προεόρτιον', 'πλ. β΄'),
  );
  // Είσοδος, αναγνώσματα (του Οσίου, όπως 5/12), εκτενής.
  part(full, '02').items.unshift({ kind: 'say', role: 'D', text: 'Σοφία. Ορθοί.' });
  const reads = part(data.days['2026-12-05'].vespers.full, '03').items;
  part(full, '03').items.push(...clone(reads.slice(reads.findIndex((x) => x.kind === 'say' && x.role === 'An'))));
  part(full, '04').items.unshift({ kind: 'ektenia' });
  const b05 = part(full, '05');
  const apo = (t) => hymn(t, 'Απόστιχα', 'πλ. α΄', 'Χαίροις ασκητικών');
  b05.items = aposticha(
    b05.items,
    [apo(P.apo1), verse('Τίμιος εναντίον Κυρίου ο θάνατος του οσίου αυτού.'), apo(P.apo2), verse('Μακάριος ανήρ ο φοβούμενος τον Κύριον, εν ταις εντολαίς αυτού θελήσει σφόδρα.'), apo(P.apo3)],
    hymn(P.apodox, 'Δοξαστικόν', 'πλ. δ΄'),
    hymn(fromDcs(P.bethleem), 'Προεόρτιον', 'πλ. δ΄'),
  );
  // Απολυτίκια: του Αγίου, Δόξα έτερον, Και νυν Θεοτοκίον.
  const b09 = part(full, '09').items;
  const ai = b09.findIndex((x) => x.kind === 'hymn');
  const end = b09.findIndex((x, i) => i > ai && x.kind === 'hymn');
  b09.splice(ai, end - ai + 1, hymn(P.apolytikion, 'Απολυτίκιον του Αγίου', 'α΄'), { kind: 'glory' }, hymn(P.apolytikion2, 'Έτερον', 'πλ. α΄', 'Τον συνάναρχον Λόγον'), { kind: 'bothnow' }, { ...hymn(P.theotokion, 'Θεοτοκίον', 'πλ. α΄'), book: 'Ωρολόγιον' });
  day.vespers.panegyric = { title: 'Πανηγυρική ακολουθία του Οσίου Παταπίου', keywords: [['παταπι']], full };
  done.push('8/12');
}

// ───────────── 17/12: Άγιος Διονύσιος ─────────────
{
  const day = data.days['2026-12-17'];
  const src = day.vespers.full;
  const full = clone(src);
  const b01 = part(full, '01');
  const saint = b01.items.filter((x) => x.kind === 'hymn' && x.label === 'Του Αγίου');
  if (saint.length !== 4) throw new Error('17/12: τα στιχηρά του Αγίου');
  const [deute, efis, ote, ofthis] = saint;
  const bothnow = b01.items[b01.items.findIndex((x) => x.kind === 'bothnow') + 1];
  b01.items = lordIHaveCried(
    b01.items,
    [deute, clone(deute), efis, clone(efis), ote, ofthis],
    hymn(menaion('12-17', 'Τοῦ διδασκάλου Χριστοῦ'), 'Δοξαστικόν', 'πλ. β΄'),
    bothnow,
  );
  const b05 = part(full, '05');
  const [anthos, estexas] = b05.items.filter((x) => x.kind === 'hymn' && /Του Αγίου/.test(x.label));
  const theo = b05.items[b05.items.findIndex((x) => x.kind === 'bothnow') + 1];
  b05.items = aposticha(
    b05.items,
    [anthos, verse('Τίμιος εναντίον Κυρίου ο θάνατος του οσίου αυτού.'), estexas, verse('Οι ιερείς σου, Κύριε, ενδύσονται δικαιοσύνην, και οι όσιοί σου αγαλλιάσει αγαλλιάσονται.'), hymn(T.dionysios.strofadon, 'Απόστιχα. Του Αγίου', 'πλ. α΄', 'Χαίροις ασκητικών')],
    hymn(menaion('12-17', 'Τῶν κλεινῶν προπατόρων'), 'Δοξαστικόν', 'πλ. δ΄'),
    theo,
  );
  // Απολυτίκιον μόνο του Αγίου, Δόξα Και νυν Θεοτοκίον.
  const b09 = part(full, '09').items;
  b09.splice(b09.findIndex((x) => x.kind === 'hymn' && /^Μεγάλα τα της πίστεως/.test(x.text)), 1);
  day.vespers.panegyric = { title: 'Πανηγυρική ακολουθία του Αγίου Διονυσίου', keywords: [['διονυσι', 'ζακυνθ'], ['διονυσι', 'αιγιν']], feastId: '12-17-dionysius-zakynthos', full };
  done.push('17/12');
}

console.log('Πανηγυρικές:', done.join(', '));
if (WRITE) fs.writeFileSync(DCS, JSON.stringify(data));
