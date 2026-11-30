// Εισαγωγή της Οκτωήχου (azbyka.ru, «σύγχρονη ορθογραφία») στη δική μας βάση: src/data/imported/octoechos.json
// Διαβάζει ΜΟΝΟ τις σελίδες που έχουν ήδη αποθηκευτεί στο .cache/azbyka/okt-N.html (καμία πρόσβαση στο δίκτυο).
// Χρήση: node scripts/import/octoechos.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { parsePage } from './parse-azbyka.mjs';
import { toMonotonic, normalizeLabel as L } from './monotonic.mjs';

const CACHE = '.cache/azbyka';
const OUT = 'src/data/imported/octoechos.json';
const SOURCE = {
  title: 'Οκτώηχος (σύγχρονη ορθογραφία)',
  url: 'https://azbyka.ru/otechnik/greek/oktoih-na-grecheskom-jazyke-v-sovremennoj-orfografii/',
  retrieved: new Date().toISOString().slice(0, 10),
};

const ODE_NUM = { α: 1, β: 2, γ: 3, δ: 4, ε: 5, ς: 6, ζ: 7, η: 8, θ: 9 };
const M = (s) => toMonotonic(s);

// ───────────── Βοηθητικά ─────────────

const isVerse = (x) => x.kind === 'verse' || (x.kind === 'text' && /^Στ[ιί]χ/.test(x.red ?? ''));
const isRed = (x, re) => (x.kind === 'red' && re.test(x.text)) || (x.kind === 'text' && x.red && re.test(x.red));
const findFrom = (items, from, pred, to = items.length) => {
  if (from < 0) return -1;
  const end = to < 0 ? items.length : Math.min(to, items.length);
  for (let i = from; i < end; i++) if (items[i] && pred(items[i])) return i;
  return -1;
};
const warnings = [];
let where = '';
function need(i, what) {
  if (i < 0) warnings.push(`${where}: δεν βρέθηκε «${what}»`);
  return i;
}
/** Επικεφαλίδα/σήμανση (σύντομη γραμμή) και όχι ύμνος. */
const isLabelText = (x) => x.kind === 'text' && x.red && x.text.length < 45;

/**
 * Συλλέγει ύμνους στο [from, to): παραλείπει στίχους, κρατά τις κόκκινες επικεφαλίδες ως ετικέτα του επόμενου ύμνου.
 * `keepVerses`: και οι στίχοι ως ύμνοι (για τους Αναβαθμούς, όπου τα τροπάρια είναι μαρκαρισμένα ως στίχοι).
 */
function hymns(items, from, to, { keepVerses = false } = {}) {
  const out = [];
  let label = null;
  for (let i = from; i < to; i++) {
    const x = items[i];
    if (!x) continue;
    if (x.kind === 'red' || x.kind === 'tone') {
      label = label ? `${label} · ${x.text}` : x.text;
      continue;
    }
    if (isVerse(x)) {
      if (keepVerses && x.kind === 'verse') out.push({ text: M(x.text), ...(label ? { label: L(label) } : {}) }), (label = null);
      continue;
    }
    if (isLabelText(x)) {
      label = `${x.red} ${x.text}`;
      continue;
    }
    const text = M(x.text.replace(/^--\s*/, ''));
    const lab = x.red ? (label ? `${label} · ${x.red}` : x.red) : label;
    out.push(lab ? { text, label: L(lab) } : { text });
    label = null;
  }
  return out;
}

const texts = (hs) => hs.map((h) => h.text);

/** Χωρίζει ομάδες καθισμάτων μετά από κάθε θεοτοκίο. */
function splitAfterTheotokion(hs) {
  const groups = [];
  let cur = [];
  for (const h of hs) {
    cur.push(h);
    if (/[Θθ]εοτοκ/.test(h.label ?? '')) {
      groups.push(cur);
      cur = [];
    }
  }
  if (cur.length) groups.push(cur);
  return groups;
}

