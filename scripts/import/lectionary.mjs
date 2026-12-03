// Εισαγωγή Ευαγγελίου και Αποστόλου (azbyka.ru, λειτουργικά βιβλία) → src/data/imported/lectionary.json
//
// Κλειδιά ημέρας:
//   P:<απόσταση από το Πάσχα>   Πεντηκοστάριο (0…55)        T:<απόσταση>  Τριώδιο (−70…−1)
//   M:<εβδομάδα>:<ημέρα>        Ματθαίος (Ευαγγέλιο)          L:<εβδ.>:<ημ.> Λουκάς (Ευαγγέλιο)
//   A:<εβδομάδα>:<ημέρα>        Απόστολος μετά την Πεντηκοστή  F:<ΜΜ-ΗΗ>     Μηνολόγιο
// (ημέρα: 0 = Κυριακή … 6 = Σάββατο, η «εβδομάδα» μιας Κυριακής είναι ο αριθμός της, οι καθημερινές
// μετά την Κυριακή Ν ανήκουν στην εβδομάδα Ν+1, όπως στα βιβλία.)
import { readFileSync, writeFileSync } from 'node:fs';
import { toMonotonic } from './monotonic.mjs';

const CACHE = '.cache/azbyka';
const OUT = 'src/data/imported/lectionary.json';
const M = (s) => toMonotonic(s);

