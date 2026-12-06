// Τα κείμενα του DCS ανά λειτουργική ημέρα → src/data/imported/dcs.json (από το scripts/dcs/update.mjs).
// { days: { 'YYYY-MM-DD' (λειτουργική ημέρα): { vespers: { lordIHaveCried, aposticha, apolytikia } } } }
// Κάθε στοιχείο: { kind: 'verse'|'hymn'|'glory'|'bothnow'|'glorybothnow', text?, label?, tone?, melody?, book? }
const fs = require('fs');
const path = require('path');
// Η «ροή» των σελίδων του DCS, στο .cache/dcs (scripts/dcs/update.mjs).
const dir = path.resolve(__dirname, '../../.cache/dcs');
const out = path.resolve(__dirname, '../../src/data/imported/dcs.json');
const BOOK = { 'Του Μηναίου': 'Μηναίον', 'Της Οκτωήχου': 'Οκτώηχος', 'Του Τριωδίου': 'Τριώδιον', 'Του Πεντηκοσταρίου': 'Πεντηκοστάριον', 'Του Ωρολογίου': 'Ωρολόγιον' };
// Η ημέρα του αρχείου που διαβάζεται (για το βιβλίο του κινητού κύκλου: Τριώδιον ή Πεντηκοστάριον).
let curIso, curSvc;
const parse = (file) => (
  (curIso = path.basename(file).slice(0, 10)),
  (curSvc = path.basename(file).slice(11, 13)),
  withActors(fs.readFileSync(file, 'utf8').split('\n').map((l) => l.match(/^\[([^\]]*)\] \{([^}]*)\} (.*)$/)).filter(Boolean).map((m) => ({ cls: m[1], keys: m[2], text: place(m[3].replace(/[«»]/g, '').trim()) }))));
/** Ο τόπος της δέησης από τις ρυθμίσεις (πόλις, κώμη, νήσος ή μονή), όπως ο επίσκοπος: {PLACE_GEN}, {PLACE_DAT}, {PLACE_ACC}. */
const place = (t) => t
  .replace(/της πόλεως \(ή της αγίας μονής\) ταύτης/g, '{PLACE_GEN}')
  .replace(/την πόλιν \(ή την αγίαν μονήν\) ταύτην/g, '{PLACE_ACC}')
  .replace(/εν τη πόλει ταύτη/g, 'εν {PLACE_DAT}')
  .replace(/και την πόλιν ταύτην/g, 'και {PLACE_ACC}')
  // Η δέηση για τον επίσκοπο όπως στη Λειτουργία των ελληνικών κειμένων (glt.goarch.org, proseyxi.com): το «και πάσης
  // της εν Χριστώ ημών αδελφότητος» ανήκει στην επόμενη («υπέρ των αδελφών ημών…»), όχι και σε αυτήν.
  .replace(/(υπέρ του [Αα]ρχιεπισκόπου ημών \(δείνος\))[,.] και πάσης της εν Χριστώ ημών αδελφότητος/g, '$1')
  // Τα μνημόσυνα της Αμερικής (Οικουμενικό Πατριαρχείο, Αρχιεπισκοπή, Πρόεδρος) στην ελλαδική μορφή, όπως στις δικές μας
  // δεήσεις: η μυστική ευχή «Μνήσθητι, Κύριε, της πόλεως, εν ή παροικούμεν» της Λειτουργίας (myriobiblos.gr) και οι
  // δεήσεις του Μεγάλου Αγιασμού.
  .replace(/της Αγίας σου Μεγάλης Εκκλησίας Κωνσταντινουπόλεως, της Ιεράς ημών Αρχιεπισκοπής, \[και της Αγίας Μητροπόλεως ταύτης,\] /g, '')
  .replace(/Υπέρ της Αγίας του Χριστού Μεγάλης Εκκλησίας Κωνσταντινουπόλεως, της Ιεράς ημών Αρχιεπισκοπής, \[της Αγίας Μητροπόλεως ταύτης,\] της πόλεως και κοινότητος ταύτης, πάσης πόλεως, χώρας/g, 'Υπέρ {PLACE_GEN}, πάσης πόλεως και χώρας')
  .replace(/Υπέρ του ευσεβούς ημών γένους, του Προέδρου, πάσης αρχής και εξουσίας εν τω κράτει ημών, και του κατά ξηράν, θάλασσαν, και αέρα φιλοχρίστου ημών στρατού,/g, 'Υπέρ του ευσεβούς ημών έθνους, πάσης αρχής και εξουσίας εν αυτώ{ARMED_FORCES},');
const addDay = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Ο ρόλος από το όνομα του DCS («ΙΕΡΕΥΣ (εκφώνως)», «ΠΡΟΕΣΤΩΣ ή ΑΝΑΓΝΩΣΤΗΣ», …). Χωρίς γνωστό όνομα: κανένας. */
function actorRole(text) {
  const a = text.replace(/\(.*\)/, '').replace(/[«»]/g, '').trim();
  if (/^(ΑΡΧΙΕΡΕΥΣ|ΙΕΡΕΥΣ)/.test(a)) return 'I';
  if (/^ΔΙΑΚΟΝΟΣ/.test(a)) return 'D';
  if (/^(ΧΟΡΟΣ|ΨΑΛΤΗΣ(?!\/))/.test(a)) return 'X';
  if (/ΑΝΑΓΝΩΣΤΗΣ/.test(a)) return 'An';
  if (/ΛΑΟΣ/.test(a)) return 'L';
  return undefined;
}
/**
 * Οι ρόλοι μόνο από το DCS: μια γραμμή παίρνει ρόλο μόνο αν το DCS γράφει από πάνω της ποιος τη λέει («ΧΟΡΟΣ», «ΙΕΡΕΥΣ»…).
 * Ο ρόλος συνεχίζει στις επόμενες παραγράφους του ίδιου λόγου (dialog, στίχοι ύμνου) και σταματά σε οτιδήποτε άλλο
 * (τίτλο, ύμνο, ανάγνωσμα). Τίποτε δεν συμπεραίνεται.
 */
function withActors(lines) {
  let cur, last, source, fresh = false;
  for (const x of lines) {
    // Το βιβλίο που έγραψε τελευταίο το DCS («Του Μηναίου», «Της Οκτωήχου»), σε όλη τη σελίδα.
    if (x.cls === 'source0' || x.cls === 'source') { const b = Object.entries(BOOK).find(([k]) => x.text.startsWith(k)); if (b) source = b[1]; }
    if (source) x.source = source;
    if (x.cls === 'actor' || x.cls === 'actorinaudible') { cur = actorRole(x.text); if (cur) last = cur; fresh = true; continue; }
    if (/^(rubric|bkmrk|bmc_|emc_|chapverse)/.test(x.cls)) continue;
    // (Το όνομα στις μυστικές γραμμές: «inaudible» με κλειδί actors, π.χ. «ΙΕΡΕΥΣ».)
    if (x.cls === 'inaudible' && /(^|,)\s*actors/.test(x.keys)) { cur = actorRole(x.text); if (cur) last = cur; fresh = true; continue; }
    if (cur) x.actor = cur;
    if (last) x.lastActor = last;
    // Τίτλος αμέσως μετά το όνομα («ΙΕΡΕΥΣ» · «Ωδήν του Θεοδόχου Συμεών» · «Νυν απολύεις…»): το όνομα ισχύει για το
    // κείμενο κάτω από τον τίτλο.
    if (fresh && /^(designation|mixed|mode|source0|source|titles)$/.test(x.cls)) continue;
    fresh = false;
    if (!/^(dialog$|dialogzero|hymnline|inaudible)/.test(x.cls)) cur = undefined;
  }
  return lines;
}

/** Το Πάσχα (Ιουλιανό, σε Γρηγοριανή ημερομηνία) ενός έτους. */
function pascha(y) {
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const m = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  return new Date(Date.UTC(y, m - 1, day + 13));
}
/** Του κινητού κύκλου: πριν από το Πάσχα Τριώδιον, από το Πάσχα Πεντηκοστάριον. */
function movableBook(iso) {
  const d = new Date(iso + 'T00:00:00Z');
  const p = pascha(d.getUTCFullYear());
  return d < p && (p - d) / 864e5 > 70 ? undefined : d < p ? 'Τριώδιον' : 'Πεντηκοστάριον';
}
/** Το βιβλίο ενός κειμένου από το κλειδί του στο DCS (me.… Μηναίον, oc.… Οκτώηχος, ho.… Ωρολόγιον, …). */
function keyBook(keys) {
  for (const k of keys.split(',')) {
    const p = k.trim().split('.')[0];
    if (p === 'me' || p === 'menaion') return 'Μηναίον';
    if (p === 'oc' || p === 'eo' || p === 'da') return 'Οκτώηχος'; // (da: της ημέρας της εβδομάδος, όπως γράφει το DCS «Της Οκτωήχου».)
    if (p === 'tr') return 'Τριώδιον';
    if (p === 'pe') return 'Πεντηκοστάριον';
    if (p === 'movable') return movableBook(curIso);
    // he: η συλλογή του DCS με ειρμούς (he.h) και αυτόμελα (he.a, κ.ά.). Τα αυτόμελα ψάλλονται από το βιβλίο της ημέρας:
    // το βιβλίο τους μόνο από την πηγή που γράφει το DCS.
    // (he.ga: τα κοινά απολυτίκια, ως απολυτίκιο των Αγίων της ημέρας: το Μηναίον, όπως στα «Βιβλία - Πηγαί» του DCS.)
    if (p === 'he') { const q = k.trim().split('.')[1]; if (q === 'h') return 'Ειρμολόγιον'; if (q === 'ga') return 'Μηναίον'; continue; }
    if (p === 'ho') return 'Ωρολόγιον';
  }
  return undefined;
}
/**
 * Μεταβλητό (κάρτα): κείμενο από βιβλίο που αλλάζει κατά ημέρα (Μηναίον, Οκτώηχος, Τριώδιον, Πεντηκοστάριον,
 * Ειρμολόγιον, τα απολυτίκια του Μηναίου στο Ωρολόγιον) και όχι το ίδιο τις περισσότερες ημέρες.
 * Τα υπόλοιπα (Φως ιλαρόν, Καταξίωσον, Νυν απολύεις, Δοξολογία, Τιμιωτέρα, Άξιόν εστιν, Ψαλμοί) είναι σταθερά.
 */