/** Κανόνες ανά ωδή στο [from, to). */
function canon(items, from, to, extras) {
  const odes = new Map();
  let current = 1;
  let label = null;
  for (let i = from; i < to; i++) {
    const x = items[i];
    const marker = `${x.red ?? ''} ${x.kind === 'tone' || x.kind === 'red' ? x.text : ''}`;
    const odeMatch = /Ωδή ([αβγδεςζηθ])΄/.exec(marker);
    if (odeMatch) {
      current = ODE_NUM[odeMatch[1]] ?? current;
      label = x.kind === 'text' ? x.text : x.kind === 'red' ? x.text.replace(/^.*?Ωδή [αβγδεςζηθ]΄s*/, '') || null : null;
      continue;
    }
    if (isRed(x, /^Κοντάκιον/) || (x.kind === 'text' && /^Κοντάκιον/.test(x.red ?? ''))) {
      const k = findFrom(items, i + 1, (y) => y.kind === 'text' && !y.red && y.text.length > 40, to);
      if (k > 0) extras.kontakion = M(items[k].text), (i = k);
      continue;
    }
    if (isRed(x, /Οίκος/)) {
      const k = findFrom(items, i + 1, (y) => y.kind === 'text' && !y.red && y.text.length > 40, to);
      if (k > 0) extras.oikos = M(items[k].text), (i = k);
      continue;
    }
    if (x.kind === 'red' || x.kind === 'tone') {
      label = label ? `${label} · ${x.text}` : x.text;
      continue;
    }
    if (isVerse(x)) continue;
    if (isLabelText(x)) {
      label = `${x.red} ${x.text}`;
      continue;
    }
    const list = odes.get(current) ?? [];
    const lab = x.red ? (label ? `${label} · ${x.red}` : x.red) : label;
    list.push(lab ? { text: M(x.text), label: L(lab) } : { text: M(x.text) });
    odes.set(current, list);
    label = null;
  }
  return [...odes.entries()].sort((a, b) => a[0] - b[0]).map(([ode, hs]) => ({ ode, hymns: hs }));
}

/** Αρχή της Λειτουργίας / Μακαρισμών (γράφεται με διάφορους τρόπους). */
const LIT_RE = /ΕΙΣ ΤΗΝ ΛΕΙΤΟΥΡΓΙΑΝ|Εις τ[ηή]ν Λειτουργίαν|ΜΑΚΑΡΙΣΜΟΙ|Μακαρισμοί/;
const BEATITUDE = /^(Μακάριοι|Μακάριοί|Χαίρετε και αγαλλιάσθε|Χαίρετε καί αγαλλιάσθε|Μνήσθητι ημών|Εν τη βασιλεία|Εν τή βασιλεία)/;

function makarismoi(items, from, to) {
  return texts(hymns(items, from, to).filter((h) => !BEATITUDE.test(h.text)));
}

// ───────────── Κυριακή ─────────────