/** Αφαίρεση τόνων/πνευμάτων και κεφαλαία, για σύγκριση επικεφαλίδων. */
const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯͅ]/g, '')
    .toUpperCase()
    .replace(/[’'`´]/g, '΄')
    .replace(/\s+/g, ' ')
    .trim();

const WEEKDAY = [
  [/ΔΕΥΤΕΡ/, 1],
  [/ΤΡΙΤ/, 2],
  [/ΤΕΤΑΡΤ/, 3],
  [/ΠΕΜΠΤ/, 4],
  [/ΠΑΡΑΣΚΕΥ/, 5],
  [/ΣΑΒΒΑΤ/, 6],
];

const ORDINAL_WORDS = [
  ['ΔΕΚΑΤΗ ΕΒΔΟΜΗ', 17], ['ΔΕΚΑΤΗ ΕΚΤΗ', 16], ['ΔΕΚΑΤΗ ΠΕΜΠΤΗ', 15], ['ΔΕΚΑΤΗ ΤΕΤΑΡΤΗ', 14], ['ΔΕΚΑΤΗ ΤΡΙΤΗ', 13],
  ['ΔΩΔΕΚΑΤΗ', 12], ['ΕΝΔΕΚΑΤΗ', 11], ['ΔΕΚΑΤΗ', 10], ['ΕΝΑΤΗ', 9], ['ΟΓΔΟΗ', 8], ['ΕΒΔΟΜΗ', 7], ['ΕΚΤΗ', 6],
  ['ΠΕΜΠΤΗ', 5], ['ΤΕΤΑΡΤΗ', 4], ['ΤΡΙΤΗ', 3], ['ΔΕΥΤΕΡΑ', 2], ['ΠΡΩΤΗ', 1],
];
const DIGITS = { Α: 1, Β: 2, Γ: 3, Δ: 4, Ε: 5, Ϛ: 6, ΣΤ: 6, Ζ: 7, Η: 8, Θ: 9 };
const TENS = { Ι: 10, Κ: 20, Λ: 30 };

/** Ελληνικός αριθμός («ΙΕ΄», «ΛΒ΄», «ΣΤ΄») → αριθμός. */
function numeral(s) {
  const m = /^([ΙΚΛ]?)(ΣΤ|[ΑΒΓΔΕϚΖΗΘ]?)$/.exec(s);
  if (!m || (!m[1] && !m[2])) return undefined;
  return (TENS[m[1]] ?? 0) + (DIGITS[m[2]] ?? 0);
}

/** Ο αριθμός εβδομάδας/Κυριακής μιας επικεφαλίδας: «ΤΗΣ ΙΕ΄ ΕΒΔΟΜΑΔΟΣ», «ΚΥΡΙΑΚΗ ΛΒ΄», «ΚΥΡΙΑΚΗ ΔΕΚΑΤΗ ΤΡΙΤΗ». */
function headingNumber(h, sunday) {
  const n = /(?:^|\s)([ΙΚΛ]?(?:ΣΤ|[ΑΒΓΔΕϚΖΗΘ])?)\s?΄/.exec(h);
  if (n && numeral(n[1]) !== undefined) return numeral(n[1]);
  if (sunday) {
    const rest = h.replace(/^.*?ΚΥΡΙΑΚΗ\s*/, '');
    for (const [w, k] of ORDINAL_WORDS) if (rest.startsWith(w)) return k;
  }
  return undefined;
}

// Ονομασμένες ημέρες κινητού κύκλου → απόσταση από το Πάσχα (Κυριακές ορίζουν «άγκυρα»).
const MOVABLE = [
  [/ΤΕΛΩΝΟΥ/, -70], [/ΑΣΩΤΟΥ/, -63], [/ΑΠΟΚΡΕΩ/, -56], [/ΤΥΡΟΦΑΓΟΥ|ΤΥΡΙΝΗΣ/, -49],
  [/(ΠΡΩΤΗ|Α΄).*ΝΗΣΤΕΙΩΝ|ΟΡΘΟΔΟΞΙΑΣ/, -42], [/(ΔΕΥΤΕΡΑ|Β΄).*ΝΗΣΤΕΙΩΝ|ΠΑΛΑΜΑ/, -35],
  [/(ΤΡΙΤΗ|Γ΄).*ΝΗΣΤΕΙΩΝ|ΣΤΑΥΡΟΠΡΟΣΚΥΝ/, -28], [/(ΤΕΤΑΡΤΗ|Δ΄).*ΝΗΣΤΕΙΩΝ|ΚΛΙΜΑΚ/, -21],
  [/(ΠΕΜΠΤΗ|Ε΄).*ΝΗΣΤΕΙΩΝ|ΑΙΓΥΠΤΙΑΣ/, -14], [/ΒΑΪΩΝ|ΒΑΙΩΝ/, -7],
  [/ΑΝΤΙΠΑΣΧΑ|ΘΩΜΑ/, 7], [/ΜΥΡΟΦΟΡΩΝ/, 14], [/ΠΑΡΑΛΥΤΟΥ/, 21], [/ΣΑΜΑΡΕΙΤΙΔΟΣ/, 28], [/ΤΥΦΛΟΥ/, 35],
  [/ΠΑΤΕΡΩΝ/, 42], [/ΠΕΝΤΗΚΟΣΤΗΣ/, 49], [/ΠΑΣΧΑ/, 0],
];
// Ειδικές Κυριακές του Μηνολογίου (κλειδί S:…).
const SPECIAL_SUNDAYS = [
  [/ΜΕΤΑ ΤΗΝ ΥΨΩΣΙΝ/, 'after-cross'], [/ΠΡΟ ΤΗΣ ΥΨΩΣΕΩΣ/, 'before-cross'], [/ΠΡΟΠΑΤΟΡΩΝ/, 'forefathers'],
  [/ΠΡΟ ΤΗΣ ΧΡΙΣΤΟΥ ΓΕΝΝΗΣΕΩΣ/, 'before-nativity'], [/ΜΕΤΑ ΤΗΝ ΧΡΙΣΤΟΥ ΓΕΝΝΗΣΙΝ/, 'after-nativity'],
  [/ΠΡΟ ΤΩΝ ΦΩΤΩΝ/, 'before-theophany'], [/ΜΕΤΑ ΤΑ ΦΩΤΑ/, 'after-theophany'], [/ΠΑΤΕΡΩΝ/, 'fathers'],
];
const MOVABLE_DAYS = [[/ΜΕΣΟΠΕΝΤΗΚΟΣΤΗΣ/, 24], [/ΑΝΑΛΗΨΕΩΣ/, 39], [/ΛΑΖΑΡΟΥ/, -8], [/ΑΓΙΟΥ ΠΝΕΥΜΑΤΟΣ/, 50]];

const MONTHS = {
  ΙΑΝΟΥΑΡΙΟΣ: 1, ΦΕΒΡΟΥΑΡΙΟΣ: 2, ΜΑΡΤΙΟΣ: 3, ΑΠΡΙΛΙΟΣ: 4, ΜΑΙΟΣ: 5, ΜΑΪΟΣ: 5, ΙΟΥΝΙΟΣ: 6,
  ΙΟΥΛΙΟΣ: 7, ΑΥΓΟΥΣΤΟΣ: 8, ΣΕΠΤΕΜΒΡΙΟΣ: 9, ΟΚΤΩΒΡΙΟΣ: 10, ΝΟΕΜΒΡΙΟΣ: 11, ΔΕΚΕΜΒΡΙΟΣ: 12,
};

// Μνήμες του Μηναίου (από την εισαγωγή του Μηναίου), για εορτές χωρίς αριθμό ημέρας.
const MEMORIES = JSON.parse(readFileSync('src/data/imported/menaion.json', 'utf8')).days;
const STOP = new Set(['ΑΓΙΟΥ', 'ΑΓΙΑΣ', 'ΑΓΙΩΝ', 'ΑΓΙΟΙΣ', 'ΜΑΡΤΥΡΟΣ', 'ΜΑΡΤΥΡΩΝ', 'ΠΑΤΡΟΣ', 'ΠΑΤΕΡΩΝ', 'ΗΜΩΝ', 'ΟΣΙΟΥ', 'ΟΣΙΑΣ', 'ΜΝΗΜΗ',
  'ΕΝΔΟΞΟΥ', 'ΑΠΟΣΤΟΛΟΥ', 'ΑΠΟΣΤΟΛΩΝ', 'ΙΕΡΟΜΑΡΤΥΡΟΣ', 'ΜΕΓΑΛΟΜΑΡΤΥΡΟΣ', 'ΘΑΥΜΑΤΟΥΡΓΟΥ', 'ΕΠΙΣΚΟΠΟΥ', 'ΑΡΧΙΕΠΙΣΚΟΠΟΥ',
  'ΠΑΝΕΥΦΗΜΟΥ', 'ΠΡΟΦΗΤΟΥ', 'ΟΜΟΛΟΓΗΤΟΥ', 'ΚΥΡΙΟΥ', 'ΘΕΟΥ', 'ΣΩΤΗΡΟΣ', 'ΧΡΙΣΤΟΥ', 'ΙΗΣΟΥ', 'ΥΠΕΡΑΓΙΑΣ', 'ΘΕΟΤΟΚΟΥ',
  'ΔΕΣΠΟΙΝΗΣ', 'ΑΕΙΠΑΡΘΕΝΟΥ', 'ΜΑΡΙΑΣ', 'ΤΙΜΙΟΥ', 'ΜΕΓΑΛΟΥ', 'ΜΕΓΑΛΗΣ', 'ΑΝΑΜΝΗΣΙΣ', 'ΘΕΟΦΟΡΟΥ', 'ΜΥΡΟΒΛΗΤΟΥ']);
const tokens = (s) => new Set(fold(s).replace(/[^Α-Ω ]/g, ' ').split(/\s+/).filter((w) => w.length >= 5 && !STOP.has(w)));
function matchMemory(heading, month, after) {
  const want = tokens(heading);
  let best = null;
  for (let d = after + 1; d <= 31; d++) {
    const mem = MEMORIES[`${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`]?.memory;
    if (!mem) continue;
    // Σύγκριση με τη ρίζα (πρώτα 7 γράμματα): «ΜΕΤΑΜΟΡΦΩΣΙΣ» ~ «ΜΕΤΑΜΟΡΦΩΣΕΩΣ».
    const have = new Set([...tokens(mem)].map((w) => w.slice(0, 7)));
    // Τα προεόρτια/μεθέορτα αναφέρουν την εορτή, αλλά δεν είναι η εορτή: μικρότερη βαθμολογία.
    const pre = /ΠΡΟΕΟΡΤ|ΜΕΘΕΟΡΤ/.test(fold(mem)) ? 0.5 : 0;
    const score = [...want].filter((w) => have.has(w.slice(0, 7))).length - pre;
    if (score > 0 && (!best || score > best.score)) best = { d, score };
  }
  return best?.d;
}

/** Παράγραφοι της σελίδας: { red (όλο το κόκκινο), text (χωρίς κόκκινα, π.χ. αριθμούς στίχων), center }. */
function paragraphs(file) {
  const html = readFileSync(file, 'utf8');
  const start = html.indexOf('<p class="txt"');
  const end = html.indexOf('related-header', start);
  const body = html.slice(start, end > 0 ? end : undefined);
  const decode = (s) => s.replace(/&#0?39;/g, '΄').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
  const clean = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  const out = [];
  for (const m of body.matchAll(/<(p|h\d)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    const inner = m[3];
    const reds = [...inner.matchAll(/<span class="color-red">([\s\S]*?)<\/span>/g)].map((r) => clean(r[1]));
    const red = reds.join(' ').trim();
    const all = clean(inner);
    // Κείμενο χωρίς τους κόκκινους αριθμούς στίχων.
    const text = clean(inner.replace(/<span class="color-red">\s*\d+\s*<\/span>/g, ' '));
    if (!all || /[А-Яа-яЁё]/.test(all)) continue;
    out.push({ red, all, text, headOnly: red === all, center: /text-center/.test(m[2]) });
  }
  return out;
}

/** Προκείμενο/Αλληλουιάριο: ήχος, κείμενο και στίχοι από τις επόμενες παραγράφους. */
function verseBlock(ps, i, tone) {
  const block = { tone: M(tone), text: '', verses: [] };
  let j = i + 1;
  if (ps[j] && !ps[j].headOnly) block.text = M(ps[j++].text);
  while (ps[j] && /^Στίχ/.test(ps[j].red) && !ps[j].headOnly) {
    block.verses.push(M(ps[j].text.replace(/^Στίχ\.?\s*/, '')));
    j++;
  }
  return { block, next: j };
}

function parseBook(file, kind) {
  const ps = paragraphs(file);
  const days = {};
  const tones = {};
  const weekdays = {};
  let sundayKoinonikon = null;
  let frontDay = null; // null: Κυριακές. −1: αρχή καθημερινών. 1…6: ημέρα
  let cycle = kind === 'gospel' ? 'P' : 'P';
  let anchor = 0; // P/T: απόσταση από το Πάσχα της τελευταίας Κυριακής. M/L/A: αριθμός Κυριακής
  let key = null;
  let month = 0;
  let lastDay = 0;
  let service = 'liturgy';
  // Ρητή επικεφαλίδα ακολουθίας («Εις την Λειτουργίαν» κ.λπ.) για την τρέχουσα ημέρα.
  let explicit = false;
  let label = null;
  let pending = {}; // προκείμενο/αλληλουιάριο που περιμένουν το ανάγνωσμα
  let lastSundayHead = null;

  const push = (entry) => {
    if (!key) return;
    (days[key] ??= []).push({ service, ...(explicit ? {} : { implicit: true }), ...(label ? { label: M(label) } : {}), ...(memory ? { memory } : {}), ...entry });
  };

  // Ο τίτλος της μνήμης στο Μηνολόγιο («Μνήμη του Αγίου Προφήτου Σοφονίου»): για το αν η μνήμη είναι εορτάσιμη.
  let memory = null;
  const setDay = (k) => {
    lastSundayHead = null;
    memory = k.startsWith('F:') ? M((ps[cur]?.red ?? '').replace(/^\d{1,2}\.?\s*/, '').replace(/\.\s*$/, '')) || null : null;
    if (process.env.LDEBUG && kind === process.env.LDEBUG) console.log("  setDay", k, "←", ps[cur]?.red.slice(0, 60));
    key = k;
    service = 'liturgy';
    explicit = false;
    label = null;
    pending = {};
  };

  let cur = 0;
  for (let i = 0; i < ps.length; i++) {
    cur = i;
    const p = ps[i];
    const h = fold(p.red);

    // Γενικά προκείμενα/αλληλουιάρια ανά ήχο (αρχή του Αποστόλου, πριν από τις ημέρες).
    // Πρώτα των Κυριακών ανά ήχο, μετά «Των Καθημερινών» ανά ημέρα (Δευτέρα των Ασωμάτων κ.λπ.), με κοινωνικά.
    if (kind === 'apostle' && !key) {
      const all = fold(p.all);
      if (/^ΤΩΝ ΚΑΘΗΜΕΡΙΝΩΝ/.test(all)) {
        frontDay = -1;
        continue;
      }
      const day = frontDay !== null ? WEEKDAY.find(([re]) => new RegExp(`^${re.source}[^ ]*,`).test(all))?.[1] : undefined;
      if (day) {
        frontDay = day;
        weekdays[day] = { name: M(p.text.replace(/^,?\s*/, '')) };
        continue;
      }
      if (p.headOnly) {
        const pk = /^ΠΡΟΚΕΙΜΕΝΟΝ\s*\.?\s*ΗΧΟΣ (.+)$/.exec(h);
        const al = /^ΑΛΛΗΛΟΥΙΑ\s*\.?\s*ΗΧΟΣ (.+)$/.exec(h);
        const kn = /^ΚΟΙΝΩΝΙΚΟΝ/.test(h);
        if (pk || al || kn) {
          const toneName = M((pk ?? al)?.[1] ?? '').replace(/^ΠΛ, /, 'ΠΛ. ');
          const { block } = verseBlock(ps, i, toneName);
          const slot = pk ? 'prokeimenon' : al ? 'alleluia' : 'koinonikon';
          if (frontDay === null) {
            if (kn) sundayKoinonikon = block.text;
            else (tones[toneName] ??= {})[slot] = block;
          } else if (frontDay > 0) {
            weekdays[frontDay][slot] = kn ? block.text : block;
          }
          continue;
        }
      }
    }

    // Ενότητες του Ευαγγελίου.
    if (kind === 'gospel' && p.center && !p.red) {
      const s = fold(p.all);
      if (/ΜΑΤΘΑΙΟΝ/.test(s)) (cycle = 'M'), (anchor = 0);
      else if (/ΛΟΥΚΑΝ/.test(s)) (cycle = 'L'), (anchor = 0);
      else if (/ΙΩΑΝΝΗΝ/.test(s)) (cycle = 'P'), (anchor = 0);
      else if (/ΤΡΙΩΔΙΟΝ/.test(s)) cycle = 'T';
      else if (/ΑΚΙΝΗΤ/.test(s)) cycle = 'F';
      continue;
    }

    if (p.headOnly && h) {
      // Αρχή ενότητας του Ευαγγελίου («ΕΥΑΓΓΕΛΙΑ ΚΑΤΑ ΛΟΥΚΑΝ ΑΡΧΟΜΕΝΑ…»).
      if (kind === 'gospel' && /^ΕΥΑΓΓΕΛΙΑ ΚΑΤΑ (ΙΩΑΝΝΗΝ|ΜΑΤΘΑΙΟΝ|ΛΟΥΚΑΝ)/.test(h)) {
        const b = /ΙΩΑΝΝΗΝ/.test(h) ? 'P' : /ΜΑΤΘΑΙΟΝ/.test(h) ? 'M' : 'L';
        cycle = b;
        anchor = 0;
        key = null;
        continue;
      }
      // Μήνας (Μηνολόγιο)
      const mon = MONTHS[h.replace(/^ΜΗΝ\s+/, '')];
      if (mon) {
        cycle = 'F';
        month = mon;
        lastDay = 0;
        key = null;
        continue;
      }
      if (cycle === 'F') {
        // «14. Η Παγκόσμιος Ύψωσις…» ή «29 Των Αγίων Νηπίων…» (χωρίς τελεία)
        const d = /^(\d{1,2})\.?\s/.exec(h);
        if (d) {
          lastDay = Number(d[1]);
          // «11. Τῇ Κυριακῇ τῶν Ἁγίων Πατέρων…»: κινητή Κυριακή, όχι η ημερομηνία.
          if (/ΚΥΡΙΑΚ/.test(h) && /ΠΑΤΕΡΩΝ/.test(h)) setDay(`S:fathers-${month}`);
          else setDay(`F:${String(month).padStart(2, '0')}-${d[1].padStart(2, '0')}`);
          continue;
        }
        // Ειδικές Κυριακές και παραπομπές σε ημέρες του κύκλου, μέσα στο Μηνολόγιο.
        // Κυριακές των Πατέρων: «…μετά την 11ην του μηνός» (Οκτώβριος), «κατά την 13ην…» (Ιούλιος).
        if (/11ΗΝ/.test(h) || /13ΗΝ/.test(h)) {
          // Δεκέμβριος: «μετά την 11ην» = Κυριακή των Προπατόρων.
          setDay(month === 12 ? 'S:forefathers' : `S:fathers-${month}`);
          continue;
        }
        const sp = /ΚΥΡΙΑΚ/.test(h) ? SPECIAL_SUNDAYS.find(([re]) => re.test(h)) : undefined;
        if (sp) {
          setDay(`S:${sp[1] === 'fathers' ? `fathers-${month}` : sp[1]}`);
          continue;
        }
        // Εορτή χωρίς αριθμό ημέρας («Τοῦ ἐν Ἁγίοις Πατρὸς ἡμῶν Νικολάου»): ημερομηνία από τη μνήμη του Μηναίου.
        if (/^(ΤΟΥ|ΤΗΣ|ΤΩΝ|ΤΟ|Η|ΤΑ|Ο|ΑΙ|ΟΙ)\s/.test(h) && h.length > 25) {
          const d = matchMemory(h, month, lastDay);
          if (d) {
            lastDay = d;
            setDay(`F:${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
            continue;
          }
        }
        // Σημείωση προέλευσης της περικοπής (π.χ. «ΤΕΤΑΡΤΗ ΤΗΣ ΙΑ΄ ΕΒΔΟΜΑΔΟΣ»): μένουμε στην ίδια ημέρα.
        if (/ΚΥΡΙΑΚ|ΕΒΔΟΜΑΔΟΣ/.test(h)) {
          if (key) label = `${p.red.replace(/\.$/, '')}`;
          continue;
        }
      }
      // Ακολουθία
      if (/^ΕΙΣ ΤΗΝ ΛΕΙΤΟΥΡΓΙΑΝ/.test(h)) {
        service = 'liturgy';
        explicit = true;
        continue;
      }
      if (/^ΕΙΣ ΤΟΝ ΕΣΠΕΡΙΝΟΝ/.test(h)) {
        service = 'vespers';
        explicit = true;
        continue;
      }
      if (kind === 'apostle' && /^ΕΩΘΙΝΟΝ/.test(h)) continue;
      if (/^ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ|^ΕΩΘΙΝΟΝ|ΕΩΘΙΝΟΝ ΕΥΑΓΓΕΛΙΟΝ$/.test(h) && !/^ΚΥΡΙΑΚΗ/.test(h)) {
        service = 'orthros';
        explicit = true;
        continue;
      }
      // Προκείμενο / Αλληλουιάριο
      const pk = /^ΠΡΟΚΕΙΜΕΝΟΝ\.?\s*(?:ΗΧΟΣ\s*)?(.*)$/.exec(h);
      if (pk && key) {
        const { block, next } = verseBlock(ps, i, p.red.replace(/^.*?Ἦχος\s*/, '').replace(/^Προκείμενον\.?\s*/, ''));
        pending.prokeimenon = block;
        i = next - 1;
        continue;
      }
      const al = /^ΑΛΛΗΛΟΥΙΑ/.exec(h);
      if (al && key) {
        const { block, next } = verseBlock(ps, i, p.red.replace(/^.*?Ἦχος\s*/, '').replace(/^Ἀλληλούϊα\.?\s*/, ''));
        // Το αλληλουιάριο ακολουθεί το ανάγνωσμα του Αποστόλου.
        const list = days[key];
        const last = list?.[list.length - 1];
        if (last && !last.alleluia) last.alleluia = block;
        i = next - 1;
        continue;
      }
      // Ανάγνωσμα Αποστόλου: «… τὸ Ἀνάγνωσμα 11:33–40; 12:1–2»
      const ap = /^(.*?(?:ΑΝΑΓΝΩΣΜΑ|ΠΡΑΞΕΩΝ[^0-9]*))\s*([0-9][0-9:;,–\- .]*)$/.exec(h);
      if (kind === 'apostle' && key && (/ΑΝΑΓΝΩΣΜΑ|ΠΡΑΞΕΩΝ/.test(h) || (/ΕΠΙΣΤΟΛ|^ΠΡΟΣ /.test(h) && /\d+:\d+/.test(h)))) {
        const m = /^(.*?)\s*(\(?[0-9][0-9:;,–\- .()]*)$/.exec(p.red);
        const title = M((m ? m[1] : p.red).replace(/\.$/, ''));
        const ref = m ? m[2].trim() : '';
        const body = ps[i + 1] && !ps[i + 1].headOnly ? M(ps[i + 1].text) : '';
        push({ book: title, ref, text: body, ...pending });
        pending = {};
        if (body) i++;
        continue;
      }
      void ap;
      // Ανάγνωσμα Ευαγγελίου: «Ἐκ τοῦ κατὰ Ἰωάννην» + παραπομπή + κείμενο
      if (kind === 'gospel' && /^ΕΚ ΤΟΥ ΚΑΤΑ/.test(h)) {
        let j = i + 1;
        let ref = '';
        // Σύνθετη περικοπή σε πολλά κελιά («κστ΄ 2 – 20, Ἰω.» | «ιγ΄ 3 – 17, Ματθ.» | …): όσο η παραπομπή
        // τελειώνει με όνομα βιβλίου, συνεχίζεται στο επόμενο.
        while (ps[j]?.headOnly && /[0-9]/.test(ps[j].red) && !/^[Α-Ω]{4}/.test(fold(ps[j].red))) {
          ref = ref ? `${ref} ${ps[j++].red.trim()}` : ps[j++].red.trim();
          if (!/,\s*[^\s,]+\.$/.test(ref)) break;
        }
        const body = ps[j] && !ps[j].headOnly ? M(ps[j].text) : '';
        push({ book: M(p.red.replace(/\.$/, '')), ref: M(ref), text: body });
        i = body ? j : j - 1;
        continue;
      }

      // Επικεφαλίδα ημέρας
      const isSunday = /ΚΥΡΙΑΚ/.test(h);
      const wd = isSunday || /ΑΡΧΟΜΕΝΑ/.test(h) ? 0 : (WEEKDAY.find(([re]) => re.test(h))?.[1] ?? null);
      const continuation = /^(ΤΟΥ|ΤΗΣ|ΤΩΝ|ΗΤΟΙ)\s/.test(h) && lastSundayHead;
      const full = continuation ? `${lastSundayHead} ${h}` : h;
      const mv = MOVABLE.find(([re]) => re.test(full));
      const mvDay = MOVABLE_DAYS.find(([re]) => re.test(full));
      if (mvDay && !isSunday && cycle !== 'F' && !/^(ΤΟΥ|ΤΗΣ|ΤΩΝ|ΗΤΟΙ)\s/.test(h)) {
        setDay(mvDay[1] >= 0 ? `P:${mvDay[1]}` : `T:${mvDay[1]}`);
        continue;
      }
      if ((isSunday || continuation) && mv && cycle !== 'F' && !/ΑΡΧΟΜΕΝΑ/.test(full)) {
        anchor = mv[1];
        if (cycle !== 'P' || mv[1] < 0) cycle = mv[1] < 0 ? 'T' : 'P';
        setDay(mv[1] < 0 ? `T:${mv[1]}` : `P:${mv[1]}`);
        lastSundayHead = isSunday ? h : null;
        continue;
      }
      if (isSunday && cycle !== 'F') {
        lastSundayHead = h;
        const n = headingNumber(h.replace(/ΕΩΘΙΝΟΝ.*$/, ''), true);
        if (n === undefined) continue;
        if (cycle === 'P') cycle = kind === 'gospel' ? 'M' : 'A';
        if (cycle === 'T') continue;
        anchor = n;
        setDay(`${cycle}:${n}:0`);
        lastSundayHead = h;
        continue;
      }
      if (wd && cycle !== 'F') {
        if (cycle === 'P' || cycle === 'T') {
          setDay(`${cycle}:${anchor + wd}`);
        } else {
          const n = /ΕΒΔΟΜΑΔΟΣ/.test(h) ? headingNumber(h.replace(/^\S+\s+/, ''), false) : undefined;
          const week = n ?? anchor + 1;
          // Ρητή αναφορά βιβλίου (π.χ. «ΣΑΒΒΑΤΟ ΙΑ΄ ΕΒΔΟΜΑΔΟΣ ΛΟΥΚΑ» μέσα σε άλλη ενότητα).
          const c = /ΛΟΥΚΑ/.test(h) ? 'L' : /ΜΑΤΘΑΙΟΥ/.test(h) ? 'M' : cycle;
          setDay(`${c}:${week}:${wd}`);
        }
        continue;
      }
      // Υπόλοιπες κόκκινες γραμμές μέσα σε ημέρα: ετικέτα του επόμενου αναγνώσματος (π.χ. «Τοῦ Ὁσίου»).
      // Μόνο γραμμές με πεζά (όχι επικεφαλίδες σε κεφαλαία, π.χ. ειδικές Κυριακές μέσα στο Μηνολόγιο).
      if (key && p.red.length < 120 && /[α-ωάέήίόύώϊϋΐΰἀ-ῷ]/.test(p.red)) label = p.red.replace(/\.$/, '');
    }
  }
  // Εορτή με ρητό «Εις την Λειτουργίαν»: το ευαγγέλιο που προηγείται χωρίς επικεφαλίδα είναι του Όρθρου
  // (π.χ. Ιεράρχες: «Ιω. ι΄ 1–9», και «Εις την Λειτουργίαν· Ιω. ι΄ 9–16»).
  // (Μόνο όσα προηγούνται αμέσως, χωρίς σημείωση «Λειτουργίας»: σε μερικές ημέρες η πηγή ενώνει περικοπές πολλών ημερών.)
  for (const list of Object.values(days)) {
    if (kind === 'gospel') {
      list.forEach((e, j) => {
        if (e.service !== 'liturgy' || e.implicit) return;
        for (let i = j - 1; i >= 0; i--) {
          const p = list[i];
          if (!p.implicit || p.service !== 'liturgy' || /Λειτουργ/.test(p.label ?? '')) break;
          p.service = 'orthros';
        }
      });
    }
    for (const e of list) delete e.implicit;
  }
  return { days, tones, weekdays, sundayKoinonikon };
}

const gospel = parseBook(`${CACHE}/bogosluzhebnoe-evangelie-na-grecheskom-jazyke.html`, 'gospel');

/**
 * Τα δώδεκα Ευαγγέλια των Παθών (Όρθρος της Μ. Παρασκευής), με τη σειρά τους: «ΕΥΑΓΓΕΛΙΟΝ ΠΡΩΤΟΝ» … «ΔΩΔΕΚΑΤΟΝ»,
 * βιβλίο, παραπομπή και κείμενο (οι αριθμοί στίχων αφαιρούνται, σταματά στην επόμενη κεφαλαία επικεφαλίδα).
 */
function passionGospels(file) {
  const cells = readFileSync(file, 'utf8')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' | ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .split('|')
    .map((c) => c.trim())
    .filter(Boolean);
  const ORD = ['ΠΡΩΤΟΝ', 'ΔΕΥΤΕΡΟΝ', 'ΤΡΙΤΟΝ', 'ΤΕΤΑΡΤΟΝ', 'ΠΕΜΠΤΟΝ', 'ΕΚΤΟΝ', 'ΕΒΔΟΜΟΝ', 'ΟΓΔΟΟΝ', 'ΕΝΑΤΟΝ', 'ΔΕΚΑΤΟΝ', 'ΕΝΔΕΚΑΤΟΝ', 'ΔΩΔΕΚΑΤΟΝ'];
  const out = [];
  for (const w of ORD) {
    const i = cells.findIndex((c) => c === `ΕΥΑΓΓΕΛΙΟΝ ${w}`);
    if (i < 0) return [];
    const book = M(cells[i + 1]);
    const ref = M(cells[i + 2]);
    const verses = [];
    for (let j = i + 3; j < cells.length; j++) {
      const c = cells[j];
      if (/^ΕΥΑΓΓΕΛΙΟΝ |^Τ[ῌΗ] [Α-ΩἈ-Ὧ]|^[Α-ΩἈ-Ὧ΄ ]{8,}$/.test(c)) break;
      if (/^\d+$/.test(c)) continue;
      verses.push(c);
    }
    out.push({ n: out.length + 1, book, ref, text: M(verses.join(' ')) });
  }
  return out;
}
const passion = passionGospels(`${CACHE}/bogosluzhebnoe-evangelie-na-grecheskom-jazyke.html`);
console.log(`Ευαγγέλια των Παθών: ${passion.length}`, passion.map((p) => `${p.n}:${p.ref}:${p.text.length}`).join(' '));
const apostle = parseBook(`${CACHE}/bogosluzhebnyj-apostol-na-grecheskom-jazyke.html`, 'apostle');

// Η ελληνική τάξη, όπου διαφέρει από την πηγή (κείμενα από το ίδιο το Ευαγγελιστάριο, όχι νέα):
// 27/7 Αγ. Παντελεήμων: Όρθρος Λκ. 21:12–19, Λειτουργία Ιω. 15:17–16:2 (ekklisiaonline.gr, «Ορθρινό Ευαγγέλιο … Αγίου
// Παντελεήμονα» 2022/2026· agioskosmasoetolos.wordpress.com, Όρθρος και Θεία Λειτουργία της εορτής 2021).
export function greekOrder(days) {
  const d = days['F:07-27'];
  const lk = d?.find((e) => e.service === 'liturgy' && /κα΄ 12/.test(e.ref ?? ''));
  const jn = days['P:20']?.find((e) => /ιε΄ 17/.test(e.ref ?? ''));
  if (lk && jn) {
    lk.service = 'orthros';
    d.push({ ...jn, service: 'liturgy' });
  }
}
greekOrder(gospel.days);

writeFileSync(
  OUT,
  JSON.stringify({
    source: {
      title: 'Ευαγγέλιο και Απόστολος (λειτουργικά), σε μονοτονικό',
      gospel: 'https://azbyka.ru/otechnik/greek/bogosluzhebnoe-evangelie-na-grecheskom-jazyke/',
      apostle: 'https://azbyka.ru/otechnik/greek/bogosluzhebnyj-apostol-na-grecheskom-jazyke/',
    },
    gospel: gospel.days,
    apostle: apostle.days,
    tones: apostle.tones,
    weekdays: apostle.weekdays,
    sundayKoinonikon: apostle.sundayKoinonikon,
    passion,
  }),
);

// Αναφορά κάλυψης
const report = (name, days) => {
  const keys = Object.keys(days);
  const by = {};
  for (const k of keys) by[k.split(':')[0]] = (by[k.split(':')[0]] ?? 0) + 1;
  const empty = keys.filter((k) => days[k].every((e) => !e.text));
  console.log(`${name}: ${keys.length} ημέρες`, JSON.stringify(by), `χωρίς κείμενο: ${empty.length}`, empty.slice(0, 8).join(' '));
};
report('Ευαγγέλιο', gospel.days);
report('Απόστολος', apostle.days);
console.log('ήχοι:', Object.keys(apostle.tones).join(', '));
console.log('καθημερινές:', Object.entries(apostle.weekdays).map(([d, w]) => `${d} ${w.name} ${w.prokeimenon ? 'Π' : '-'}${w.alleluia ? 'Α' : '-'}${w.koinonikon ? 'Κ' : '-'}`).join(' | '), '· κοινωνικό Κυριακής:', apostle.sundayKoinonikon);