const VARIABLE_KEY = /(^|,)\s*((me|menaion|oc|eo|tr|pe|movable|he|da)\.|ho\.ho(15|23|24)\b)/;
const variable = (x) => VARIABLE_KEY.test(x.keys) && !COMMON.has(commonKey(x));
/** Τα κείμενα που είναι ίδια στις περισσότερες ημέρες μιας ακολουθίας (από όλα τα αρχεία του DCS). */
const commonKey = (x) => `${curSvc}|${x.text.slice(0, 60)}`;
const COMMON = new Set();
{
  const seen = new Map(), files = {};
  for (const f of fs.readdirSync(path.join(dir, 'flow'))) {
    const svc = f.slice(11, 13);
    files[svc] = (files[svc] ?? 0) + 1;
    const texts = new Set();
    for (const l of fs.readFileSync(path.join(dir, 'flow', f), 'utf8').split('\n')) {
      const m = l.match(/^\[(hymn|reading|prayer|heirmos)\] \{[^}]*\} (.*)$/);
      if (m) texts.add(`${svc}|${m[2].replace(/[«»]/g, '').trim().slice(0, 60)}`);
    }
    for (const t of texts) seen.set(t, (seen.get(t) ?? 0) + 1);
  }
  for (const [t, n] of seen) if (n >= files[t.slice(0, 2)] / 2) COMMON.add(t);
}
/** Το βιβλίο που γράφει το DCS για ένα κείμενο εκεί όπου του δίνει πηγή (για τις φορές που δεν τη γράφει). */
const SOURCED = new Map();
{
  const votes = new Map();
  for (const f of fs.readdirSync(path.join(dir, 'flow'))) {
    let src, justSrc = false;
    for (const l of fs.readFileSync(path.join(dir, 'flow', f), 'utf8').split('\n')) {
      const m = l.match(/^\[([^\]]*)\] \{[^}]*\} (.*)$/);
      if (!m) continue;
      const after = justSrc;
      justSrc = m[1] === 'source0' || m[1] === 'source';
      if ((m[1] === 'designation' || (m[1] === 'mixed' && /^(Δόξα|Και νυν)/.test(m[2]))) && !after) { src = undefined; continue; }
      if (m[1] === 'source0' || m[1] === 'source') { const b = Object.entries(BOOK).find(([k]) => m[2].startsWith(k)); if (b) src = b[1]; continue; }
      if (src && /^(hymn|reading|prayer|heirmos)$/.test(m[1])) {
        const k = m[2].replace(/[«»]/g, '').trim().slice(0, 60);
        const v = votes.get(k) ?? {};
        v[src] = (v[src] ?? 0) + 1;
        votes.set(k, v);
      }
    }
  }
  for (const [k, v] of votes) SOURCED.set(k, Object.entries(v).sort((a, b) => b[1] - a[1])[0][0]);
}
/** Το βιβλίο ενός κειμένου: η πηγή που γράφει το DCS εδώ, αλλιώς από το κλειδί του, αλλιώς όπου γράφει πηγή για το ίδιο κείμενο. */
// Ή από τον τίτλο του DCS, όταν ονομάζει είδος της Οκτωήχου («Απολυτίκιον Αναστάσιμον», «Εωθινόν», «Μαρτυρικόν»…),
// και «Το αυτό» ή το θεοτοκίο που κλείνει την ομάδα: το βιβλίο του προηγούμενου ύμνου (τυπώνονται μαζί).
const OCTOECHOS_LABEL = /Αναστάσιμ|Εωθιν|Μαρτυρικ|Κατανυκτικ|Σταυρώσιμ/;
const bookOf = (x, here, label, prev) =>
  here ?? keyBook(x.keys) ?? SOURCED.get(x.text.slice(0, 60)) ??
  (OCTOECHOS_LABEL.test(label ?? '') ? 'Οκτώηχος' : /^(Το αυτό|Θεοτοκίον)/.test(label ?? '') ? prev?.book : undefined);

/** Λόγος (dialog) χωρίς όνομα από πάνω στο DCS. */
function unnamedRole(x) {
  if (/(^|,)(eu|hi)\./.test(x.keys) || /^Δι᾽ ευχών/.test(x.text)) return 'I';
  if (/(^|,)bible/.test(x.keys)) return 'An';
  return x.lastActor;
}

/** Το βιβλίο ενός αναγνώσματος από το κλειδί του DCS: «le.go» Ευαγγέλιο, «le.ep» Απόστολος, αλλιώς Παλαιά Διαθήκη. */
function lection(x) {
  const m = /(^|,)le\.(go|ep|[a-z]+)/.exec(x.keys);
  return m ? `le.${m[2]}` : 'le';
}
/** Τα προκείμενα: από ποιο βιβλίο (Μηναίον, κινητός κύκλος, σταθερά). */
function verses(x) {
  const m = /(menaion|movable|liturgical)\.verses/.exec(x.keys);
  return m ? { src: `${m[1]}.verses` } : {};
}

function items(lines) {
  const res = [];
  let label = '', tone, melody, book, apart = false, justSource = false;
  for (const x of lines) {
    const t = x.text;
    const afterSource = justSource;
    justSource = x.cls === 'source0' || x.cls === 'source';
    if (x.cls === 'rubric') apart = true; // (Μετά από οδηγία, π.χ. «Μετά το τέλος της Δοξολογίας…»: νέο κείμενο.)
    if (/^(actor|rubric|bkmrk|inaudible|emc_|bmc_|dialogwithactor|dialog)/.test(x.cls)) continue;
    // (Η πηγή που γράφει το DCS ισχύει για την ομάδα της: από τον τίτλο της (πριν ή μετά από αυτόν) ώς τον επόμενο τίτλο ή
    // το «Δόξα»/«Και νυν». Οι υπότιτλοι μιας σειράς, «Στιχηρόν Α΄, Β΄…», δεν την αλλάζουν.)
    if (x.cls === 'designation') { label = t.replace(/\.$/, ''); if (!afterSource) book = undefined; continue; }
    if (x.cls === 'source0' || x.cls === 'source') { const b = Object.entries(BOOK).find(([k]) => t.startsWith(k)); if (b) book = b[1]; continue; }
    if (x.cls === 'mode') {
      const m = t.match(/^Ήχος (πλ\. [α-δ]΄|[α-δ]΄|βαρύς)\.?\s*(.*?)\.?$/);
      if (m) { tone = m[1]; melody = m[2] || undefined; } else { tone = t.replace(/^Ήχος\s*/, '').replace(/\.$/, ''); melody = undefined; }
      continue;
    }
    if (x.cls === 'mixed') {
      if (/^(Δόξα|Και νυν)/.test(t) && !afterSource) book = undefined;
      if (/^Δόξα· και νυν/.test(t)) { res.push({ kind: 'glorybothnow' }); label = t.replace(/^Δόξα· και νυν\.\s*/, '').replace(/\.$/, '') || 'Δόξα… Και νυν…'; }
      else if (/^Δόξα/.test(t)) { res.push({ kind: 'glory' }); label = t.replace(/^Δόξα\.\s*/, '').replace(/\.$/, '') || 'Δοξαστικόν'; }
      else if (/^Και νυν/.test(t)) { res.push({ kind: 'bothnow' }); label = t.replace(/^Και νυν\.\s*/, '').replace(/^Ήχος.*$/, '').replace(/\.$/, '') || 'Θεοτοκίον'; }
      else label = t.replace(/\.$/, '');
      continue;
    }
    if (x.cls === 'verse') {
      if (/^(Δόξα Πατρί|Και νυν και αεί)/.test(t)) continue;
      res.push({ kind: 'verse', text: t.replace(/^Στιχ\.\s*/, ''), ...verses(x) });
      continue;
    }
    if (x.cls === 'hymn' || x.cls === 'reading' || x.cls === 'prayer' || x.cls === 'heirmos') {
      const role = x.actor ?? (x.cls === 'reading' && !tone ? 'An' : 'X');
      // Σταθερό κείμενο (όχι από βιβλίο που αλλάζει): γραμμή με τον ρόλο της, όχι κάρτα.
      // (Οι παράγραφοι ενός κειμένου του Ωρολογίου, π.χ. της Μεγάλης Δοξολογίας: ο ρόλος της πρώτης.)
      if (!variable(x)) {
        const ho = /^ho\./.test(x.keys) ? `${x.keys.split(',')[0]}|${label}|${tone}` : undefined;
        const prev = res[res.length - 1];
        const same = ho && !apart && !x.actor && prev?.kind === 'say' && prev.ho === ho;
        apart = false;
        res.push({ kind: 'say', role: same ? prev.role : role, text: t, ...(ho ? { ho } : {}) });
        continue;
      }
      // Κείμενο του Ωρολογίου σε παραγράφους (π.χ. η Μεγάλη Δοξολογία): ένα κείμενο, όχι ένα ανά παράγραφο.
      const ho = /^ho\./.test(x.keys) ? x.keys.split(',')[0] : undefined;
      const prev = res[res.length - 1];
      if (ho && !apart && prev?.kind === 'hymn' && prev.ho === ho && prev.label === (label || undefined) && prev.tone === tone && prev.actor === x.actor) { prev.text += '\n' + t; continue; }
      apart = false;
      res.push({ kind: 'hymn', text: t, label: label || undefined, tone, melody, book: bookOf(x, book, label, res.findLast((y) => y.kind === 'hymn')), role, ...(ho ? { ho } : {}), ...(x.actor ? { actor: x.actor } : {}) });
    }
  }
  return res;
}
// Γενική μετατροπή ενός τμήματος της ροής: διάλογοι με ρόλους, ψαλμοί, στίχοι και ύμνοι.
const ROLE = { ΔΙΑΚΟΝΟΣ: 'D', ΙΕΡΕΥΣ: 'I', ΧΟΡΟΣ: 'X', ΨΑΛΤΗΣ: 'X', ΛΑΟΣ: 'L', ΑΝΑΓΝΩΣΤΗΣ: 'An' };
/** Οι διαδοχικοί στίχοι ενός ύμνου (hymnlinefirst/middle/last) σε μία γραμμή «hymnline», με αλλαγές γραμμής. */
function hymnLines(lines) {
  const out = [];
  for (const x of lines) {
    const prev = out[out.length - 1];
    if (!/^hymnline/.test(x.cls)) { out.push(x); continue; }
    if (prev?.cls === 'hymnline' && !prev.closed && x.cls !== 'hymnlinefirst') {
      prev.text += '\n' + x.text;
      prev.lines++;
    } else out.push({ ...x, cls: 'hymnline', lines: 1 });
    if (x.cls === 'hymnlinelast') out[out.length - 1].closed = true;
  }
  return out;
}
const EPHREM_BOWS = 'Μετά δε ταύτας, ετέρας μικράς 12 μετανοίας, λέγοντες καθ᾽ εκάστην· «Ο Θεός, ιλάσθητί μοι τω αμαρτωλώ, και ελέησόν με». Είτα μετάνοιαν μεγάλην μίαν, λέγοντες πάλιν τον τελευταίον στίχον της ευχής:';

