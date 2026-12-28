// Το δικό του απολυτίκιο του Αγίου, όπου το Μηναίο δίνει κοινό («Ὁ Μάρτυς σου Κύριε», «Ταῖς τῶν δακρύων») ή τίποτα (και
// λέγεται της ημέρας): όπως ψάλλεται στις ενορίες (Πατάπιος, Μηνάς και Καλλικέλαδος, Στέφανος ο Νέος και Ειρήναρχος).
// Κείμενα στο own-apolytikia.json, το καθένα σε δύο ελληνικές πηγές (source).
// Προεπιλογή παντού του Μηναίου (ή της ημέρας), όπως στα Δίπτυχα 2026 και 2027· το δικό του σε δεύτερη καρτέλα,
// «Έτερον» όπου το Μηναίο έχει δικό του (κάρτες «Απολυτίκιον · Του Μηναίου» / «Απολυτίκιον · Έτερον»).
//  - Εσπερινός: το δικό του στην καρτέλα της επιλογής (apolytikionChoice).
//    Όπου η δεύτερη καρτέλα είναι ήδη άλλου Αγίου (16/12, 19/2, 11/6: alt-apolytikia.cjs), του Μηναίου σε τρίτη (common).
//  - Όρθρος («Θεὸς Κύριος», τέλος) και Λειτουργία: στη θέση του κοινού. Όπου λέγεται της ημέρας, στη Λειτουργία μετά από αυτό.
//    Του Μηναίου μένει στη δεύτερη καρτέλα (menaionApolytikia).
//  - Το θεοτοκίο στον ήχο του τελευταίου απολυτικίου: ίδια θέση και ημέρα του πίνακα της Οκτωήχου (theotokia.json).
// Δεν πειράζονται: όσα έχουν δικό τους στο Μηναίο (και οι Στυλίτες: 11/12 ψάλθηκε αυτό), Κυριακές του Τριωδίου.
// Μετά το alt-apolytikia.cjs. Χρήση: node scripts/text-fixes/own-apolytikia.cjs [--write]
const fs = require('fs');
const path = require('path');

const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));
const OWN = JSON.parse(fs.readFileSync(path.join(__dirname, 'own-apolytikia.json'), 'utf8'));
/** «G|ήχος|ημέρα» (Εσπερινός, «Θεὸς Κύριος») και «E|ήχος|ημέρα» (τέλος του Όρθρου)· M T W R F, A: Σάββατο και Κυριακή. */
const THEOTOKIA = JSON.parse(fs.readFileSync(path.join(__dirname, 'theotokia.json'), 'utf8'));

const key = (s) => s.normalize('NFD').replace(/[^\p{L}]/gu, '').toLowerCase().replace(/ς/g, 'σ');
const isTheotokion = (x) => /^Θεοτοκίον/.test(x?.label ?? '');
const isHymn = (x) => x?.kind === 'hymn';
const full = (svc, section) => (svc?.full ?? []).filter((p) => p.section === section);

/** Τα θεοτοκία όπως είναι ήδη γραμμένα στην εφαρμογή (ίδιο κείμενο παντού). */
const written = new Map();
for (const d of Object.values(data.days))
  for (const p of [...full(d.vespers, 'apolytikia'), ...full(d.matins, 'god-is-the-lord'), ...full(d.matins, 'doxology')])
    for (const x of p.items) if (isHymn(x) && isTheotokion(x)) written.set(key(x.text).slice(0, 60), x);

/** Το θεοτοκίο του νέου ήχου, στην ίδια θέση του πίνακα με το τωρινό. */
function retone(date, theotokion, tone, service) {
  if (theotokion.tone === tone) return theotokion;
  const day = 'AMTWRFA'[new Date(`${date}T00:00Z`).getUTCDay()];
  const now = Object.keys(THEOTOKIA).filter((k) => key(THEOTOKIA[k]).slice(0, 40) === key(theotokion.text).slice(0, 40));
  // (Το Σαββατιάτικο λέγεται και σε εορτάσιμες μέσα στην εβδομάδα: μένει στην ίδια θέση.)
  const slot = now.some((k) => k.endsWith(`|${day}`)) ? day : now.some((k) => k.endsWith('|A')) ? 'A' : day;
  if (!now.length) console.log(`  ${date} ${service}: εκτός πίνακα, της ημέρας · ${theotokion.text.slice(0, 60)}`);
  const text = THEOTOKIA[`${service === 'τέλος' ? 'E' : 'G'}|${tone}|${slot}`];
  if (!text) throw new Error(`${date} ${service}: θεοτοκίο ${theotokion.tone} → ${tone}: ${theotokion.text}`);
  const same = written.get(key(text).slice(0, 60));
  return { kind: 'hymn', text: same?.text ?? text, label: 'Θεοτοκίον', tone, ...(same?.melody ? { melody: same.melody } : {}), book: 'Οκτώηχος', role: 'X' };
}

