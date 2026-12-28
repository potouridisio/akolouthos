// Η τάξη των Διπτύχων της Εκκλησίας της Ελλάδος 2026 (1/11 - 31/12) και 2027 (1/1 - 30/6): αναγνώσματα, κοινωνικά και κοντάκια της Λειτουργίας
// όπου οι φυλλάδες είχαν άλλα (π.χ. ανάγνωσμα του αγίου αντί της ημέρας). Τα κείμενα των περικοπών (diptycha.json)
// είναι από τα λειτουργικά βιβλία της Εκκλησίας της Ελλάδος (Απόστολος, Ευαγγέλιον).
// Ανά ημέρα: apostle/gospel (αναφορά, τίτλος, κείμενο)· prokeimenon: η ημέρα από όπου παίρνει προκείμενον και αλληλουιάριον·
// communionHymn· akathist: κοντάκιο «Τῇ ὑπερμάχῳ»· kontakion: η ημέρα με το ίδιο κοντάκιο· saints: «Μετὰ τῶν ἁγίων» πριν από το κοντάκιο (Σάββατα με Αλληλούια)·
// kontakionLabel: το κοντάκιο μένει της ημέρας (19/12) και δεν γίνεται προεόρτιο· feastApolytikion: 27/12, Δόξα του Αγίου, Καὶ νῦν της εορτής·
// spring: κοντάκιο της Ζωοδόχου Πηγής· keepGospel: με άλλο προκείμενον, το ίδιο Ευαγγέλιο· liturgyFrom: η ημέρα από όπου παίρνει όλη τη Λειτουργία· *Label: μόνο η αναφορά. Χρήση: node scripts/text-fixes/diptycha.cjs [--write]
const fs = require('fs');
const path = require('path');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));
const DAYS = JSON.parse(fs.readFileSync(path.join(__dirname, 'diptycha.json'), 'utf8'));
const clone = (x) => JSON.parse(JSON.stringify(x));

const isTitle = (x) => x.kind === 'say' && /τὸ ἀνάγνωσμα\.$/.test(x.text);
const isGospelStart = (x) => x.kind === 'say' && /Ἀκούσωμεν τοῦ ἁγίου Εὐαγγελίου/.test(x.text ?? '');

/** Βάζει την περικοπή στον Απόστολο (source apostle) ή στο Ευαγγέλιο (gospel). */
function setReading(readings, source, reading, date) {
  const split = readings.findIndex(isGospelStart);
  const part = source === 'apostle' ? readings.slice(0, split) : readings.slice(split);
  const title = part.find(isTitle);
  const label = part.find((x) => x.kind === 'heading' && x.source === source);
  const text = part.find((x) => x.kind !== 'heading' && x.source === source);
  if (split < 0 || !title || !label || !text) throw new Error(`${date}: δεν βρέθηκε το ανάγνωσμα ${source}`);
  title.text = reading.title;
  label.text = reading.label;
  text.text = reading.text;
}

/** Βάζει την αναφορά πάνω από το κείμενο, όπου λείπει ή είναι λάθος. */
function setLabel(items, source, label, textStart) {
  const heading = items.find((x) => x.kind === 'heading' && x.source === source);
  if (heading) {
    heading.text = label;
    return;
  }
  const i = items.findIndex((x) => x.source === source || (x.text ?? '').startsWith(textStart));
  if (i < 0) throw new Error(`δεν βρέθηκε το κείμενο για «${label}»`);
  items.splice(i, 0, { kind: 'heading', text: label, source });
}

