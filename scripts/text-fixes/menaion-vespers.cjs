// Εσπερινός από το ελληνικό Μηναίο (azbyka.ru/otechnik/greek/mineja-…), πάνω στο texts.json:
//  1. η Λιτή (ιδιόμελα, Δόξα, Και νυν), όπου τη γράφει το Μηναίο και γίνεται Είσοδος, πριν από τα απόστιχα·
//  2. το Θεοτοκίον των αποστίχων του Μηναίου, όπου το αρχικό κείμενο έχει της Οκτωήχου.
// Μόνο όπου το Δοξαστικόν (ή τα απόστιχα) του αρχικού κειμένου είναι τα ίδια με του Μηναίου, ώστε να είναι η ίδια ακολουθία.
// Χρήση: node scripts/text-fixes/menaion-vespers.cjs <φάκελος με MM-DD.html> [--write]
const fs = require('fs');
const path = require('path');
const { mono } = require('./mono.cjs');

const DIR = process.argv[2];
const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));

const decode = (s) =>
  s.replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"');
const clean = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const key = (s) =>
  mono(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^α-ω]/g, '')
    .replace(/ς/g, 'σ');

/** Τα κομμάτια του Εσπερινού του Μηναίου: { red } (τυπικό) ή { black } (κείμενο), ώς το πρώτο Απολυτίκιον. */
function tokens(page) {
  // Από την αρχή του (Μεγάλου) Εσπερινού: όχι ο Μικρός Εσπερινός των εορτών.
  const heads = [...page.matchAll(/ΕΝ Τ\S* (ΜΕΓΑΛ\S* |ΜΙΚΡ\S* )?ΕΣΠΕΡΙΝ/g)];
  const head = [...heads].reverse().find((m) => /ΜΕΓΑΛ/.test(m[0])) ?? [...heads].reverse().find((m) => !/ΜΙΚΡ/.test(m[0]));
  // Οι αλλαγές γραμμής (και μέσα στα κόκκινα) ως «¶»· μετά τα κόκκινα και τα μαύρα με τη σειρά τους.
  const html = (head ? page.slice(head.index) : page).replace(/<span class="break">\s*<\/span>|<\/p>/g, '¶');
  const out = [];
  const push = (kind, s) => {
    for (const part of s.split('¶')) {
      const c = clean(part);
      if (c) out.push({ [kind]: c });
    }
  };
  const re = /<span class="color-red">([\s\S]*?)<\/span>/g;
  let last = 0;
  let m;
  while ((m = re.exec(html))) {
    push('black', html.slice(last, m.index));
    push('red', m[1]);
    last = re.lastIndex;
  }
  push('black', html.slice(last));
  const end = out.findIndex((x) => x.red && /Ἀπολυτίκιο[νv]/.test(x.red));
  return end > 0 ? out.slice(0, end) : out;
}

const TONES = { "α'": 'α΄', "β'": 'β΄', "γ'": 'γ΄', "δ'": 'δ΄', "πλ. α'": 'πλ. α΄', "πλ. β'": 'πλ. β΄', 'βαρὺς': 'βαρύς', "πλ. δ'": 'πλ. δ΄' };