const toHymn = (h, label) => ({ kind: 'hymn', text: h.text, label, tone: h.tone, melody: h.melody, role: 'X' });
const matches = (x, h) => isHymn(x) && ((h.from && x.text.startsWith(h.from)) || x.text === h.text);

/**
 * Όπου το Μηναίο έχει δικό του απολυτίκιο, οι δύο κάρτες δε λένε και οι δύο «Του Αγίου»: «Απολυτίκιον · Του Μηναίου» και
 * «Απολυτίκιον · Έτερον» (όπως τα βιβλία το δεύτερο απολυτίκιο), με τις ίδιες καρτέλες. «Το αυτό» μένει.
 */
// (Μόνο οι γενικές: «Του Αγίου», «Του Μάρτυρος»· όχι με όνομα, π.χ. «Του Αγ. Βονιφατίου».)
const relabel = (label = '', as) =>
  /^Απολυτίκιον\. /.test(label) || /^(Του|Της|Των) [^ .]+$/.test(label) ? `Απολυτίκιον. ${as}` : label;
/** Του Μηναίου όσα θα αλλάξουν με το δικό του (στη θέση τους). */
const markMenaion = (day, list) =>
  Array.isArray(list) &&
  list.forEach((x, i) => {
    if (day.hymns.some((h) => (h.from && matches(x, h)) || (h.replaces && x.text?.startsWith(h.replaces))))
      list[i] = { ...x, label: relabel(x.label, 'Του Μηναίου') };
  });

/** Τα ίδια στοιχεία με τα δικά τους απολυτίκια, και το θεοτοκίο στον ήχο του τελευταίου. count: πόσα άλλαξαν. */
function swap(day, items, service) {
  let count = 0;
  let tone;
  const out = items.map((x) => {
    const h = day.hymns.find((own) => matches(x, own));
    if (h) {
      count++;
      tone = h.tone;
      return toHymn(h, relabel(x.label, 'Έτερον'));
    }
    if (isHymn(x)) {
      if (isTheotokion(x) && count) return retone(day.date, x, tone, service);
      tone = x.tone;
    }
    return x;
  });
  return { items: out, count };
}

/** Απολυτίκια της ημέρας (εβδομάδας) → μόνο του Αγίου, με το θεοτοκίο τους. twice: «Δόξα· Το αυτό· Και νυν» (Όρθρος). */
function only(day, items, twice, service) {
  const h = day.hymns[0];
  const theotokion = retone(day.date, items.at(-1), h.tone, service);
  const first = toHymn(h, `Απολυτίκιον. ${h.label}`);
  return twice
    ? [first, { kind: 'glory' }, toHymn(h, 'Το αυτό'), { kind: 'bothnow' }, theotokion]
    : [first, { kind: 'glorybothnow' }, theotokion];
}

/** Το κομμάτι των απολυτικίων: από το πρώτο ώς το θεοτοκίο. */
function range(items, from = 0) {
  const start = items.findIndex((x, i) => i >= from && isHymn(x));
  let end = start;
  while (end < items.length && !isTheotokion(items[end])) end++;
  if (start < 0 || end >= items.length) throw new Error('απολυτίκια');
  return [start, end + 1];
}

/** Η αρχή των απολυτικίων στο τέλος του Όρθρου: μετά τον τελευταίο ύμνο των αποστίχων (θεοτοκίο) έρχεται αμέσως ύμνος. */
function endOfMatins(items) {
  const last = items.map(isHymn).lastIndexOf(true);
  let i = last;
  while (i > 0 && (isHymn(items[i - 1]) ? !isHymn(items[i]) : /^(glory|bothnow|glorybothnow)$/.test(items[i - 1].kind))) i--;
  return i;
}