function flowItems(lines) {
  const res = [];
  let buf = [], secret = false, saidQuiet = false, entrance = false;
  const flush = () => { res.push(...items(buf)); buf = []; };
  for (const x of hymnLines(lines)) {
    // (Η Είσοδος του Εσπερινού: ο διάλογος και η ευχή από την εφαρμογή, όχι και του DCS.)
    if (x.cls === 'marker') { flush(); entrance = x.item.kind === 'entrancePrayer'; if (entrance && res.at(-1)?.secret) res.pop(); res.push(x.item); continue; }
    // Ύμνος σε στίχους (π.χ. «Τη υπερμάχω»): ένας ύμνος. Μόνο ο τελευταίος στίχος («…ζωήν χαρισάμενος» του χορού
    // μετά το «Χριστός ανέστη» του ιερέα, «Έπαρσις των χειρών μου»): ό,τι λέει αυτός που έχει σειρά.
    if (x.cls === 'hymnline') {
      if (x.lines > 1) buf.push({ ...x, cls: 'hymn' });
      else { flush(); res.push(x.keys.includes('liturgical.verses') ? { kind: 'refrain', text: x.text, role: x.actor ?? 'X', ...verses(x) } : { kind: 'say', role: x.actor ?? 'X', text: x.text }); }
      continue;
    }
    // Τα αιτήματα των συναπτών: διάκονος (όπου το DCS γράφει «ΙΕΡΕΥΣ», ο ιερέας στη θέση του διακόνου).
    if (x.cls === 'actor') { secret = /χαμηλοφώνως|μυστικώς/.test(x.text); saidQuiet = false; continue; }
    // («Χαμηλοφώνως» ώς τον επόμενο τίτλο ή σελιδοδείκτη, αφού ειπωθεί κάτι: π.χ. η ευχή «Έλλαμψον», όχι και το
    // Ευαγγέλιο από κάτω, που το DCS δεν γράφει ποιος το λέει.)
    if (secret && saidQuiet && /^(designation|bkmrk)/.test(x.cls)) secret = false;
    // Οι στίχοι των ψαλμών που το DCS σημειώνει «inaudible» (π.χ. ο 140 και ο 141 ως το «Ρύσαί με» στο «Κύριε εκέκραξα»,
    // οι Αίνοι): λέγονται στις ενορίες, όπως στα βιβλία. Στίχοι, όπως οι άλλοι. (Όχι οι μυστικές ευχές.)
    if (!secret && x.cls === 'inaudible' && /(^|,)\s*liturgical\.verses/.test(x.keys)) { flush(); res.push({ kind: 'verse', text: x.text.replace(/^Στιχ\.\s*/, ''), ...verses(x) }); continue; }
    // Οι μυστικές ευχές (και ό,τι λέγεται χαμηλοφώνως): με την ένδειξη «μυστικώς», ο ρόλος από το DCS.
    const quiet = x.cls === 'inaudible' || (secret && /^(dialog|dialogzero|prayer|reading|hymn)$/.test(x.cls));
    if (quiet && /(^|,)\s*actors/.test(x.keys)) continue;
    if (quiet) {
      // (Οδηγίες γραμμένες ως «inaudible», π.χ. «Ή, εν συλλειτούργω, το εξής·»: όχι.)
      if (entrance || !x.text.trim() || /^Ή,\s/.test(x.text)) continue;
      saidQuiet = true;
      flush();
      res.push({ kind: 'say', role: x.actor ?? (/(^|,)\s*(eu|hi)\./.test(x.keys) ? 'I' : x.lastActor), text: x.text.replace(/^«(.*)»$/, '$1'), secret: true });
      continue;
    }
    if (x.cls !== 'rubric' && !/^(bkmrk|bmc|emc|actor)/.test(x.cls)) entrance = false;
    // Η οδηγία ανάμεσα στα δύο «Ναι, Κύριε βασιλεύ» της Ευχής του Αγίου Εφραίμ (οι 12 μετάνοιες): αλλιώς μοιάζει επανάληψη.
    if (x.cls === 'rubric' && /ιβ Μετανοίας/.test(x.text)) { flush(); res.push({ kind: 'heading', text: EPHREM_BOWS }); continue; }
    if (secret || x.cls === 'inaudible' || x.cls === 'rubric' || /^(bkmrk|bmc|emc)/.test(x.cls)) continue;
    if (x.cls === 'dialog' || x.cls === 'dialogzero') { flush(); res.push({ kind: 'say', role: x.reader ? 'An' : x.actor ?? unnamedRole(x), text: x.text }); continue; }
    if (x.cls === 'dialogwithactor') { flush(); const m = x.text.match(/^(ΧΟΡΟΣ|ΛΑΟΣ|ΔΙΑΚΟΝΟΣ|ΙΕΡΕΥΣ|ΑΝΑΓΝΩΣΤΗΣ|ΨΑΛΤΗΣ):\s*(.*)$/); res.push({ kind: 'say', role: m ? ROLE[m[1]] : undefined, text: m ? m[2] : x.text }); continue; }
    if ((x.cls === 'designation' || x.cls === 'mixed') && /^Προκείμενον/.test(x.text)) { flush(); res.push({ kind: 'heading', text: x.text.replace(/\.$/, ''), ...(x.actor ? { role: x.actor } : {}), src: 'prokeimenon', ...(x.source ? { book: x.source } : {}) }); continue; }
    if (x.cls === 'designation' && x.keys.includes('ps')) { flush(); const p = x.text.match(/\((\d+)\)/); res.push({ kind: 'heading', text: p ? `Ψαλμός ${p[1]}` : x.text.replace(/\.$/, '') }); continue; }
    if (x.cls === 'reading' && (x.keys.includes('ps') || x.keys.includes('liturgical.verses'))) { flush(); res.push({ kind: 'read', text: x.text }); continue; }
    if (x.cls === 'chant' || ((x.cls === 'hymn') && x.keys.startsWith('liturgical.verses'))) { flush(); res.push({ kind: 'refrain', text: x.text, role: x.actor ?? 'X', ...verses(x) }); continue; }
    if (x.cls === 'reading' && x.keys.includes('le.go')) { flush(); res.push({ kind: 'say', role: x.actor ?? x.lastActor, text: x.text, src: lection(x) }); continue; }
    // Αναγνώσματα της Παλαιάς Διαθήκης (και των Προφητειών): ο αναγνώστης.
    if (x.cls === 'reading' && /(^|,)le\./.test(x.keys)) { flush(); res.push({ kind: 'read', text: x.text, ...(x.actor ? { role: x.actor } : {}), src: lection(x) }); continue; }
    // Προκείμενα των αναγνωσμάτων: τίτλος, το προκείμενο και ο στίχος.
    if (x.cls === 'readingcenter') { flush(); if (!x.keys.includes('ps')) res.push({ kind: 'heading', text: x.text.replace(/\.$/, ''), ...(/^Προκείμενον/.test(x.text) ? { src: 'prokeimenon' } : {}) }); continue; }
    if (x.cls === 'readingzero' && x.keys.includes('verses')) { flush(); res.push({ kind: 'refrain', text: x.text, role: x.actor ?? 'X', ...verses(x) }); continue; }
    // Ό,τι διαβάζεται (Συναξάριο, «Κύριε, ελέησον (3)», «Δόξα· και νυν»): ο αναγνώστης.
    if (x.cls === 'reading' && /(^|,)(sy\.|prayers|titles)/.test(x.keys)) { flush(); res.push({ kind: 'read', text: x.text, ...(/(^|,)sy\./.test(x.keys) ? { src: /(^|,)sy\.m\d/.test(x.keys) ? 'sy.me' : 'sy.mv' } : {}) }); continue; }
    // Η παραπομπή ενός αναγνώσματος («Πραξ. 1:1 – 8»): ως επικεφαλίδα.
    if (x.cls === 'chapverse' && x.keys.includes('bible')) { flush(); res.push({ kind: 'heading', text: x.text.replace(/ and /g, ' και '), src: lection(x) }); continue; }
    if (x.cls === 'chapverse') continue;
    if (x.cls === 'readingzero') { buf.push({ ...x, cls: 'reading' }); continue; }
    buf.push(x);
  }
  flush();
  // Ο οίκος με τους «Χαιρετισμούς» του (readingzero): ένα κείμενο.
  for (let i = res.length - 1; i > 0; i--) {
    const p = res[i - 1], c = res[i];
    if (p.kind === 'hymn' && c.kind === 'hymn' && /Οίκος/.test(p.label ?? '') && p.label === c.label) { p.text += '\n' + c.text; res.splice(i, 1); }
  }
  // «Φως ιλαρόν»: ο χορός, όπως στα ελληνικά βιβλία («Καὶ ὁ χορὸς ψάλλει τό· Φῶς ἱλαρόν», melodos.com). Το DCS γράφει
  // «ΚΛΗΡΟΣ ΚΑΙ ΛΑΟΣ».
  for (const x of res) if (x.kind === 'say' && /^Φως ιλαρόν/.test(x.text ?? '')) x.role = 'X';
  // «Ευλογημένη η είσοδος» του Εσπερινού: μυστικώς, όπως η ίδια φράση στη Λειτουργία, όπου το DCS γράφει «ΙΕΡΕΥΣ
  // (χαμηλοφώνως)» (στον Εσπερινό μόνο «ΙΕΡΕΥΣ»). Τα ελληνικά βιβλία (melodos.com) δεν το τυπώνουν: δεν ακούγεται.
  for (const x of res) if (x.kind === 'say' && /^Ευλογημένη η είσοδος/.test(x.text ?? '')) x.secret = true;
  // Πριν από την απόλυση: «Δόξα σοι, Χριστέ ο Θεός, η ελπίς ημών, δόξα σοι», όπως στα ελληνικά κείμενα (Ιερατικόν,
  // glt.goarch.org, myriobiblos.gr). Όχι στην αρχή της ακολουθίας («…Βασιλεύ ουράνιε») ούτε στα τροπάρια.
  res.forEach((x, i) => {
    if (x.kind !== 'say' || !/^Δόξα σοι,? (Χριστέ )?ο Θεός ημών, δόξα σοι\.$/.test(x.text ?? '')) return;
    const n = res.slice(i + 1).find((y) => y.kind !== 'say' || y.text);
    if (n && (n.kind === 'dismissal' || /^(Χριστός ο αληθινός|Ο αναστάς|Ο εν |Ο δι᾽ ημάς|Ερχόμενος ο Κύριος)/.test(n.text ?? ''))) x.text = 'Δόξα σοι, Χριστέ ο Θεός, η ελπίς ημών, δόξα σοι.';
  });
  return res;
}
// Ολόκληρη ακολουθία από τη ροή, ανά σελιδοδείκτη, με σημάδια για όσα συνθέτει η εφαρμογή: το κάθισμα του Ψαλτηρίου
// (στη θέση της οδηγίας), την Εκτενή (ελλαδική μορφή), το «Στερεώσαι» και την απόλυση. Ο Αρχιεπίσκοπος: {BISHOP}.
function fullChunks(lines) {
  // Το Μνημόσυνο (προαιρετικό, «ει έξεστι και δει») είναι άλλη ακολουθία.
  let skip = false;
  lines = lines.filter((x) => {
    if (x.cls === 'bmc_collapse' && /Μνημόσυνον/.test(x.text)) skip = true;
    const keep = !skip;
    if (x.cls === 'emc_collapse' && /Μνημόσυνον/.test(x.text)) skip = false;
    return keep && !(x.cls === 'designation' && /ΤΟ ΜΝΗΜΟΣΥΝΟΝ/.test(x.text));
  });
  const pre = lines.map((x) => {
    const k = x.cls === 'rubric' && x.text.match(/Αναγινώσκεται .*Κάθισμα[^0-9]*(\d+)/);
    if (k) return { cls: 'marker', item: { kind: 'kathisma', text: k[1] } };
    if (x.cls === 'rubric' && /Παραλείπεται η εκτενής/.test(x.text)) return { cls: 'marker', item: { kind: 'ektenia' } };
    if (/^dialog/.test(x.cls) && x.keys.includes('dismissals')) return { cls: 'marker', item: { kind: 'dismissal', text: x.text, ...(x.actor ? { role: x.actor } : {}) } };
    if (/^dialog/.test(x.cls) && /^Στερεώσαι Κύριος/.test(x.text)) return { cls: 'marker', item: { kind: 'stereosai', ...(x.actor ? { role: x.actor } : {}) } };
    if (/ΕΥΧΗ ΤΗΣ ΕΙΣΟΔΟΥ/.test(x.text)) return { cls: 'marker', item: { kind: 'entrancePrayer' } };
    return { ...x, text: x.text.replace(/Αρχιεπισκόπου ημών \(δείνος\)/g, '{BISHOP}') };
  });
  const parts = [];
  let cur = { bk: 'start', lines: [] };
  for (const x of pre) {
    const mm = x.cls.match(/^bkmrk(\d+)$/);
    if (mm) { if (cur.lines.length) parts.push(cur); cur = { bk: mm[1], lines: [] }; continue; }
    cur.lines.push(x);
  }
  if (cur.lines.length) parts.push(cur);
  return parts
    .map((p) => {
      const items = flowItems(p.lines);
      // Τα Ειρηνικά του DCS (με τα μνημόσυνα της Αμερικής): το σημάδι των δικών μας.
      const g = items.findIndex((x) => x.kind === 'say' && /^Εν ειρήνη του Κυρίου δεηθώμεν\.$/.test(x.text ?? ''));
      if (g >= 0) {
        const e = items.findIndex((x, i) => i > g && x.kind === 'say' && /^Ότι πρέπει σοι πάσα δόξα/.test(x.text ?? ''));
        if (e > g) items.splice(g, e - g + (items[e + 1]?.text === 'Αμήν.' ? 2 : 1), { kind: 'greatLitany' });
      }
      // Η αίτηση «Υπέρ των ευσεβών και ορθοδόξων χριστιανών» των Ειρηνικών: δεν την έχει το ελληνικό Ιερατικόν.
      for (let i = items.length - 1; i >= 0; i--)
        if (items[i].kind === 'say' && items[i].text === 'Υπέρ των ευσεβών και ορθοδόξων χριστιανών του Κυρίου δεηθώμεν.') items.splice(i, items[i + 1]?.text === 'Κύριε, ελέησον.' ? 2 : 1);
      // Η Εκτενής του DCS (με τα μνημόσυνα της Αμερικής): το σημάδι της δικής μας.
      const a = items.findIndex((x) => x.kind === 'say' && /^Ελέησον ημάς, ο Θεός, κατά το μέγα έλεός σου/.test(x.text ?? ''));
      if (a >= 0) {
        const e = items.findIndex((x, i) => i > a && x.kind === 'say' && /^Ότι ελεήμων και φιλάνθρωπος Θεός υπάρχεις/.test(x.text ?? ''));
        // (Και το «Είπωμεν πάντες…», «Κύριε παντοκράτορ…» πριν: τα έχει η δική μας.)
        const s = items.findIndex((x, i) => i < a && i >= a - 6 && x.kind === 'say' && /^Είπωμεν πάντες εξ όλης της ψυχής/.test(x.text ?? ''));
        const from = s >= 0 ? s : a;
        if (e > a) items.splice(from, e - from + (items[e + 1]?.text === 'Αμήν.' ? 2 : 1), { kind: 'ektenia' });
      }
      return { bk: p.bk, items };
    })
    .filter((p) => p.items.length);
}
function seg(lines, startFn, endFn, from = 0) {
  const s = lines.findIndex((x, i) => i >= from && startFn(x));
  if (s < 0) return null;
  let e = lines.findIndex((x, i) => i > s && endFn(x));
  if (e < 0) e = lines.length;
  return { s, e, lines: lines.slice(s + 1, e) };
}
const days = {};
for (const f of fs.readdirSync(`${dir}/flow`)) {
  const m = f.match(/^(\d{4}-\d{2}-\d{2})-ve\.txt$/);
  if (!m) continue;
  const iso = addDay(m[1], 1);
  const L = parse(`${dir}/flow/${f}`);
  const v = {};
  const k = seg(L, (x) => x.cls === 'emc_collapse', (x) => /^bkmrk02/.test(x.cls) || /διά την Είσοδον|Είσοδος ου γίνεται/.test(x.text) || /ΕΥΧΗ ΤΗΣ ΕΙΣΟΔΟΥ/.test(x.text));
  if (k) v.lordIHaveCried = items(k.lines);
  const a = seg(L, (x) => x.cls === 'designation' && /^Απόστιχα/.test(x.text), (x) => /Ωδήν του Θεοδόχου Συμεών|^Νυν απολύεις|ανάγνωσιν των ευχών/.test(x.text));
  if (a) v.aposticha = items(a.lines);
  const nyn = L.findIndex((x) => /^Νυν απολύεις/.test(x.text));
  if (nyn >= 0) {
    const ap = seg(L, (x) => /^Αμήν\.?$/.test(x.text.replace(/^ΧΟΡΟΣ:\s*/, '')) && x.cls === 'dialogwithactor', (x) => /^Σοφία\.$/.test(x.text) || /^Κύριε, ελέησον\. \(μ΄\)/.test(x.text), nyn);
    if (ap) v.apolytikia = items(ap.lines);
  }
  // Προκείμενο (και το Ευαγγέλιο του Εσπερινού, όπου υπάρχει): από το «Εσπέρας προκείμενον» ώς τα αναγνώσματα ή την Εκτενή.
  {
    const p0 = L.findIndex((x) => x.cls === 'bkmrk03');
    if (p0 >= 0) {
      const p1 = L.findIndex((x, i) => i > p0 && (/^bkmrk/.test(x.cls) || (x.cls === 'designation' && /^Τα Αναγνώσματα/.test(x.text)) || (x.cls === 'mixed' && /ΕΚΤΕΝΗΣ|ΚΑΤΑΞΙΩΣΟΝ/.test(x.text))));
      const its = flowItems(L.slice(p0 + 1, p1 < 0 ? L.length : p1));
      if (its.some((x) => x.kind === 'refrain')) v.prokeimenon = its;
    }
  }
  // Αναγνώσματα (Παλαιά Διαθήκη): από «Τα Αναγνώσματα» ώς την Εκτενή.
  const ri = L.findIndex((x) => x.cls === 'designation' && /^Τα Αναγνώσματα/.test(x.text));
  if (ri >= 0) {
    const re = L.findIndex((x, i) => i > ri && (/^bkmrk/.test(x.cls) || (x.cls === 'mixed' && /ΕΚΤΕΝΗΣ|ΚΑΤΑΞΙΩΣΟΝ/.test(x.text))));
    v.readings = flowItems(L.slice(ri + 1, re < 0 ? L.length : re));
  }
  {
    const t0 = L.findIndex((x) => x.cls === 'mixed' && /^ΕΣΠΕΡΙΝΟΣ/.test(x.text));
    if (t0 >= 0) v.full = fullChunks(L.slice(t0 + 1));
  }
  if (Object.keys(v).length) days[iso] = { vespers: v };
}
// Προηγιασμένη (σελίδα «pl1» της προηγούμενης ημέρας): στιχηρά του «Κύριε εκέκραξα» και τα αναγνώσματα.
for (const f of fs.readdirSync(`${dir}/flow`)) {
  const m = f.match(/^(\d{4}-\d{2}-\d{2})-pl1\.txt$/);
  if (!m) continue;
  const L = parse(`${dir}/flow/${f}`);
  if (!L.length) continue;
  const iso = addDay(m[1], 1);
  const day = (days[iso] ??= {});
  const k = seg(L, (x) => x.cls === 'emc_collapse', (x) => x.cls === 'mixed' && /^Η ΕΙΣΟΔΟΣ/.test(x.text));
  if (k) (day.vespers ??= {}).lordIHaveCried = items(k.lines);
  const r0 = L.findIndex((x) => x.cls === 'designation' && /^Τα Αναγνώσματα/.test(x.text));
  const r1 = L.findIndex((x, i) => i > r0 && x.cls === 'chant' && /Κατευθυνθήτω/.test(x.text));
  if (r0 >= 0 && r1 > r0) {
    let e = r1;
    while (e > r0 && /^(actor|rubric)$/.test(L[e - 1].cls)) e--;
    day.presanctified = { readings: flowItems(L.slice(r0 + 1, e)) };
  }
}
// Λειτουργία (σελίδα «li» της ίδιας ημέρας)
/** Τα κείμενα των μυστικών ευχών της Λειτουργίας, μία φορά (src/data/imported/dcs-secret.json). */
const SECRET_TEXTS = [];
for (const f of fs.readdirSync(`${dir}/flow`)) {
  const m = f.match(/^(\d{4}-\d{2}-\d{2})-li\.txt$/);
  if (!m) continue;
  const iso = m[1];
  const L = parse(`${dir}/flow/${f}`);
  const lit = {};
  // Εισοδικόν
  const ei = L.findIndex((x) => x.cls === 'designation' && /^Εισοδικόν/.test(x.text));
  if (ei >= 0) {
    const h = L.slice(ei + 1).find((x) => x.cls === 'hymn');
    if (h) lit.eisodikon = h.text;
  }
  // Αντίφωνα: στίχοι, εφύμνια (refrain), απολυτίκια (hymn με ετικέτα), «Δόξα… Και νυν…»
  const antStarts = L.map((x, i) => (x.cls === 'designation' && /^Αντίφωνον [ΑΒΓ]΄/.test(x.text) ? i : -1)).filter((i) => i >= 0);
  if (antStarts.length === 3) {
    lit.antiphons = antStarts.map((s) => {
      const res = [];
      let tone = (L[s].text.match(/Ήχος (πλ\. [α-δ]΄|[α-δ]΄|βαρύς)/) || [])[1], label, melody, book, glory = false;
      for (let i = s + 1; i < L.length; i++) {
        const x = L[i], t = x.text;
        if (x.cls === 'mixed' || (x.cls === 'designation' && /^Αντίφωνον/.test(t)) || x.cls === 'dialog' || x.cls === 'dialogwithactor') break;
        if (x.cls === 'designation') { label = t.replace(/\.$/, ''); book = undefined; continue; }
        if (x.cls === 'source0' || x.cls === 'source') { const b = Object.entries(BOOK).find(([k]) => t.startsWith(k)); if (b) book = b[1]; continue; }
        if (x.cls === 'mode') { const m = t.match(/^Ήχος (πλ\. [α-δ]΄|[α-δ]΄|βαρύς)\.?\s*(.*?)\.?$/); if (m) { tone = m[1]; melody = m[2] || undefined; } continue; }
        if (x.cls === 'verse') {
          if (/^Δόξα Πατρί/.test(t)) { glory = true; res.push({ kind: 'glory' }); continue; }
          if (/^Και νυν και αεί/.test(t)) { if (glory) res[res.length - 1] = { kind: 'glorybothnow' }; else res.push({ kind: 'bothnow' }); glory = false; continue; }
          res.push({ kind: 'verse', text: t.replace(/^Στιχ\.\s*/, '').replace(/^[α-ωϛ]{1,2}΄\.\s*/, '') });
          continue;
        }
        if (x.cls === 'hymn') {
          if (label && variable(x)) res.push({ kind: 'hymn', text: t, label, tone, melody, book: bookOf(x, book, label, res.findLast((y) => y.kind === 'hymn')) });
          else if (label) res.push({ kind: 'say', role: 'X', text: t });
          else res.push({ kind: 'refrain', text: t });
        }
      }
      return res;
    });
  }
  // Ύμνοι μετά την Μικράν Είσοδον (με τη θέση του απολυτικίου του ναού)
  const ent = seg(L, (x) => x.cls === 'designation' && /^Ύμνοι μετά την Μικράν Είσοδον/.test(x.text), (x) => x.cls === 'mixed' && /ΤΡΙΣΑΓΙΟΣ|^«?ΟΣΟΙ|ΤΟΝ ΣΤΑΥΡΟΝ|ΤΑ ΑΝΑΓΝΩΣΜΑΤΑ/.test(x.text));
  if (ent) {
    const its = [];
    for (const x of ent.lines) {
      if (x.cls === 'rubric' && /Απολυτίκιον του Ναού/.test(x.text)) its.push({ x: 'church' });
      else its.push({ x: 'line', line: x });
    }
    // items() ανά κομμάτι, με το σημάδι του ναού στη θέση του
    const res = [];
    let buf = [];
    for (const it of its) {
      if (it.x === 'church') { res.push(...items(buf)); buf = []; res.push({ kind: 'church' }); }
      else buf.push(it.line);
    }
    res.push(...items(buf));
    // (η ετικέτα «Ύμνοι μετά την Μικράν Είσοδον» δεν είναι ύμνος)
    lit.entrance = res;
  }
  // Προκείμενον του Αποστόλου
  const pki = L.findIndex((x) => x.cls === 'mixed' && /^Προκείμενον/.test(x.text));
  if (pki >= 0) {
    const tone = (L[pki].text.match(/Ήχος (πλ\. [α-δ]΄|[α-δ]΄|βαρύς)/) || [])[1];
    const text = L.slice(pki + 1).find((x) => x.cls === 'readingzero')?.text;
    const verses = [];
    for (const x of L.slice(pki + 1)) { if (x.cls === 'verse') verses.push(x.text.replace(/^Στιχ\.\s*/, '')); else if (x.cls === 'dialog') break; }
    if (text) lit.prokeimenon = { tone, text, verses };
  }
  // Απόστολος και Ευαγγέλιο: αναγγελία και κείμενο
  const reads = [];
  L.forEach((x, i) => {
    if (x.cls === 'dialog' && x.keys.includes('bible') && /το ανάγνωσμα\.$/.test(x.text)) {
      const r = L.slice(i + 1).find((y) => y.cls === 'reading');
      const cv = L.slice(i + 1).find((y) => y.cls === 'chapverse');
      reads.push({ announce: x.text, ref: cv?.text, text: r?.text });
    }
  });
  const ap = reads.find((r) => !/Ευαγγελίου/.test(r.announce));
  const go = reads.find((r) => /Ευαγγελίου/.test(r.announce));
  if (ap) lit.apostle = ap;
  if (go) lit.gospel = go;
  // Απόστολος και Ευαγγέλιο ολόκληρα (προκείμενο, αναγνώσματα, αλληλουιάριο, ευαγγέλιο).
  {
    const r0 = L.findIndex((x) => x.cls === 'mixed' && /^ΤΑ ΑΝΑΓΝΩΣΜΑΤΑ/.test(x.text));
    const r1 = L.findIndex((x, i) => i > r0 && x.cls === 'mixed' && x.keys.includes('eu.') && !/ΕΥΧΗ ΤΟΥ ΕΥΑΓΓΕΛΙΟΥ/.test(x.text));
    if (r0 >= 0 && r1 > r0) lit.readings = flowItems(L.slice(r0 + 1, r1));
  }
  // «Ύμνος εις την Θεοτόκον» (το «Άξιόν εστιν» ή ό,τι ψάλλεται αντί αυτού).
  {
    const a0 = L.findIndex((x) => x.cls === 'designation' && /^Ύμνος εις την Θεοτόκον/.test(x.text));
    if (a0 >= 0) {
      const a1 = L.findIndex((x, i) => i > a0 && /^(actor|dialog|dialogwithactor|mixed)$/.test(x.cls));
      lit.axion = flowItems(L.slice(a0 + 1, a1 < 0 ? L.length : a1));
    }
  }
  // Λειτουργία του Μ. Βασιλείου: οι λόγοι της Συστάσεως («Έδωκε τοις αγίοις αυτού μαθηταίς…»), όπως ακούγονται.
  {
    const inst = L.filter((x) => /^dialog/.test(x.cls) && /^Έδωκε τοις αγίοις αυτού μαθηταίς/.test(x.text)).map((x) => x.text);
    if (inst.length === 2) lit.institution = inst;
  }
  // Οι μυστικές ευχές (και ό,τι λέγεται χαμηλοφώνως), όπως στο DCS: κάθε σειρά με το κείμενο που λέγεται ακουστά αμέσως
  // μετά (before) και πριν (after) από αυτήν, για να μπει στη θέση της στη Λειτουργία της εφαρμογής.
  {
    const spoken = (x) => /^(dialog|dialogzero|dialogwithactor|hymn|hymnline|chant|prayer|reading)$/.test(x.cls);
    // (Μόνο η αρχή: αρκεί για να βρεθεί η θέση.)
    const said = (x) => x.text.replace(/^(ΧΟΡΟΣ|ΛΑΟΣ|ΔΙΑΚΟΝΟΣ|ΙΕΡΕΥΣ|ΑΝΑΓΝΩΣΤΗΣ|ΨΑΛΤΗΣ):\s*/, '').slice(0, 60);
    const runs = [];
    // (after: οι τρεις τελευταίες γραμμές που ειπώθηκαν ακουστά, η πιο πρόσφατη πρώτη.)
    let secret = false, saidQuiet = false, run, after = [];
    for (const x of L) {
      if (x.cls === 'actor') { secret = /χαμηλοφώνως|μυστικώς/.test(x.text); saidQuiet = false; }
      if (secret && saidQuiet && /^(designation|bkmrk)/.test(x.cls)) secret = false;
      if (x.cls === 'actor' || x.cls === 'actorinaudible') continue;
      const quiet = (x.cls === 'inaudible' && !/(^|,)\s*(actors|liturgical\.verses)/.test(x.keys)) || (secret && /^(dialog|dialogzero|prayer|reading|hymn)$/.test(x.cls));
      if (quiet) {
        if (!x.text.trim() || /^Ή,\s/.test(x.text)) continue;
        saidQuiet = true;
        if (!run) runs.push((run = { after: [...after], items: [] }));
        // (Τα κείμενα μία φορά, στο dcs-secret.json: η ημέρα έχει μόνο τη θέση τους.)
        let p = SECRET_TEXTS.indexOf(x.text);
        if (p < 0) p = SECRET_TEXTS.push(x.text) - 1;
        run.items.push({ role: x.actor ?? (/(^|,)\s*(eu|hi)\./.test(x.keys) ? 'I' : x.lastActor), p });
        continue;
      }
      if (!spoken(x)) continue;
      if (run) { run.before = said(x); run = undefined; }
      after = [said(x), ...after].slice(0, 3);
    }
    if (runs.length) lit.secret = runs;
  }
  // Κοινωνικόν
  const ki = L.findIndex((x) => x.cls === 'designation' && /^Κοινωνικόν/.test(x.text));
  if (ki >= 0) {
    const h = L.slice(ki + 1).find((x) => x.cls === 'hymn');
    if (h) lit.communionHymn = h.text;
  }
  if (Object.keys(lit).length) (days[iso] ??= {}).liturgy = lit;
}
// Όρθρος (σελίδα «ma» της ίδιας ημέρας): ανάμεσα στους σελιδοδείκτες του DCS.
for (const f of fs.readdirSync(`${dir}/flow`)) {
  const m = f.match(/^(\d{4}-\d{2}-\d{2})-ma\.txt$/);
  if (!m) continue;
  const iso = m[1];
  const L = parse(`${dir}/flow/${f}`);
  const bk = (n, from = 0) => L.findIndex((x, i) => i >= from && x.cls === `bkmrk${n}`);
  const ma = {};
  // Η μνήμη της ημέρας (εξώφυλλο: μετά το «Μηναίον - …»).
  {
    const mi = L.findIndex((x) => /^sb_cover/.test(x.cls) && /^Μηναίον - /.test(x.text));
    const mem = mi >= 0 && /^sb_cover/.test(L[mi + 1]?.cls ?? '') ? L[mi + 1].text : undefined;
    if (mem) (days[iso] ??= {}).memory = mem;
  }
  // Απολυτίκια μετά το «Θεός Κύριος»: από τον πρώτο τίτλο μετά τους στίχους ώς τη στιχολογία.
  const b2 = bk('02'), b3 = bk('03');
  if (b2 >= 0 && b3 > b2) {
    const s = L.findIndex((x, i) => i > b2 && i < b3 && (x.cls === 'designation' || x.cls === 'source0' || x.cls === 'source'));
    if (s > 0) {
      const e = L.findIndex((x, i) => i > s && (x.cls === 'rubric' || x.cls === 'dialog' || /^bkmrk/.test(x.cls)));
      ma.godIsTheLord = items(L.slice(s, e));
    }
  }
  // Καθίσματα: «Κάθισμα Α΄/Β΄/Γ΄» ώς τον επόμενο, ή ώς ψαλμό, Ευλογητάρια, πολυέλεο ή σελιδοδείκτη.
  if (b3 >= 0) {
    const stop = L.findIndex((x, i) => i > b3 && ((x.cls === 'designation' && (x.keys.includes('ps') || x.keys.includes('ho.ho03'))) || (/^bkmrk/.test(x.cls) && x.cls !== 'bkmrk03') || x.cls === 'dialog' || x.cls === 'reading'));
    const end = stop < 0 ? L.length : stop;
    const starts = [];
    for (let i = b3; i < end; i++) if (L[i].cls === 'designation' && /^Κάθισμα [ΑΒΓ]΄/.test(L[i].text)) starts.push(/^source/.test(L[i - 1].cls) ? i - 1 : i);
    if (starts.length) ma.kathismata = starts.map((s, k) => items(L.slice(s, k + 1 < starts.length ? starts[k + 1] : end)));
  }
  // Προκείμενο του Όρθρου (Κυριακή/εορτή): ο ύμνος και ο στίχος μετά τον τίτλο «Προκείμενον».
  const pki = L.findIndex((x) => x.cls === 'designation' && /^Προκείμενον/.test(x.text));
  if (pki >= 0) {
    const h = L.slice(pki + 1, pki + 6).find((x) => x.cls === 'hymn');
    const vs = L.slice(pki + 1, pki + 6).find((x) => x.cls === 'verse');
    if (h) ma.prokeimenon = { text: h.text.replace(/\s*\((δις|3|τρις)\)$/, ''), verse: vs?.text.replace(/^Στιχ\.\s*/, '') };
  }
  // Κοντάκια και οίκοι (μέχρι το Συναξάριο).
  const ki = L.findIndex((x) => x.cls === 'designation' && /^Κοντάκιον/.test(x.text));
  if (ki >= 0) {
    const s = /^source/.test(L[ki - 1].cls) ? ki - 1 : ki;
    const e = L.findIndex((x, i) => i > ki && (/^bkmrk/.test(x.cls) || (x.cls === 'designation' && /^(Συναξάριον|Ωδή|Ψαλμός)/.test(x.text)) || x.cls === 'rubric' || x.cls === 'dialog'));
    ma.kontakia = items(L.slice(s, e < 0 ? L.length : e).filter((x) => x.cls !== 'readingzero'));
    // Οι «Χαίροις» του οίκου (readingzero) μαζί με τον οίκο.
    const zeros = L.slice(s, e < 0 ? L.length : e).filter((x) => x.cls === 'readingzero').map((x) => x.text);
    if (zeros.length) {
      const oi = ma.kontakia.findIndex((x) => x.kind === 'hymn' && /Οίκος/.test(x.label ?? ''));
      if (oi >= 0 && ma.kontakia[oi + 1]?.kind === 'hymn') { ma.kontakia[oi].text += '\n' + zeros.join('\n') + '\n' + ma.kontakia[oi + 1].text; ma.kontakia.splice(oi + 1, 1); }
    }
  }
  // Το μεσαίο τμήμα (από το τέλος των καθισμάτων ώς πριν από τα εξαποστειλάρια), σε ενότητες ανά σελιδοδείκτη.
  {
    const s3 = bk('03');
    const b10m = bk('10');
    if (s3 >= 0 && b10m > s3) {
      let from = L.findIndex((x, i) => i > s3 && ((x.cls === 'designation' && (x.keys.includes('ps') || x.keys.includes('ho.ho03'))) || (/^bkmrk/.test(x.cls) && x.cls !== 'bkmrk03') || x.cls === 'dialog' || x.cls === 'reading'));
      if (from >= 0 && from < b10m) {
        if (L[from - 1]?.cls === 'actor') from--;
        let to = L.findIndex((x, i) => i > b10m && (x.cls === 'source' || x.cls === 'source0' || (x.cls === 'designation' && /^Εξαποστειλάρ/.test(x.text)) || /^bkmrk/.test(x.cls)));
        if (to < 0) to = L.length;
        const parts = [];
        let cur = { bk: 'pre', lines: [] };
        for (const x of L.slice(from, to)) {
          const mm = x.cls.match(/^bkmrk(\d+)$/);
          if (mm) { if (cur.lines.length) parts.push(cur); cur = { bk: mm[1], lines: [] }; continue; }
          cur.lines.push(x);
        }
        if (cur.lines.length) parts.push(cur);
        ma.middle = parts.map((p) => ({ bk: p.bk, items: flowItems(p.lines) })).filter((p) => p.items.length);
      }
    }
  }
  // Εορτή καθημερινής με Ευαγγέλιο: Αναβαθμοί ώς πριν τον Ν΄ ψαλμό, και ο Ν΄ ψαλμός με το «Σώσον ο Θεός».
  const dow = new Date(iso + 'T12:00:00Z').getUTCDay();
  const ana = bk('05');
  const ps50 = L.findIndex((x) => x.cls === 'designation' && x.keys.includes('ps') && /\(50\)/.test(x.text));
  if (dow !== 0 && ana >= 0 && ps50 > ana) {
    // (με τη μικρή συναπτή που προηγείται, μετά τα καθίσματα)
    let from = ana;
    for (let i = ana - 1; i > ana - 16 && i > 0; i--) if (/Έτι και έτι εν ειρήνη/.test(L[i].text)) { from = L[i - 1].cls === 'actor' ? i - 1 : i; break; }
    ma.feastGospel = flowItems(L.slice(from, ps50));
    const e = L.findIndex((x, i) => i > ps50 && (/^bkmrk/.test(x.cls) || (x.cls === 'designation' && /^(Κοντάκιον|Ωδή|Συναξάριον)/.test(x.text)) || (x.cls === 'source0' && /^Του Μηναίου/.test(x.text) && L[i + 1]?.cls === 'designation' && /^Κοντάκιον/.test(L[i + 1].text))));
    ma.psalm50 = flowItems(L.slice(ps50, e < 0 ? L.length : e));
  }
  // Καταβασίες ανά ωδή (μόνο όπου το DCS γράφει «Καταβασία»).
  const ODE = { 'α΄': 1, 'γ΄': 3, 'δ΄': 4, 'ε΄': 5, 'Ϛ΄': 6, 'ς΄': 6, 'ζ΄': 7, 'η΄': 8, 'θ΄': 9 };
  L.forEach((x, i) => {
    const m = x.cls === 'designation' && x.text.match(/^Ωδή ([α-θϚς]΄)\. Καταβασία/);
    if (!m) return;
    const h = L.slice(i + 1, i + 4).find((y) => y.cls === 'hymn' || y.cls === 'heirmos');
    if (h) (ma.katavasia ??= {})[ODE[m[1]]] = h.text;
  });
  // Ευαγγέλιο του Όρθρου
  const gi = L.findIndex((x) => x.cls === 'dialog' && x.keys.includes('bible') && /Ευαγγελίου το ανάγνωσμα\.$/.test(x.text));
  if (gi >= 0) {
    const rd = L.slice(gi + 1).find((y) => y.cls === 'reading');
    if (rd) ma.gospel = { announce: L[gi].text, text: rd.text };
  }
  // Εξαποστειλάρια
  const b10 = bk('10'), b11 = bk('11');
  if (b10 >= 0) {
    const s = L.findIndex((x, i) => i > b10 && x.cls === 'designation' && /^Εξαποστειλάρ/.test(x.text));
    const e = b11 > b10 ? b11 : L.findIndex((x, i) => i > b10 && /^bkmrk/.test(x.cls));
    if (s > 0 && s < e) ma.exaposteilaria = items(L.slice(s, e));
  }
  // Αίνοι: τίτλοι, ψαλμοί (διαβαστοί ή ψαλλόμενοι στίχοι) και στιχηρά.
  if (b11 >= 0) {
    let e = L.findIndex((x, i) => i > b11 && (/^bkmrk/.test(x.cls) || x.cls === 'dialog' || (x.cls === 'rubric' && /Δοξολογ/.test(x.text))));
    if (e < 0) e = L.length;
    const res = [];
    let buf = [];
    const flush = () => { res.push(...items(buf)); buf = []; };
    for (const x of L.slice(b11 + 1, e)) {
      if (x.cls === 'designation' && (x.keys.includes('ps') || /^Οι Αίνοι/.test(x.text))) { flush(); const p = x.text.match(/\((\d+)\)/); res.push({ kind: 'heading', text: p ? `Ψαλμός ${p[1]}` : x.text.replace(/\.$/, '') }); }
      else if (x.cls === 'reading' && x.keys.includes('ps')) { flush(); res.push({ kind: 'read', text: x.text }); }
      else if (x.cls === 'hymn' && /^Δόξα Πατρί.*Και νυν/.test(x.text)) { flush(); res.push({ kind: 'glorybothnow' }); }
      else if ((x.cls === 'hymn' || x.cls === 'inaudible') && x.keys === 'liturgical.verses') { flush(); res.push({ kind: 'refrain', text: x.text }); }
      else if (x.cls === 'verse' && x.keys === 'liturgical.verses') buf.push({ ...x, text: x.text });
      else buf.push(x);
    }
    flush();
    if (res.some((x) => x.kind === 'hymn' || x.kind === 'read')) ma.lauds = res;
  }
  // Απόστιχα (καθημερινή)
  const ap = seg(L, (x) => x.cls === 'designation' && /^Απόστιχα/.test(x.text), (x) => (x.cls === 'designation' && /^Τρισάγιον/.test(x.text)) || /^Αγαθόν το εξομολογείσθαι/.test(x.text) || x.cls === 'dialog' || /^bkmrk/.test(x.cls));
  if (ap) ma.aposticha = items(ap.lines);
  // Απολυτίκια μετά το Τρισάγιο (καθημερινή) ή μετά τη Δοξολογία
  const tri = L.findIndex((x) => x.cls === 'designation' && /^Τρισάγιον/.test(x.text));
  if (tri >= 0 && L.findIndex((x) => x.cls === 'designation' && /^Απόστιχα/.test(x.text)) >= 0) {
    const s = L.findIndex((x, i) => i > tri && (x.cls === 'designation' || x.cls === 'source0') && !/Τρισάγιον|Πάτερ ημών/.test(x.text));
    const e = L.findIndex((x, i) => i > s && (x.cls === 'dialog' || x.cls === 'dialogwithactor' || /^bkmrk/.test(x.cls)));
    if (s > 0) ma.apolytikia = items(L.slice(s, e < 0 ? L.length : e));
  }
  {
    const t0 = L.findIndex((x) => x.cls === 'mixed' && /^ΟΡΘΡΟΣ/.test(x.text));
    if (t0 >= 0) ma.full = fullChunks(L.slice(t0 + 1));
  }
  if (Object.keys(ma).length) (days[iso] ??= {}).matins = ma;
}
// Εσπερινή Λειτουργία (σελίδα «vl» της ίδιας ημέρας): ολόκληρη.
for (const f of fs.readdirSync(`${dir}/flow`)) {
  const m = f.match(/^(\d{4}-\d{2}-\d{2})-vl\.txt$/);
  if (!m) continue;
  const L = parse(`${dir}/flow/${f}`);
  if (!L.length) continue;
  const t0 = L.findIndex((x) => x.cls === 'mixed' && /ΕΣΠΕΡΙΝΟΣ|ΛΕΙΤΟΥΡΓΙΑ/.test(x.text));
  ((days[m[1]] ??= {}).liturgy ??= {}).full = fullChunks(L.slice(t0 + 1));
}
// Μεγάλες Ώρες (σελίδα «gh» της ίδιας ημέρας): Μ. Παρασκευή, Παραμονές Χριστουγέννων και Θεοφανείων. Ανά Ώρα.
for (const f of fs.readdirSync(`${dir}/flow`)) {
  const m = f.match(/^(\d{4}-\d{2}-\d{2})-gh\.txt$/);
  if (!m) continue;
  const L = parse(`${dir}/flow/${f}`);
  const starts = L.map((x, i) => (x.cls === 'designation' && /^(ΩΡΑ |(ΠΡΩΤΗ|ΤΡΙΤΗ|ΕΚΤΗ|ΕΝΑΤΗ) ΩΡΑ)/.test(x.text) ? i : -1)).filter((i) => i >= 0);
  if (!starts.length) continue;
  const NAME = { 'Α΄': 'Ώρα Α΄', 'Γ΄': 'Ώρα Γ΄', 'Ϛ΄': 'Ώρα Ϛ΄', 'ΣΤ΄': 'Ώρα Ϛ΄', 'Θ΄': 'Ώρα Θ΄', ΠΡΩΤΗ: 'Ώρα Α΄', ΤΡΙΤΗ: 'Ώρα Γ΄', ΕΚΤΗ: 'Ώρα Ϛ΄', ΕΝΑΤΗ: 'Ώρα Θ΄' };
  (days[m[1]] ??= {}).royalHours = starts.map((s, k) => {
    const key = L[s].text.replace(/^ΩΡΑ\s*/, '').replace(/\s*ΩΡΑ$/, '').replace(/\.$/, '');
    const items = fullChunks(L.slice(s + 1, k + 1 < starts.length ? starts[k + 1] : L.length)).flatMap((p) => p.items);
    return { title: NAME[key] ?? `Ώρα ${key}`, items };
  });
}
// Όρθρος της Μ. Εβδομάδας που ψάλλεται την προηγούμενη εσπέρα (σελίδα «em»): ολόκληρος.
for (const f of fs.readdirSync(`${dir}/flow`)) {
  const m = f.match(/^(\d{4}-\d{2}-\d{2})-em\.txt$/);
  if (!m) continue;
  const L = parse(`${dir}/flow/${f}`);
  const t0 = L.findIndex((x) => x.cls === 'mixed' && /ΟΡΘΡΟΣ|ΑΚΟΛΟΥΘΙΑ/.test(x.text));
  if (!L.length) continue;
  const iso = addDay(m[1], 1);
  ((days[iso] ??= {}).matins ??= {}).full = fullChunks(L.slice(t0 + 1));
}
// Απόδειπνο (σελίδα «co» της προηγούμενης ημέρας): Μικρό: τα μεταβλητά ανάμεσα στο Πιστεύω και στο «Κύριε, ελέησον (μ΄)».
// Μέγα: ο κανόνας μετά τη Δοξολογία (π.χ. ο Μέγας Κανών), ώς το Τρισάγιο.
for (const f of fs.readdirSync(`${dir}/flow`)) {
  const m = f.match(/^(\d{4}-\d{2}-\d{2})-co\.txt$/);
  if (!m) continue;
  const iso = addDay(m[1], 1);
  const L = parse(`${dir}/flow/${f}`);
  if (!L.length) continue;
  const co = {};
  if (L.some((x) => /ΑΠΟΔΕΙΠΝΟΝ ΜΙΚΡΟΝ|Μικρόν Απόδειπνον/.test(x.text))) {
    const c = L.findIndex((x) => /^Πιστεύω εις ένα/.test(x.text));
    const k = L.findIndex((x, i) => i > c && /^Κύριε, ελέησον\. \(μ΄\)/.test(x.text));
    if (c >= 0 && k > c) co.middle = flowItems(L.slice(c + 1, k).map((x) => (x.cls === 'reading' && !x.keys.includes('ps') ? { ...x, cls: 'dialog', reader: true } : x)));
    // Σαρακοστή: λέγεται η Ευχή του Αγίου Εφραίμ (με το Τρισάγιο) μετά το «Ο Θεός οικτιρήσαι», πριν από το «Κύριε, ελέησον (ιβ΄)».
    const g = L.findIndex((x, i) => i > k && /^Ο Θεός οικτιρήσαι/.test(x.text));
    const a = L.findIndex((x, i) => i > g && x.text === 'Αμήν.');
    const z = L.findIndex((x, i) => i > a && /^Κύριε, ελέησον\. \(ιβ΄\)/.test(x.text));
    if (g > k && a > g && z > a && L.slice(a, z).some((x) => /^Ευχή του Αγίου Εφραίμ/.test(x.text))) {
      co.ephrem = true;
    }
    // Τα «Επί σοι χαίρει», «Άγιε Άγγελε» και «Θεοτόκε Παρθένε» στο τέλος: όχι όλες τις ημέρες.
    if (L.some((x) => /^Άγιε Άγγελε, ο εφεστώς/.test(x.text))) co.guardian = true;
  } else {
    if (L.some((x) => /ΑΠΟΔΕΙΠΝΟΝ ΜΕΓΑ/.test(x.text))) co.great = true;
    const dx = L.findIndex((x) => x.cls === 'designation' && /^Δοξολογία/.test(x.text));
    // (Ο κανόνας, ή τα τριώδια της Μ. Εβδομάδας που αρχίζουν από άλλη ωδή.)
    const o1 = L.findIndex((x, i) => i > dx && x.cls === 'designation' && /^Ωδή [α-θ]΄/.test(x.text));
    if (dx >= 0 && o1 > dx) {
      const tr = L.findIndex((x, i) => i > o1 && x.cls === 'designation' && /^Τρισάγιον/.test(x.text));
      let e = tr < 0 ? L.length : tr;
      if (L[e - 1]?.cls === 'actor') e--;
      co.canon = flowItems(L.slice(o1, e));
    }
  }
  // Καθαρά Εβδομάδα: Ευαγγέλιο πριν από την απόλυση (ώς το «Ειρήνη πάσι» μετά το «Δόξα σοι, Κύριε» του τέλους).
  const ev = L.findIndex((x) => x.cls === 'designation' && /^Το Ευαγγέλιον/.test(x.text));
  if (ev >= 0) {
    const rd = L.findIndex((x, i) => i > ev && x.keys.includes('le.go') && x.cls === 'reading');
    const end = L.findIndex((x, i) => i > rd && /^Ειρήνη πάσι/.test(x.text));
    let e = end < 0 ? L.length : end;
    if (L[e - 1]?.cls === 'actor') e--;
    if (rd > ev) co.gospel = flowItems(L.slice(ev + 1, e));
  }
  if (Object.keys(co).length) (days[iso] ??= {}).compline = co;
}
// Μόνο ό,τι χρησιμοποιεί η εφαρμογή (ο Όρθρος: ολόκληρος· της Λειτουργίας όχι τα επιμέρους αναγνώσματα).
for (const d of Object.values(days)) {
  if (d.matins) d.matins = d.matins.full ? { full: d.matins.full } : undefined;
  if (d.liturgy) { delete d.liturgy.prokeimenon; delete d.liturgy.apostle; delete d.liturgy.gospel; }
  // Ο Εσπερινός με ολόκληρη τη ροή του DCS δεν χρειάζεται τα επιμέρους (μένουν μόνο για την Προηγιασμένη).
  if (d.vespers?.full?.some((p) => p.bk === '01')) d.vespers = { full: d.vespers.full };
}
fs.writeFileSync(path.resolve(__dirname, '../../src/data/imported/dcs-secret.json'), JSON.stringify(SECRET_TEXTS));
fs.writeFileSync(out, JSON.stringify({ source: { title: 'GOA Digital Chant Stand', url: 'https://dcs.goarch.org/' }, days }, (k, v) => (k === 'ho' || k === 'actor' ? undefined : v)));
console.log(Object.keys(days).length, 'ημέρες', (fs.statSync(out).size / 1024).toFixed(0), 'KB');