/** Οι ύμνοι ενός μέρους: { label, tone, text }. */
function hymns(toks) {
  const out = [];
  let tone = null;
  let next = null;
  let verse = false;
  for (const x of toks) {
    const s = x.red ?? x.black;
    // Ο στίχος των αποστίχων («Στίχ.» και το κείμενό του): όχι ύμνος.
    if (x.red && /^Ε?Στίχ/.test(x.red)) {
      verse = true;
      continue;
    }
    if (verse && x.black) {
      verse = false;
      continue;
    }
    const t = /Ἦχος (πλ\. [αβδ]|[αβγδ]|βαρ[ὺύ]ς)['´΄]?/.exec(s);
    if (t) tone = TONES[/βαρ/.test(t[1]) ? 'βαρὺς' : t[1] + "'"] ?? tone;
    if (/^(Δόξα|Καὶ νῦν|Θεοτοκίον|Σταυροθεοτοκίον|Δοξαστικὸν)/.test(s)) {
      if (/^Δόξα[\s\S]*Καὶ νῦν/.test(s)) next = 'Δόξα Και νυν';
      else if (/Καὶ νῦν|Θεοτοκίον/.test(s)) next = /Σταυροθεοτοκίον/.test(s) ? 'Σταυροθεοτοκίον' : 'Θεοτοκίον';
      else if (next !== 'Θεοτοκίον' && next !== 'Σταυροθεοτοκίον') next = 'Δοξαστικόν';
      if (x.black && x.black.length < 40) continue;
    }
    if (x.black && x.black.length >= 40 && !/^Στίχ/.test(x.black)) {
      out.push({ label: next ?? 'Ιδιόμελον', tone, text: x.black });
      next = null;
    }
  }
  return out;
}

module.exports = { tokens, hymns, key };
if (require.main === module) main();

function main() {
const report = { lite: [], theotokion: [], skipped: [] };
for (const [date, day] of Object.entries(data.days)) {
  const full = day.vespers?.full;
  if (!full) continue;
  const file = path.join(DIR, date.slice(5) + '.html');
  if (!fs.existsSync(file)) continue;
  const toks = tokens(fs.readFileSync(file, 'utf8'));
  const iLite = toks.findIndex((x) => x.red && /Εἰς τὴν Λιτ[ὴή]ν/.test(x.red));
  const iApo = toks.findIndex((x, i) => i > iLite && x.red && /Εἰς τὸν Στίχ/.test(x.red));
  if (iApo < 0) continue;
  const apo = hymns(toks.slice(iApo));
  const aposticha = full.find((p) => p.section === 'aposticha');
  if (!aposticha) continue;
  const ownHymns = aposticha.items.filter((x) => x.kind === 'hymn');
  // Η ίδια ακολουθία: ένας τουλάχιστον ύμνος των αποστίχων ίδιος (αρχή του κειμένου).
  const same = ownHymns.some((x) => apo.some((h) => key(h.text).slice(0, 30) === key(x.text ?? '').slice(0, 30)));
  if (!same) {
    if (iLite > 0) report.skipped.push(date);
    continue;
  }
  // 2. Θεοτοκίον αποστίχων
  const bi = aposticha.items.findIndex((x) => x.kind === 'bothnow');
  const dTheo = bi >= 0 ? aposticha.items.slice(bi + 1).find((x) => x.kind === 'hymn') : null;
  // Το Θεοτοκίον του Μηναίου: αμέσως μετά το Δοξαστικόν που είναι ίδιο με του αρχικού κειμένου.
  const dDox = bi >= 0 ? aposticha.items.slice(0, bi).reverse().find((x) => x.kind === 'hymn') : null;
  const iDox = dDox ? apo.findIndex((h) => key(h.text).slice(0, 30) === key(dDox.text ?? '').slice(0, 30)) : -1;
  // (και ένα από τα απόστιχα πριν από αυτό ίδιο: τα απόστιχα του Μηναίου, όχι άλλο μέρος της σελίδας)
  const sameApo = iDox > 0 && apo.slice(0, iDox).some((h) => ownHymns.some((x) => x !== dDox && key(h.text).slice(0, 30) === key(x.text ?? '').slice(0, 30)));
  const menTheo = sameApo && apo[iDox + 1] && /Θεοτοκίον/.test(apo[iDox + 1].label) ? apo[iDox + 1] : null;
  const both = apo.some((h) => h.label === 'Σταυροθεοτοκίον'); // Θεοτοκίον και Σταυροθεοτοκίον: κατά την ημέρα, όπως το αρχικό κείμενο.
  if (menTheo && !both && dTheo && dTheo.label === 'Θεοτοκίον' && dTheo.book === 'Οκτώηχος' && key(menTheo.text).slice(0, 30) !== key(dTheo.text ?? '').slice(0, 30)) {
    report.theotokion.push(`${date}: ${(dTheo.text ?? '').slice(0, 30)} → ${mono(menTheo.text).slice(0, 30)}`);
    Object.assign(dTheo, { label: menTheo.label, book: 'Μηναίον', text: mono(menTheo.text) });
    if (menTheo.tone) dTheo.tone = menTheo.tone;
  }
  // 1. Λιτή: μόνο με Είσοδο, και μία φορά.
  const entrance = full.some((p) => p.section === 'entrance' && p.items.some((x) => x.kind === 'say' && /^Σοφία\. Ορθοί/.test(x.text ?? '')));
  if (iLite > 0 && entrance && !full.some((p) => p.section === 'litia')) {
    const lite = hymns(toks.slice(iLite, iApo));
    if (lite.length) {
      const items = [];
      for (const h of lite) {
        if (h.label === 'Δοξαστικόν') items.push({ kind: 'glory' });
        if (h.label === 'Δόξα Και νυν') items.push({ kind: 'glorybothnow' });
        if (/Θεοτοκίον/.test(h.label)) items.push({ kind: lite.some((x) => x.label === 'Δοξαστικόν') ? 'bothnow' : 'glorybothnow' });
        items.push({ kind: 'hymn', label: h.label === 'Ιδιόμελον' ? 'Στιχηρά ιδιόμελα' : h.label === 'Δόξα Και νυν' ? 'Δοξαστικόν' : h.label, tone: h.tone ?? undefined, book: 'Μηναίον', role: 'X', text: mono(h.text) });
      }
      full.splice(full.indexOf(aposticha), 0, { section: 'litia', items });
      report.lite.push(`${date}: ${lite.length}`);
    }
  }
}
console.log('Λιτή:', report.lite.length, report.lite.join(' | '));
console.log('Θεοτοκίον:', report.theotokion.length);
for (const s of report.theotokion) console.log('  ' + s);
console.log('Λιτή χωρίς ίδια ακολουθία (παραλείπεται):', report.skipped.join(' '));
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
}