for (const day of OWN) {
  const { date, tab } = day;
  const d = data.days[date];
  const weekday = !day.hymns[0].from;
  const log = [];
  const check = (n, what) => {
    log.push(`${what}:${n}`);
    if (!n && !/Λειτουργία|τέλος/.test(what)) throw new Error(`${date} ${what}: δεν βρέθηκε`);
  };

  // Ό,τι είχε αλλάξει προηγούμενη εκτέλεση, πάλι όπως στο Μηναίο.
  const before = d.menaionApolytikia;
  // (original: όπως ήταν πριν από τις διορθώσεις των Διπτύχων του diptycha-vespers.py, π.χ. 19/12.)
  for (const m of before?.matins ?? []) d.matins.full[m.part].items.splice(m.at, m.count, ...(m.original ?? m.items));
  if (before?.liturgy.antiphon3) d.liturgy.antiphons[2] = before.liturgy.antiphon3;
  if (before?.liturgy.entrance) d.liturgy.entrance = before.liturgy.entranceOriginal ?? before.liturgy.entrance;
  if (!weekday) {
    for (const p of [...full(d.matins, 'god-is-the-lord'), ...full(d.matins, 'doxology')]) markMenaion(day, p.items);
    markMenaion(day, d.liturgy?.antiphons?.[2]?.items ?? d.liturgy?.antiphons?.[2]);
    markMenaion(day, d.liturgy?.entrance);
  }
  const menaion = structuredClone({ matins: d.matins?.full ?? [], liturgy: d.liturgy ?? {} });

  // Εσπερινός
  const part = full(d.vespers, 'apolytikia')[0];
  const [a, b] = [part.items.findIndex(isHymn), part.items.map(isHymn).lastIndexOf(true) + 1];
  const other = d.vespers.apolytikionChoice;
  if (!weekday) markMenaion(day, other?.common?.items ?? part.items);
  const base = other?.common?.items ?? part.items.slice(a, b);
  const r = weekday ? { items: only(day, base, false, 'Εσπερινός'), count: 1 } : swap(day, base, 'Εσπερινός');
  check(r.count, 'Εσπερινός');
  if (other && !other.own) {
    part.items.splice(a, b - a, ...r.items);
    other.items = swap(day, other.items, 'Εσπερινός').items;
    if (day.labels) other.labels = day.labels;
    other.common = { label: weekday ? 'Της ημέρας' : 'Του Μηναίου', items: base };
  } else {
    d.vespers.apolytikionChoice = { labels: [weekday ? 'Της ημέρας' : 'Του Μηναίου', weekday ? tab : 'Έτερον'], keywords: [], items: r.items, own: true };
  }

  // Όρθρος
  for (const [section, what] of [['god-is-the-lord', 'Θεὸς Κύριος'], ['doxology', 'τέλος']]) {
    let count = 0;
    for (const p of full(d.matins, section)) {
      if (weekday) {
        const [s, e] = range(p.items, section === 'god-is-the-lord' ? 0 : endOfMatins(p.items));
        p.items.splice(s, e - s, ...only(day, p.items.slice(s, e), section === 'god-is-the-lord', what));
        count++;
      } else {
        const m = swap(day, p.items, what);
        p.items = m.items;
        count += m.count;
      }
    }
    check(count, what);
  }

  // Λειτουργία
  let count = 0;
  const { antiphons, entrance } = d.liturgy ?? {};
  for (const list of [antiphons?.[2]?.items ?? antiphons?.[2], entrance]) {
    if (!Array.isArray(list)) continue;
    const at = list.findIndex((x) => x.kind === 'church');
    if (weekday && list === entrance && !list.some((x) => matches(x, day.hymns[0]) || day.hymns.some((h) => h.replaces && x.text?.startsWith(h.replaces)))) {
      list.splice(at, 0, toHymn(day.hymns[0], day.hymns[0].label));
      count++;
    } else {
      list.forEach((x, i) => {
        const h = day.hymns.find((own) => matches(x, own) || (own.replaces && x.text?.startsWith(own.replaces)));
        if (!h) return;
        list[i] = toHymn(h, weekday ? x.label : relabel(x.label, 'Έτερον'));
        count++;
      });
    }
  }
  check(count, 'Λειτουργία');

  // Του Μηναίου, για τις καρτέλες του Όρθρου και της Λειτουργίας: μόνο όσα διαφέρουν.
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const patches = menaion.matins.flatMap((p, i) => {
    const [own, old] = [d.matins.full[i].items, p.items];
    if (same(own, old)) return [];
    let at = 0;
    while (same(own[at], old[at])) at++;
    let tail = 0;
    while (tail < Math.min(own.length, old.length) - at && same(own.at(-1 - tail), old.at(-1 - tail))) tail++;
    return [{ part: i, at, count: own.length - tail - at, items: old.slice(at, old.length - tail) }];
  });
  const { antiphons: oldAntiphons, entrance: oldEntrance } = menaion.liturgy;
  d.menaionApolytikia = {
    labels: [weekday ? 'Της ημέρας' : 'Του Μηναίου', weekday ? tab : 'Έτερον'],
    matins: patches,
    liturgy: {
      ...(same(oldAntiphons?.[2], d.liturgy?.antiphons?.[2]) ? {} : { antiphon3: oldAntiphons[2] }),
      ...(same(oldEntrance, d.liturgy?.entrance) ? {} : { entrance: oldEntrance }),
    },
  };
  console.log(date, log.join(' '), '·', r.items.map((x) => (isHymn(x) ? `${x.label} (${x.tone})` : x.kind)).join(' / '));
}
if (process.argv.includes('--write')) fs.writeFileSync(TEXTS, JSON.stringify(data));