let changed = 0;
for (const [date, fix] of Object.entries(DAYS)) {
  const day = data.days[date];
  const before = JSON.stringify(day);
  if (fix.liturgyFrom && !day.liturgy) day.liturgy = clone(data.days[fix.liturgyFrom].liturgy);
  const lit = day.liturgy;
  if (fix.prokeimenon) {
    const old = lit.readings;
    lit.readings = clone(data.days[fix.prokeimenon].liturgy.readings);
    if (fix.keepGospel) {
      lit.readings.splice(lit.readings.findIndex(isGospelStart), Infinity, ...old.slice(old.findIndex(isGospelStart)));
    }
  }
  if (fix.apostle) setReading(lit.readings, 'apostle', fix.apostle, date);
  if (fix.gospel) setReading(lit.readings, 'gospel', fix.gospel, date);
  if (fix.apostleLabel) setLabel(lit.readings, 'apostle', fix.apostleLabel);
  if (fix.gospelLabel) setLabel(lit.readings, 'gospel', fix.gospelLabel);
  if (fix.matinsGospelLabel) {
    const part = day.matins.full.find((p) => p.items.some((x) => isTitle(x)));
    setLabel(part.items, 'gospel', fix.matinsGospelLabel, 'Εἶπεν ὁ Κύριος');
  }
  if (fix.communionHymn) lit.communionHymn = fix.communionHymn;
  if (fix.feastApolytikion) {
    const feast = lit.entrance.find((x) => x.label === 'Απολυτίκιον της Εορτής');
    const last = (x) => x.label === 'Των Θεοπατόρων' && x.text.startsWith('Εὐαγγελίζου');
    for (const { items } of [...day.vespers.full, ...day.matins.full]) {
      const i = items.findIndex((x, n) => last(x) && items[n - 1].kind === 'bothnow');
      if (i < 0) continue;
      const [ancestors] = items.splice(i, 1, clone(feast));
      items.splice(i - 3, 0, ancestors);
    }
  }
  for (const entrance of [lit?.entrance, day.menaionApolytikia?.liturgy?.entrance]) {
    if (!entrance) continue;
    const church = entrance.findIndex((x) => x.kind === 'church');
    if (fix.kontakion) {
      const from = data.days[fix.kontakion].liturgy.entrance;
      entrance.splice(church + 1, Infinity, ...clone(from.slice(from.findIndex((x) => x.kind === 'church') + 1)));
    }
    if (fix.kontakionLabel) entrance[church + 1].label = fix.kontakionLabel;
    if (fix.spring && !entrance.some((x) => x.text?.startsWith('Ἐξ ἀκενώτου'))) {
      const k = day.matins.full.flatMap((p) => p.items).find((x) => x.text?.startsWith('Ἐξ ἀκενώτου'));
      const pascha = entrance.findIndex((x) => x.text?.startsWith('Εἰ καὶ ἐν τάφῳ'));
      entrance.splice(pascha, 0, { ...clone(k), label: 'Κοντάκιον. Της Θεοτόκου' });
    }
    if (fix.akathist && !entrance.some((x) => x.text?.startsWith('Τῇ ὑπερμάχῳ'))) {
      const { text } = data.days['2027-04-17'].matins.full.flatMap((p) => p.items).find((x) => x.text?.startsWith('Τῇ ὑπερμάχῳ'));
      entrance.push({ kind: 'hymn', text, label: 'Κοντάκιον', tone: 'πλ. δ΄', melody: 'Αυτόμελον', book: 'Τριώδιον', role: 'X' });
    }
    if (fix.saints && !entrance.some((x) => x.text?.startsWith('Μετὰ τῶν Ἁγίων'))) {
      const { text } = data.days['2027-03-06'].liturgy.entrance.find((x) => x.text?.startsWith('Μετὰ τῶν Ἁγίων'));
      entrance.splice(church + 1, 0, { kind: 'hymn', text, label: 'Κοντάκιον. Των Κεκοιμημένων', tone: 'πλ. δ΄', book: 'Τριώδιον', role: 'X' });
    }
  }
  if (JSON.stringify(day) !== before) {
    changed++;
    console.log(date, Object.keys(fix).join(', '));
  }
}

// Το κοντάκιο είναι κάρτα όπως τις άλλες ημέρες, και όταν είναι κοινό (Προστασία, Μετὰ τῶν Ἁγίων)
const COMMON = { 'Προστασία τῶν': 'β΄', 'Μετὰ τῶν Ἁγίων': 'πλ. δ΄' };
for (const [date, day] of Object.entries(data.days)) {
  for (const entrance of [day.liturgy?.entrance, day.menaionApolytikia?.liturgy?.entrance]) {
    entrance?.forEach((x, i) => {
      const start = Object.keys(COMMON).find((k) => x.kind === 'say' && x.text.startsWith(k));
      if (!start) return;
      entrance[i] = { kind: 'hymn', text: x.text, label: 'Κοντάκιον', tone: COMMON[start], book: 'Ωρολόγιον', role: 'X' };
      changed++;
      console.log(date, 'κοντάκιο', start);
    });
  }
}

// Οι αναφορές της Α΄ Ιωάννου λένε μόνο «Ιωάν.», όπως του Ευαγγελίου
for (const [date, day] of Object.entries(data.days)) {
  const readings = day.liturgy?.readings ?? [];
  if (!readings.some((x) => x.text === 'Καθολικῆς Α΄ Ἐπιστολῆς Ἰωάννου τὸ ἀνάγνωσμα.')) continue;
  const label = readings.find((x) => x.kind === 'heading' && x.source === 'apostle');
  if (label?.text.startsWith('Ιωάν.')) {
    label.text = `Α΄ ${label.text}`;
    changed++;
    console.log(date, label.text);
  }
}

// «Ἆρόν σου» με υπογεγραμμένη αντί για περισπωμένη
for (const item of [data.days['2026-12-20']].flatMap((d) => d.matins.full.flatMap((p) => p.items))) {
  if (!item.text?.includes('ᾆρόν')) continue;
  item.text = item.text.replaceAll('ᾆρόν', 'Ἆρόν');
  changed++;
}

console.log(`Ημέρες που αλλάζουν: ${changed}`);
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