function parseSunday(items, from, to) {
  const gv = findFrom(items, from, (x) => isRed(x, /ΕΝ ΤΩ ΜΕΓΑΛΩ ΕΣΠΕΡΙΝΩ/), to);
  const mes = findFrom(items, gv, (x) => isRed(x, /ΜΕΣΟΝΥΚΤΙΚ|^ΕΝ (ΤΩ )?ΟΡΘΡΩ/), to);
  const th1 = findFrom(items, gv, (x) => isRed(x, /^Θεοτοκίον/), mes);
  // Αρχή Αποστίχων: γραμμή ήχου ή ετικέτα «Απόστιχα/Απόστικα» (τυπογραφικό της πηγής).
  const apostTone = findFrom(items, th1 + 2, (x) => x.kind === 'tone' || (x.kind === 'text' && /^Απόστι[χκ]α/.test(x.red ?? '')), mes);
  const th2 = findFrom(items, apostTone, (x) => isRed(x, /^Θεοτοκίον/), mes);
  const next = (i) => findFrom(items, i + 1, (x) => x.kind === 'text' && !x.red);

  const vespers = {
    kekragarion: texts(hymns(items, gv + 1, th1)),
    dogmatikon: M(items[next(th1)].text),
    aposticha: texts(hymns(items, apostTone, th2)),
    apostichaTheotokion: M(items[next(th2)].text),
  };

  const orthros = findFrom(items, mes, (x) => isRed(x, /^ΕΝ (ΤΩ )?ΟΡΘΡΩs*$/), to);
  const kath = findFrom(items, orthros, (x) => isRed(x, /^Καθίσματα/), to);
  const hyp = findFrom(items, kath, (x) => isRed(x, /Υπακοή/), to);
  // Η επικεφαλίδα «Οι Αναβαθμοί» λείπει όταν είναι τίτλος σελίδας (πλ. β΄): τότε αρχίζουν μετά την Υπακοή.
  const anavHead = findFrom(items, hyp, (x) => isRed(x, /Αναβαθμοί/), to);
  const anav = anavHead >= 0 ? anavHead : next(hyp);
  const prok = findFrom(items, anav, (x) => isRed(x, /^Προκείμενον/), to);
  const can = findFrom(items, prok, (x) => isRed(x, /^Κανών/), to);
  const ainoi = findFrom(items, can, (x) => isRed(x, /^Αίνοι|Εις τ[οό]ύ?ς Αίνους/), to);
  const lit = findFrom(items, ainoi, (x) => isRed(x, LIT_RE), to);

  if (process.env.DEBUG) console.error(where, { gv, mes, th1, apostTone, th2, orthros, kath, hyp, anav, prok, can, ainoi, lit, to });
  const extras = {};
  const odes = canon(items, can, ainoi, extras);
  const ainoiStichera = items
    .slice(ainoi + 1, lit)
    .filter((x) => x.kind === 'text' && /^--/.test(x.text))
    .map((x) => M(x.text.replace(/^--\s*/, '')));

  return {
    vespers,
    orthros: {
      kathismata: splitAfterTheotokion(hymns(items, kath + 1, hyp)),
      hypakoe: M(items[next(hyp)].text),
      anavathmoi: hymns(items, anav + 1, prok, { keepVerses: true }),
      canon: odes,
      ...extras,
      ainoi: ainoiStichera,
    },
    makarismoi: makarismoi(items, lit + 1, to),
  };
}

// ───────────── Καθημερινές ─────────────

function parseWeekday(items, from, to) {
  // Τα όρια με σειρά: Ψ.140 → Δόξα → [Απόστιχα] → Δόξα → «Μετά την α΄ Στιχολογίαν» → Κανόνες → Απόστιχα Όρθρου → Δόξα → Λειτουργία.
  const d1 = need(findFrom(items, from, (x) => isRed(x, /^Δόξα/), to), 'Δόξα (Ψ.140)');
  const k1 = need(findFrom(items, d1, (x) => isRed(x, /^Μετ[αά] τ[ηή]ν/), to), 'Καθίσματα');
  const apHead = findFrom(items, d1, (x) => isRed(x, /^Απόστιχα/), k1 < 0 ? to : k1);
  // Χωρίς επικεφαλίδα «Απόστιχα»: αρχίζουν μετά το θεοτοκίο του Ψ.140.
  const thAfterD1 = findFrom(items, d1 + 1, (x) => x.kind === 'text' && !x.red && x.text.length > 30, k1 < 0 ? to : k1);
  const ap = need(apHead >= 0 ? apHead : thAfterD1, 'Απόστιχα Εσπερινού');
  let d2 = -1;
  for (let i = ap + 1; i < (k1 < 0 ? to : k1); i++) if (items[i] && isRed(items[i], /^Δόξα/)) d2 = i;
  need(d2, 'Δόξα (Απόστιχα)');
  const can = need(findFrom(items, k1, (x) => isRed(x, /^Κανών/) || (x.kind === 'text' && /^Ωδή α΄/.test(x.red ?? '')), to), 'Κανών');
  const ap2 = need(findFrom(items, can, (x) => isRed(x, /^Απόστιχα/), to), 'Απόστιχα Όρθρου');
  const d3 = need(findFrom(items, ap2, (x) => isRed(x, /^Δόξα/), to), 'Δόξα (Απόστιχα Όρθρου)');
  const lit = findFrom(items, d3, (x) => isRed(x, /ΛΕΙΤΟΥΡΓΙΑΝ|Μακαρισμοί/), to);
  const end = (i) => (i < 0 ? from : i);
  const next = (i, end = to) => {
    // Το κείμενο μπορεί να έχει μπροστά κόκκινη παρένθεση (π.χ. «(η Παρθένος έλεγεν…)»).
    const k = findFrom(items, i + 1, (x) => x.kind === 'text' && (!x.red || /^\(/.test(x.red)) && x.text.length > 30, end);
    return k > 0 ? M(items[k].text) : undefined;
  };
  const extras = {};
  return {
    vespers: {
      kekragarion: d1 < 0 ? [] : hymns(items, from, d1),
      // (Χωρίς «Απόστιχα»: το `ap` δείχνει το ίδιο το θεοτοκίο, οπότε η αναζήτηση το περιλαμβάνει.)
      kekragarionTheotokion: d1 < 0 ? undefined : next(d1, apHead >= 0 ? apHead : end(ap) + 1),
      aposticha: ap < 0 || d2 < 0 ? [] : hymns(items, ap + 1, d2),
      apostichaTheotokion: d2 < 0 ? undefined : next(d2, end(k1)),
    },
    orthros: {
      kathismata: k1 < 0 || can < 0 ? [] : splitAfterTheotokion(hymns(items, k1, can)).filter((g) => g.length),
      canon: can < 0 ? [] : canon(items, can, ap2 < 0 ? to : ap2, extras),
      aposticha: ap2 < 0 || d3 < 0 ? [] : hymns(items, ap2 + 1, d3),
      apostichaTheotokion: d3 < 0 ? undefined : next(d3, lit < 0 ? to : lit),
    },
    makarismoi: lit > 0 ? makarismoi(items, lit + 1, to) : [],
  };
}

// ───────────── Ήχοι ─────────────

let toneLabel = '';
function parseTone(items) {
  /**
   * Αρχή ημέρας: ο πρώτος στίχος «Στίχ. α΄.» του Ψαλμού 140 μετά τη Λειτουργία της προηγούμενης,
   * και από εκεί πίσω στις κόκκινες επικεφαλίδες που προηγούνται («Στιχηρά…», «Προσόμοια…», ήχος, προσόμοιο).
   * Οι επικεφαλίδες γράφονται με πολλές παραλλαγές, ο στίχος όμως είναι σταθερός.
   */
  const dayStartAfter = (from) => {
    const v = findFrom(items, from, (x) => x.kind === 'text' && /^Στ[ιί]χ\. α΄/.test(x.red ?? ''));
    if (v < 0) return -1;
    let s = v;
    while (s > from + 1 && (items[s - 1].kind === 'red' || items[s - 1].kind === 'tone') && !/^(Δόξα|Καί νύν|Και νυν)/.test(items[s - 1].text)) s--;
    return s;
  };
  const firstWeekday = dayStartAfter(findFrom(items, 0, (x) => isRed(x, LIT_RE)));
  const starts = [firstWeekday];
  let lastLit = firstWeekday;
  for (let d = 1; d < 6; d++) {
    lastLit = findFrom(items, lastLit + 1, (x) => isRed(x, /ΕΙΣ ΤΗΝ ΛΕΙΤΟΥΡΓΙΑΝ/));
    starts.push(dayStartAfter(lastLit));
  }
  const DAYS = ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
  const days = starts.map((s, i) => {
    where = `${toneLabel} · ${DAYS[i]}`;
    if (s < 0) return need(-1, 'αρχή ημέρας'), null;
    return parseWeekday(items, s, starts[i + 1] > 0 ? starts[i + 1] : items.length);
  });
  where = `${toneLabel} · Κυριακή`;
  return { sunday: parseSunday(items, 0, firstWeekday), days };
}

/**
 * Ήχοι ανά σελίδα: 1→α΄, 2→β΄, 3→γ΄, 4→δ΄ και πλ. α΄ (χωρίζονται στο «ΕΝ ΤΩ ΜΙΚΡΩ ΕΣΠΕΡΙΝΩ»),
 * 5+6→πλ. β΄, 7→βαρύς, 8→πλ. δ΄. Η επικεφαλίδα κάθε σελίδας είναι στον τίτλο της, έξω από το σώμα.
 */
function toneChunksFromPages() {
  const page = (n) => parsePage(`${CACHE}/okt-${n}.html`);
  const p4 = page(4);
  const mid = findFrom(p4, 10, (x) => isRed(x, /ΕΝ ΤΩ ΜΙΚΡΩ ΕΣΠΕΡΙΝΩ/));
  if (mid < 0) throw new Error('Δεν βρέθηκε η αρχή του πλ. α΄ στη σελίδα 4');
  return [page(1), page(2), page(3), p4.slice(0, mid), p4.slice(mid), [...page(5), ...page(6)], page(7), page(8)];
}

// ───────────── Εωθινά ─────────────

const LETTERS = ['Α', 'Β', 'Γ', 'Δ', 'Ε', 'ΣΤ', 'Ζ', 'Η', 'Θ', 'Ι', 'ΙΑ'];

function parseEothina(items) {
  const dox = [];
  const gos = [];
  items.forEach((x, i) => {
    if (x.kind === 'text' && /^ΕΩΘΙΝΟΝ/.test(x.red ?? '')) dox.push(i);
    if (x.kind === 'text' && /^ΕΩΘΙΝΩΝ/.test(x.red ?? '')) gos.push(i);
  });
  if (dox.length !== 11 || gos.length !== 11) throw new Error(`Εωθινά: ${dox.length} δοξαστικά, ${gos.length} ευαγγέλια`);
  // Σημάδι εξαποστειλαρίου (ανεκτικό σε τυπογραφικά λάθη της πηγής: «ΕΞΑΠΟΣΤΣΙΛΑΡΙΟΝ»).
  const isExapMarker = (x) => x.kind === 'red' && /^ΕΞΑΠΟΣΤ/.test(x.text);
  return dox.map((d, k) => {
    const exapStart = k === 0 ? 0 : findFrom(items, gos[k - 1] + 1, isExapMarker, d) + 1;
    const nextMarker = k < 10 ? findFrom(items, gos[k] + 1, isExapMarker, dox[k + 1]) : items.length;
    const hs = hymns(items, exapStart, d);
    const exap = hs.find((h) => !/Θεοτοκ/.test(h.label ?? ''));
    const exapTh = hs.find((h) => /Θεοτοκ/.test(h.label ?? ''));
    const doxText = findFrom(items, d + 1, (x) => x.kind === 'text' && !x.red, gos[k]);
    const gospel = items
      .slice(gos[k] + 1, nextMarker > 0 ? nextMarker : items.length)
      .filter((x) => x.kind === 'text' && !x.red)
      .map((x) => M(x.text))
      .join(' ');
    return {
      n: k + 1,
      letter: LETTERS[k],
      exaposteilarion: exap?.text,
      exaposteilarionTheotokion: exapTh?.text,
      doxastikon: doxText > 0 ? M(items[doxText].text) : undefined,
      doxastikonTone: L(items[d].text),
      perikope: M(items[gos[k]].text),
      gospel,
    };
  });
}

// ───────────── Κύριο ─────────────

const toneChunks = toneChunksFromPages();

const tones = {};
toneChunks.forEach((chunk, i) => {
  toneLabel = `Ήχος ${i + 1}`;
  tones[i + 1] = parseTone(chunk);
});
const eothina = parseEothina(parsePage(`${CACHE}/okt-13.html`));

mkdirSync('src/data/imported', { recursive: true });
writeFileSync(OUT, JSON.stringify({ source: SOURCE, tones, eothina }));

// Αναφορά ελέγχου
for (const [t, d] of Object.entries(tones)) {
  const s = d.sunday;
  console.log(
    `Ήχος ${t}: Κυρ. Ψ140=${s.vespers.kekragarion.length} απόστ=${s.vespers.aposticha.length} καθ=${s.orthros.kathismata.map((g) => g.length).join('+')} ` +
      `αναβ=${s.orthros.anavathmoi.length} ωδές=${s.orthros.canon.length} κοντ=${s.orthros.kontakion ? '✓' : '✗'} αίνοι=${s.orthros.ainoi.length} μακ=${s.makarismoi.length} | ` +
      d.days.map((w) => !w ? '—' : `${w.vespers.kekragarion.length}/${w.vespers.aposticha.length}/${w.orthros.canon.length}/${w.orthros.aposticha.length}`).join(' '),
  );
}
if (warnings.length) console.log(`Προειδοποιήσεις:\n  ${warnings.join('\n  ')}`);
console.log('Εωθινά:', eothina.map((e) => `${e.letter}:${e.exaposteilarion ? '✓' : '✗'}${e.doxastikon ? '✓' : '✗'}${e.gospel.length > 200 ? '✓' : '✗'}`).join(' '));
