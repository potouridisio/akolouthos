// Γενικός αναλυτής «λειτουργικής ημέρας» (Τριώδιο, Πεντηκοστάριο, Μηναία):
// χωρίζει σε ακολουθίες και εντοπίζει τις θέσεις που χρειάζεται η εφαρμογή.
import { toMonotonic, normalizeLabel as L } from './monotonic.mjs';

const M = (s) => toMonotonic(s);
const ODE_NUM = { α: 1, β: 2, γ: 3, δ: 4, ε: 5, ς: 6, ϛ: 6, Ϛ: 6, στ: 6, ζ: 7, η: 8, θ: 9 };

/** Το κείμενο επικεφαλίδας ενός κομματιού (κόκκινη γραμμή, ήχος ή κόκκινο πρόθεμα). */
export const headOf = (x) => (x.kind === 'red' || x.kind === 'tone' ? x.text : (x.red ?? ''));
// (Και «ΕΣτιχ.»: τυπογραφικό της πηγής.)
const isVerse = (x) => x.kind === 'verse' || (x.kind === 'text' && /^Ε?Στ[ιί]χ/.test(x.red ?? ''));
const isHymnText = (x) => x.kind === 'text' && !isVerse(x) && !(x.red && x.text.length < 45);

function findFrom(items, from, pred, to = items.length) {
  if (from < 0) return -1;
  for (let i = from; i < Math.min(to, items.length); i++) if (items[i] && pred(items[i])) return i;
  return -1;
}

/** Ύμνοι στο [from, to) με τις κόκκινες επικεφαλίδες ως ετικέτες. */
export function hymns(items, from, to) {
  const out = [];
  let label = null;
  let verse = null;
  for (let i = from; i < to; i++) {
    const x = items[i];
    if (!x) continue;
    if (x.kind === 'red' || x.kind === 'tone') {
      label = label ? `${label} · ${x.text}` : x.text;
      continue;
    }
    // Συνέχεια της διάταξης σε απλό κείμενο («Στιχ. ι΄ και ψάλλομεν τα δέκα Στιχηρά Ιδιόμελα»): ετικέτα, όχι ύμνος.
    if (x.kind === 'text' && /^Στ[ιί]χ\.?\s*[α-ωϛ]{1,2}΄\s+και ψάλλομεν/.test(M(x.text.trim()))) {
      label = `${label ? `${label} · ` : ''}${M(x.text.trim())}`;
      continue;
    }
    if (isVerse(x)) {
      // Ο στίχος (π.χ. «Στίχ. Εις πάσαν την γην…») μπαίνει πριν από τον επόμενο ύμνο.
      verse = M(x.text.trim());
      continue;
    }
    if (x.kind === 'text' && x.red && x.text.length < 45) {
      label = `${label ? `${label} · ` : ''}${x.red} ${x.text}`.trim();
      continue;
    }
    const lab = x.red ? (label ? `${label} · ${x.red}` : x.red) : label;
    const text = M(x.text.replace(/^--\s*/, ''));
    out.push({ text, ...(lab ? { label: L(lab) } : {}), ...(verse ? { verse } : {}) });
    label = null;
    verse = null;
  }
  return out;
}

/** Κανόνας ανά ωδή, με κοντάκιο/οίκο/κάθισμα που παρεμβάλλονται. */
export function canon(items, from, to) {
  const odes = new Map();
  const extras = {};
  let current = 1;
  let label = null;
  for (let i = from; i < to; i++) {
    const x = items[i];
    // Και σύντομη γραμμή κειμένου («Κανών α΄, Ωδή θ΄, της Εορτής») ως επικεφαλίδα ωδής.
    // (Και «Συναξάριον» ως απλό κείμενο, όπως σε μερικές σελίδες του Ιουλίου.)
    const h =
      headOf(x) ||
      (x?.kind === "text" && !x.red && x.text.length < 60 && (/Ωδή (στ|[αβγδεςϛϚζηθ]) ?΄/.test(x.text) || /^Συναξάριον\.?$/.test(M(x.text.trim()))) ? x.text : "");
    const ode = /Ωδή (στ|[αβγδεςϛϚζηθ]) ?΄/.exec(h);
    if (ode) {
      current = ODE_NUM[ode[1]] ?? current;
      label = x.kind === 'text' && x.text.length < 45 ? x.text : h.replace(/^.*?Ωδή (?:στ|[αβγδεςϛϚζηθ]) ?΄[\s,·]*/, '') || null;
      if (x.kind === 'text' && x.text.length >= 45) {
        (odes.get(current) ?? odes.set(current, []).get(current)).push({ text: M(x.text) });
        label = null;
      }
      continue;
    }
    // Κάθισμα μετά την γ΄ ωδή και Συναξάριο μετά την ς΄: έως την επόμενη ωδή.
    const nextOde = () => {
      const j = findFrom(items, i + 1, (y) => /Ωδή (στ|[αβγδεςϛϚζηθ]) ?΄/.test(headOf(y)), to);
      return j < 0 ? to : j;
    };
    // Κάθισμα (και άτονο «Καθισμα») ή, στις μεγάλες εορτές, «Η Υπακοή» στη θέση του.
    if (current === 3 && /^Κ[αά]θισμα|^(Η )?Υπακοή/.test(h) && !extras.kathisma3) {
      const end = nextOde();
      const ks = hymns(items, i, end);
      if (ks.length) extras.kathisma3 = ks;
      i = end - 1;
      continue;
    }
    if (/^ΣΥΝΑΞΑΡΙΟΝ|^Συναξάριον/.test(h.replace(/\s+/g, '')) && !extras.synaxarion) {
      const end = nextOde();
      const lines = items.slice(i + 1, end).filter((y) => y.kind === 'text' || y.kind === 'verse').map((y) => M(y.text.trim()));
      if (lines.length) extras.synaxarion = lines.join('\n');
      i = end - 1;
      continue;
    }
    if (/^Κοντάκιον/.test(h) || /^Οίκος|^Ο Οίκος/.test(h)) {
      const k = findFrom(items, i + 1, isHymnText, to);
      // Μόνο παραπομπή («Κοντάκιον της Εορτής.»): το επόμενο κείμενο ανήκει σε άλλη θέση (π.χ. Συναξάριο).
      const stop = findFrom(items, i + 1, (y) => /^(Συναξάριον|ΣΥΝΑΞΑΡΙΟΝ|Κοντάκιον|Ο Οίκος|Οίκος)/.test(headOf(y).replace(/\s+(?=[Α-Ω]\s)/g, '')) || /Ωδή (στ|[αβγδεςϛϚζηθ]) ?΄/.test(headOf(y)), to);
      if (k > 0 && (stop < 0 || k < stop)) {
        extras[/^Κοντάκιον/.test(h) ? 'kontakion' : 'oikos'] = { text: M(items[k].text), ...(x.kind === 'text' && x.red ? { label: L(`${x.red} ${x.text}`) } : {}) };
        i = k;
      }
      continue;
    }
    if (x.kind === 'red' || x.kind === 'tone') {
      label = label ? `${label} · ${x.text}` : x.text;
      continue;
    }
    if (isVerse(x)) continue;
    if (x.kind === 'text' && x.red && x.text.length < 45) {
      label = `${x.red} ${x.text}`;
      continue;
    }
    const list = odes.get(current) ?? [];
    const lab = x.red ? (label ? `${label} · ${x.red}` : x.red) : label;
    list.push(lab ? { text: M(x.text), label: L(lab) } : { text: M(x.text) });
    odes.set(current, list);
    label = null;
  }
  return { odes: [...odes.entries()].sort((a, b) => a[0] - b[0]).map(([n, hs]) => ({ ode: n, hymns: hs })), ...extras };
}

// ───────────── Τμήματα ακολουθιών ─────────────

const SERVICE_RE = [
  ['compline', /ΑΠΟΔΕΙΠΝ|Απόδειπν/],
  ['other', /ΜΙΚΡΩ ΕΣΠΕΡΙΝΩ|ΜΕΣΟΝΥΚΤΙΚ|ΤΡΙΘΕΚΤ|ΩΡΑ[ΙΣ]?\b|ΤΥΠΙΚ|ΑΚΑΘΙΣΤ|ΑΓΙΑΣΜ|ΠΡΟΗΓΙΑΣΜ/],
  ['vespers', /ΕΣΠΕΡΙΝ|ΛΥΧΝΙΚ|ΕΣΠΕΡΑΣ/],
  ['orthros', /ΟΡΘΡ|ΠΡΩΙ/],
  ['liturgy', /ΛΕΙΤΟΥΡΓ|ΜΑΚΑΡΙΣΜ/],
];

/** Κεφαλαία χωρίς τόνους, για σύγκριση επικεφαλίδων. */
function upper(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
}

function serviceOf(heading) {
  for (const [k, re] of SERVICE_RE) if (re.test(heading)) return k;
  return null;
}

/** Χωρίζει μια ημέρα σε τμήματα ακολουθιών. Ο τίτλος του κεφαλαίου ορίζει το πρώτο τμήμα. */
export function segments(items, title = '') {
  const segs = [];
  let cur = { kind: serviceOf(title) ?? 'vespers', from: 0 };
  items.forEach((x, i) => {
    // Όρθρος χωρίς επικεφαλίδα: αρχίζει με «Μετά την α΄ Στιχολογίαν» ή «Θεός Κύριος».
    if (cur.kind === 'vespers' && /^(Μετά την α΄ Στιχολογ|Εις το Θεός Κύριος|Εις το, Θεός Κύριος)/.test(headOf(x))) {
      segs.push({ ...cur, to: i });
      cur = { kind: 'orthros', from: i };
      return;
    }
    if (x.kind !== 'red') return;
    // Αλλαγή ακολουθίας: κεφαλαία επικεφαλίδα ή «Εις τον Όρθρον / Εν τω Εσπερινώ…» (και με πεζά).
    const up = upper(x.text);
    const isHeading = (x.text === x.text.toUpperCase() && /[Α-Ω]{4}/.test(x.text)) || /^(ΕΙΣ|ΕΝ) (ΤΟΝ|ΤΩ|ΤΗΝ|ΤΟ) /.test(up);
    if (!isHeading || up.length > 80) return;
    const k = serviceOf(up);
    if (k && k !== cur.kind) {
      segs.push({ ...cur, to: i });
      cur = { kind: k, from: i + 1 };
    }
  });
  segs.push({ ...cur, to: items.length });
  return segs;
}

// ───────────── Θέσεις ─────────────

const isDoxa = (h) => /^Δόξα|^Δοξαστικ/.test(h);
const isKaiNyn = (h) => /^Κα[ιί] ν[υύ]ν/.test(h);
/** Επικεφαλίδα ή σύντομο κείμενο με κόκκινο ήχο (π.χ. «[Ήχος α΄] Δόξα… Και νυν…»). */
// (Όχι στίχος ψαλμού: «Στίχ. Δόξα αύτη έσται πάσι τοις οσίοις αυτού» δεν είναι το «Δόξα…» των στιχηρών.)
const headOrShort = (x) =>
  x && isVerse(x) ? '' : x?.kind === 'text' && x.red && x.text.length < 45 && /^(Δόξα|Κα[ιί] ν[υύ]ν)/.test(x.text) ? x.text : headOf(x);

/** Μετά από ομάδα στιχηρών: «Δόξα» (δοξαστικό) και «Και νυν» (θεοτοκίο). */
function doxaKaiNyn(items, from, to) {
  const out = {};
  let i = from;
  // «Της εορτής» μετά από δοξαστικό (μεθέορτα/προεόρτια): στη θέση του «Και νυν».
  let feastSlot = false;
  while (i < to) {
    const x = items[i];
    const h = headOrShort(x);
    if (!h || (!feastSlot && !isDoxa(h) && !isKaiNyn(h) && !/^Θεοτοκίον/.test(h))) break;
    // «Δόξα…» και αμέσως «Και νυν…» χωρίς ύμνο ανάμεσα: ενωμένο, ο ύμνος είναι το θεοτοκίο.
    const nextHead = findFrom(items, i + 1, (y) => headOf(y) !== '' || isHymnText(y), to);
    const doxaThenKaiNyn = isDoxa(h) && !/Κα[ιί] ν[υύ]ν/.test(h) && nextHead >= 0 && !isHymnText(items[nextHead]) && isKaiNyn(headOrShort(items[nextHead]));
    const both = (isDoxa(h) && /Κα[ιί] ν[υύ]ν/.test(h)) || doxaThenKaiNyn;
    const k = findFrom(items, i + 1, isHymnText, to);
    if (k < 0) break;
    const lab = x.kind === 'text' && x.text.length < 45 ? `${x.red ?? ''} ${x.text}`.trim() : h;
    // Ήχος: στην ίδια γραμμή («[Ήχος β΄] Δόξα…»), στην επικεφαλίδα ή σε κόκκινη γραμμή πριν από τον ύμνο.
    const toneSrc = [x.red ?? '', headOf(x), ...items.slice(i + 1, k).map((y) => headOf(y))].map((s) => M(s)).find((s) => /Ήχος\s+\S/.test(s));
    const tone = toneSrc ? /Ήχος\s+((?:πλ\.?\s*)?[αβγδ]΄|βαρύς|βαρύ)/i.exec(toneSrc)?.[1] : undefined;
    const hymn = { text: M(items[k].text), label: L(lab), ...(tone ? { tone } : {}) };
    if (both || feastSlot || isKaiNyn(h) || /^Θεοτοκίον/.test(h)) out.theotokion = hymn;
    else out.doxastikon = hymn;
    i = k + 1;
    // Επόμενο «Και νυν» μετά από δοξαστικό
    if (!both && isDoxa(h)) {
      const n = findFrom(items, i, (y) => headOf(y) !== '', to);
      // (και «Δόξα… Και νυν…» μετά από «Δοξαστικόν»: το θεοτοκίο/δογματικό που ακολουθεί)
      const hn = n >= 0 ? headOrShort(items[n]) : '';
      if (n >= 0 && (isKaiNyn(hn) || /^Θεοτοκίον/.test(headOf(items[n])) || (/^Δοξαστικ/.test(h) && isDoxa(hn) && /Κα[ιί] ν[υύ]ν/.test(hn)))) {
        i = n;
        continue;
      }
      if (n >= 0 && /^[Ττ]ης [Εε]ορτής/.test(M(headOf(items[n])))) {
        feastSlot = true;
        i = n;
        continue;
      }
    }
    break;
  }
  return out;
}

const STOP_VESPERS = /^(Δόξα|Δοξαστικ|Κα[ιί] ν[υύ]ν|Θεοτοκίον|Είσοδος|Προκείμενον|Απ[οό]στι[χκ]α|Εις τ[οό]ν Στίχον|Απολυτ[ιί]κ[ιί]ο[νv]|Εις τ[ηή]ν Λιτήν|.*Ανάγνωσμα)/;

function vespers(items, from, to) {
  const out = {};
  // Ψαλμός 140: από την αρχή (ή «Κύριε εκέκραξα/Στιχηρά») έως το πρώτο «Δόξα»/σημάδι.
  let s = findFrom(items, from, (x) => /Κύριε εκέκραξα|Στιχηρ|Προσόμοια/.test(headOf(x)), to);
  if (s < 0) s = from;
  // Τμήμα που αρχίζει κατευθείαν με «Απόστιχα» (Τριώδιο, καθημερινές της Τυρινής): χωρίς στιχηρά Ψ.140.
  const firstHead = findFrom(items, from, (x) => headOf(x) !== '', to);
  const startsWithAposticha = firstHead >= 0 && /^(Τα )?Απ[οό]στι[χκ]α|^Εις τ[οό]ν Στίχον/.test(headOf(items[firstHead])) && s === from;
  const d = startsWithAposticha ? firstHead : findFrom(items, s + 1, (x) => STOP_VESPERS.test(headOrShort(x)), to);
  const end = d < 0 ? to : d;
  out.stichera = startsWithAposticha ? [] : hymns(items, s, end);
  if (d >= 0 && !startsWithAposticha) Object.assign(out, prefix('stichera', doxaKaiNyn(items, d, to)));
  // Τελευταίο «στιχηρό» με ετικέτα «Θεοτοκίον/Θεοτοκία» (χωρίς «Δόξα… Και νυν…» στην πηγή): είναι το θεοτοκίο.
  const lastSt = out.stichera[out.stichera.length - 1];
  if (!out.sticheraTheotokion && out.stichera.length > 1 && /^Θεοτοκί/.test(lastSt?.label ?? '')) {
    out.stichera = out.stichera.slice(0, -1);
    out.sticheraTheotokion = lastSt;
  }
  // Απόστιχα
  const a = findFrom(items, end, (x) => /^(Τα )?Απ[οό]στι[χκ]α|^Εις τ[αά] Απ[οό]στι[χκ]α|^Εις τ[οό]ν Στίχον|Ιδιόμελα του Στίχου/.test(headOf(x)), to);
  // Χωρίς επικεφαλίδα (Πεντηκοστάριο): τα απόστιχα αρχίζουν μετά το Προκείμενο και τους στίχους του.
  // (Η επικεφαλίδα μπορεί να έχει τον πρώτο ύμνο στην ίδια γραμμή: κόκκινη αρχή και κείμενο.)
  let aStart = a >= 0 ? (items[a].kind === 'text' && items[a].red && items[a].text.length > 60 ? a : a + 1) : -1;
  if (a < 0) {
    const pk = findFrom(items, end, (x) => /^Προκείμενον/.test(headOf(x)), to);
    if (pk >= 0) {
      let j = pk + 1;
      if (items[j]?.kind === 'text' && !items[j].red) j++;
      while (items[j] && isVerse(items[j])) j++;
      const next = items[j];
      // (ή κατευθείαν ύμνος με στίχο μετά, π.χ. Διακαινήσιμος «ΓΕΩ»)
      const hymnWithVerse = next && next.kind === 'text' && !next.red && next.text.length > 60 && items[j + 1] && isVerse(items[j + 1]);
      if (hymnWithVerse) aStart = j;
      else if (next && (next.kind === 'red' || next.kind === 'tone') && !/^Απολυτ|Ανάγνωσμα|^\(Κεφ|^ΤΗ |^ΕΙΣ ΤΟ|^Εις την Λιτήν|Διάκονος|Ευχ/.test(headOf(next))) aStart = j;
    }
    // Ή κατευθείαν με «Αναστάσιμον» (καθημερινές του Πεντηκοσταρίου χωρίς προκείμενο στο βιβλίο).
    if (aStart < 0) {
      const an = findFrom(items, end, (x) => /^Αναστάσιμον|^Κατανυκτικ/.test(headOf(x)), to);
      const apolIdx = findFrom(items, end, (x) => /^Απολυτ[ιί]κ[ιί]ο[νv]|^ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ/.test(headOf(x)), to);
      if (an >= 0 && (apolIdx < 0 || an < apolIdx)) aStart = an;
    }
    // Ή «Στιχηρά ιδιόμελα» μετά τα αναγνώσματα, με στίχο ανάμεσα (Μεσοπεντηκοστή): απόστιχα χωρίς επικεφαλίδα.
    if (aStart < 0) {
      let lastReading = -1;
      for (let i = end; i < to; i++) if (/Ανάγνωσμα/.test(headOf(items[i])) && !/Λιτήν/.test(headOf(items[i]))) lastReading = i;
      const st = lastReading >= 0 ? findFrom(items, lastReading + 1, (x) => /^Στιχηρ/.test(M(headOf(x))), to) : -1;
      const apolIdx = findFrom(items, end, (x) => /^Απολυτ[ιί]κ[ιί]ο[νv]|^ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ/.test(headOf(x)), to);
      if (st >= 0 && (apolIdx < 0 || st < apolIdx) && items.slice(st + 1, st + 5).some((y) => isVerse(y))) aStart = st;
    }
  }
  if (aStart >= 0) {
    const ad = findFrom(items, aStart, (x) => isDoxa(headOrShort(x)) || isKaiNyn(headOrShort(x)) || /^Θεοτοκίον|Απολυτ[ιί]κ[ιί]ο[νv]|Νυν απολύεις|Νύν απολύεις|^Ευχ[ήη]|ΕΥΧΗ|^ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ/.test(headOf(x)), to);
    out.aposticha = hymns(items, aStart, ad < 0 ? to : ad);
    if (ad >= 0) Object.assign(out, prefix('aposticha', doxaKaiNyn(items, ad, to)));
    lastAsTheotokion(out);
  }
  // Προκείμενο του Εσπερινού (μέγα προκείμενο, π.χ. Διακαινήσιμος): ήχος, κείμενο, στίχοι.
  const vpk = findFrom(items, end, (x) => /^Προκείμενον/.test(headOf(x)) && x.kind === 'red', to);
  if (vpk >= 0 && items[vpk + 1]?.kind === 'text' && !items[vpk + 1].red) {
    const verses = [];
    for (let j = vpk + 2; items[j] && isVerse(items[j]); j++) verses.push(M(items[j].text.trim()));
    out.prokeimenon = { tone: M(headOf(items[vpk]).replace(/^Προκείμενον\.?\s*/, '').replace(/\.$/, '')), text: M(items[vpk + 1].text.trim()), verses };
  }
  // Απολυτίκιο
  const ap = findFrom(items, from, (x) => /^Απολυτ[ιί]κ[ιί]ο[νv]/.test(headOf(x)), to);
  if (ap >= 0) {
    const k = findFrom(items, ap, isHymnText, to);
    if (k >= 0) out.apolytikion = { text: M(items[k].text), ...(items[ap].kind === 'text' ? { label: L(`${items[ap].red} ${items[ap].text}`) } : {}) };
  }
  // Λιτή: ιδιόμελα έως τα Απόστιχα, με δοξαστικό/θεοτοκίο.
  const l = findFrom(items, from, (x) => /Εις τ[ηή]ν Λιτήν/.test(headOf(x)), to);
  if (l >= 0) {
    const le = findFrom(items, l + 1, (x) => /^(Τα )?Απ[οό]στι[χκ]α|^Εις τ[αά] Απ[οό]στι[χκ]α|^Εις τ[οό]ν Στίχον|^Απολυτ[ιί]κ[ιί]ο[νv]/.test(headOf(x)), to);
    const ld = findFrom(items, l + 1, (x) => isDoxa(headOf(x)) || isKaiNyn(headOf(x)), le < 0 ? to : le);
    const lity = hymns(items, l, ld < 0 ? (le < 0 ? to : le) : ld);
    if (lity.length) out.lity = lity;
    if (ld >= 0) Object.assign(out, prefix('lity', doxaKaiNyn(items, ld, le < 0 ? to : le)));
  }
  // Αναγνώσματα: τίτλος, κεφάλαια («(Κεφ. …)») και κείμενο.
  out.readings = [];
  for (let i = from; i < to; i++) {
    const h = headOf(items[i]);
    if (!/Ανάγνωσμα/.test(h) || /Εις τ[ηή]ν Λιτήν/.test(h)) continue;
    // Σκέτη αρίθμηση («Ανάγνωσμα Β΄») πριν από τον πραγματικό τίτλο: δεν είναι ανάγνωσμα.
    if (/^Ανάγνωσμα\s*[Α-Ω]{0,2}΄?\.?$/.test(M(h).trim()) && /Ανάγνωσμα/.test(headOf(items[i + 1]))) continue;
    let title = M(h).replace(/\.$/, '');
    let j = i + 1;
    // Η παραπομπή «(Κεφ. …)» μπορεί να είναι κόκκινη ή απλό σύντομο κείμενο.
    if ((items[j]?.kind === 'red' || (items[j]?.kind === 'text' && !items[j].red && items[j].text.length < 60)) && /^\(/.test(items[j].text.trim())) {
      title += ` ${M(items[j].text)}`;
      j++;
    } else if (items[j]?.kind === 'text' && /^\(/.test((items[j].red ?? '').trim()) && items[j].text.length < 60) {
      // Σπασμένη παραπομπή: κόκκινο «(Κεφ.» και το υπόλοιπο «ΛΑ΄, 3–16)» ως κείμενο.
      title += ` ${M(`${items[j].red.trim()} ${items[j].text.trim()}`)}`;
      j++;
    }
    // Παλιά μορφή: τίτλος (κόκκινο) και κείμενο στο ίδιο κομμάτι.
    const own = items[i].kind === 'text' && items[i].text.length > 80 ? items[i] : null;
    // (Και κομμάτι που η πηγή σημειώνει λάθος ως «ήχο», όταν είναι μακρύ κείμενο, π.χ. 17/5.)
    const body = own ?? ((items[j]?.kind === 'text' || items[j]?.kind === 'tone') && items[j].text.length > 80 ? items[j] : null);
    out.readings.push({ label: title, ...(body ? { text: M(body.text) } : { text: '' }) });
  }
  return out;
}

/**
 * Απόστιχα χωρίς «Δόξα… Και νυν…» στην πηγή (που παραλείπει την επικεφαλίδα): αν από το δεύτερο και μετά
 * έχουν στίχο και το τελευταίο όχι, το τελευταίο είναι το «Και νυν» (π.χ. 19/8 «Πάντες οι γηγενείς»).
 */
function lastAsTheotokion(out) {
  const ap = out.aposticha;
  if (!ap || ap.length < 4 || out.apostichaDoxastikon || out.apostichaTheotokion) return;
  const last = ap[ap.length - 1];
  if (last.verse || !ap.slice(1, -1).every((h) => h.verse)) return;
  out.aposticha = ap.slice(0, -1);
  out.apostichaTheotokion = last;
}

function prefix(p, o) {
  const r = {};
  if (o.doxastikon) r[`${p}Doxastikon`] = o.doxastikon;
  if (o.theotokion) r[`${p}Theotokion`] = o.theotokion;
  return r;
}

// Αρχή κανόνα: «Κανών» ή οποιαδήποτε ωδή (τα τριώδια της Τεσσαρακοστής δεν αρχίζουν από την α΄).
const CANON_START = (h) => /^(Ο )?(πρώτος |δεύτερος |τρίτος )?Κανών|^Κανών|^Τριώδιον|^Διώδιον|^Τετραώδιον|Ωδή (?:στ|[αβγδεςϛϚζηθ]) ?΄/.test(h);
const CANON_END = /Εξαποστειλάρι|Φωταγωγικ|Εις τους Αίνους|Εις τούς Αίνους|^Αίνοι|^(Τα )?Απ[οό]στι[χκ]α|Δοξολογία/;

function orthros(items, from, to) {
  const out = {};
  const c = findFrom(items, from, (x) => CANON_START(headOf(x)), to);
  const ce = findFrom(items, c < 0 ? from : c + 1, (x) => CANON_END.test(headOf(x)), to);
  // Καθίσματα: από την αρχή του Όρθρου έως τον κανόνα, σε ομάδες ανά «Κάθισμα/Στιχολογία».
  const kEnd = c < 0 ? (ce < 0 ? to : ce) : c;
  // Προκείμενο του Όρθρου (εορτές): ήχος, κείμενο, στίχοι.
  const pk = findFrom(items, from, (x) => /^Προκείμενον/.test(M(headOf(x))), kEnd);
  // Συμπτυγμένη μορφή (Μηναίο Αυγούστου): «Προκείμενον Ήχος δ΄ Στίχ.» με το προκείμενο και τον στίχο
  // στο ίδιο κομμάτι, χωρισμένα με τελεία.
  const pkMerged = pk >= 0 && items[pk].kind === 'text' && /Στ[ιί]χ/.test(M(items[pk].red ?? ''));
  if (pkMerged) {
    const [text, ...verses] = items[pk].text.trim().split(/(?<=\.)\s+(?=\p{Lu})/u).map((x) => M(x.trim()));
    const tone = M(items[pk].red ?? '').replace(/^Προκείμενον\.?\s*/, '').replace(/(\s*Στ[ιί]χ\.?)+\s*$/, '');
    if (text) out.prokeimenon = { tone, text, verses };
  } else if (pk >= 0 && items[pk + 1]?.kind === 'text' && !items[pk + 1].red) {
    const verses = [];
    for (let j = pk + 2; items[j] && isVerse(items[j]); j++) verses.push(M(items[j].text.trim()));
    out.prokeimenon = { tone: M(headOf(items[pk]).replace(/^Προκείμενον\.?\s*/, '').replace(/\.$/, '')), text: M(items[pk + 1].text.trim()), verses };
  }
  // Ιδιόμελο μετά τον Ν΄ ψαλμό.
  // Συμπτυγμένη μορφή (Μηναίο Αυγούστου): «Δόξα… Και νυν… Ελέησόν με… ανόμημά μου» και το ιδιόμελο στο ίδιο κομμάτι.
  const isMerged50 = (x) => x.kind === 'text' && !isVerse(x) && /Ελέησ[οό]ν με,? ο Θεός/.test(M(x.text)) && /ανόμημά μου\.?\s*\S/.test(M(x.text));
  const shortHead = (x) => headOf(x) || (x?.kind === 'text' && !x.red && x.text.length < 50 ? x.text : '');
  const idi = findFrom(items, pk >= 0 ? pk : from, (x) => /[Ιι]διόμελον/.test(shortHead(x)) && !/Λιτήν/.test(shortHead(x)), kEnd);
  const mergedTail = (x) => {
    const tail = M(x.text).split(/ανόμημά μου\.?\s*/).pop()?.trim();
    return tail && tail.length > 40 ? tail : undefined;
  };
  if (idi >= 0) {
    // (Η επικεφαλίδα «Ιδιόμελον» μπορεί να συνοδεύει το συμπτυγμένο κομμάτι με τον ύμνο στο τέλος του.)
    const own = isMerged50(items[idi]) ? mergedTail(items[idi]) : undefined;
    const t = own ? -1 : findFrom(items, idi + 1, isHymnText, kEnd);
    if (own) out.idiomelon50 = { text: own };
    else if (t >= 0) out.idiomelon50 = { text: M(items[t].text), label: L(shortHead(items[idi])) };
  } else if (pk >= 0) {
    // Χωρίς «Ιδιόμελον»: ο ύμνος αμέσως μετά τον στίχο «Ελέησόν με, ο Θεός» (π.χ. Κυριακή των Βαΐων).
    const v50 = findFrom(items, pk, (x) => isVerse(x) && /^Ελέησ[οό]ν με,? ο Θεός/i.test(M(x.text.trim())), kEnd);
    const t = v50 >= 0 ? findFrom(items, v50 + 1, isHymnText, kEnd) : -1;
    if (t >= 0 && t - v50 <= 2) out.idiomelon50 = { text: M(items[t].text) };
    const m = findFrom(items, pk, isMerged50, kEnd);
    const tail = !out.idiomelon50 && m >= 0 ? mergedTail(items[m]) : undefined;
    if (tail) out.idiomelon50 = { text: tail };
    // Ή χωρίς στίχο: «Και νυν… Ταις της Θεοτόκου…», ήχος, και αμέσως το ιδιόμελο (π.χ. 21/5).
    if (!out.idiomelon50) {
      const kn = findFrom(items, pk, (x) => /^Κα[ιί] ν[υύ]ν.*Ταις της Θεοτόκου/.test(M(headOrShort(x) || headOf(x))), kEnd);
      const t = kn >= 0 ? findFrom(items, kn + 1, isHymnText, kEnd) : -1;
      if (t >= 0 && t - kn <= 3) out.idiomelon50 = { text: M(items[t].text) };
    }
  }
  const ks = [];
  let k = findFrom(items, from, (x) => /Κάθισμα|Καθίσματα|Στιχολογ/.test(headOf(x)), kEnd);
  while (k >= 0) {
    const next = findFrom(items, k + 1, (x) => /Στιχολογ|^Μετά τ|^Ο Ν΄|Πολυέλε|Ευλογητάρια|Ψαλμός Ν/.test(headOf(x)), kEnd);
    const group = hymns(items, k, next < 0 ? kEnd : next);
    if (group.length) ks.push(group);
    k = next;
  }
  out.kathismata = ks;
  if (c >= 0) {
    const cn = canon(items, c, ce < 0 ? to : ce);
    out.canon = cn.odes;
    if (cn.kontakion) out.kontakion = cn.kontakion;
    if (cn.oikos) out.oikos = cn.oikos;
    if (cn.kathisma3) out.kathisma3 = cn.kathisma3;
    if (cn.synaxarion) out.synaxarion = cn.synaxarion;
  }
  // Κοντάκιο/Οίκος πριν από τον κανόνα (Μ. Εβδομάδα: «Διώδιο/Τριώδιο» μετά το Ευαγγέλιο).
  if (!out.kontakion) {
    const kk = findFrom(items, from, (x) => /^Κοντάκιον/.test(M(headOf(x))), c >= 0 ? c : to);
    const kt = kk >= 0 ? findFrom(items, kk + 1, isHymnText, to) : -1;
    if (kt >= 0 && kt - kk <= 3) out.kontakion = { text: M(items[kt].text), label: L(`${headOf(items[kk])} ${items[kk].kind === 'text' ? items[kk].text : ''}`.trim()) };
    const oi = kk >= 0 ? findFrom(items, kt + 1, (x) => /^Ο Οίκος|^Οίκος/.test(M(headOf(x))), to) : -1;
    const ot = oi >= 0 ? findFrom(items, oi + 1, isHymnText, to) : -1;
    if (!out.oikos && ot >= 0 && ot - oi <= 3) out.oikos = { text: M(items[ot].text) };
  }
  const ex = findFrom(items, from, (x) => /Εξαποστειλάρι|Φωταγωγικ/.test(headOf(x)), to);
  // Αίνοι: «Εις τους Αίνους» ή (Πεντηκοστάριο) κατευθείαν «Στιχηρά Αναστάσιμα» μετά το εξαποστειλάριο.
  const ai = findFrom(items, from, (x) => /Αίνους|^Αίνοι/.test(headOf(x)), to) >= 0 ? findFrom(items, from, (x) => /Αίνους|^Αίνοι/.test(headOf(x)), to) : findFrom(items, Math.max(from, ex), (x) => /^Στιχηρά Αναστάσιμα|^Ιστώμεν Στίχους/.test(headOf(x)), to);
  if (ex >= 0) {
    const exEnd = findFrom(items, ex + 1, (x) => /Αίνους|^Αίνοι|^Στιχηρά Αναστάσιμα|^(Τα )?Απ[οό]στι[χκ]α|^Εις τ[οό]ν Στίχον|Δοξολογία|ΛΕΙΤΟΥΡΓ|Λειτουργ|^Αντίφωνο|^Μακαρισμ|^Κοινωνικ|^Εις το,? Εξαιρέτως/.test(headOf(x)), to);
    out.exaposteilaria = hymns(items, ex, exEnd < 0 ? to : exEnd);
  }
  if (ai >= 0) {
    const ad = findFrom(items, ai + 1, (x) => isDoxa(headOrShort(x)) || isKaiNyn(headOrShort(x)) || /^Θεοτοκίον|Δοξολογία|ΛΕΙΤΟΥΡΓ/.test(headOf(x)), to);
    out.ainoi = hymns(items, ai, ad < 0 ? to : ad).filter((h) => !/^\d+\./.test(h.text));
    if (ad >= 0) Object.assign(out, prefix('ainoi', doxaKaiNyn(items, ad, to)));
  }
  let ap = findFrom(items, Math.max(ai, ex, c, from), (x) => /^(Τα )?Απ[οό]στι[χκ]α|^Εις τ[αά] Απ[οό]στι[χκ]α|^Εις τ[οό]ν Στίχον/.test(headOf(x)), to);
  // Πεντηκοστάριο: «Στιχηρά Προσόμοια …» αμέσως μετά το «Δόξα… Και νυν…» των Αίνων, πριν από αντίφωνα/Λειτουργία.
  if (ap < 0 && ai >= 0) {
    const aiEnd = findFrom(items, ai + 1, (x) => isDoxa(headOrShort(x)) || isKaiNyn(headOrShort(x)), to);
    const lit = findFrom(items, ai + 1, (x) => /^Αντίφωνον|^Εισοδικόν|ΛΕΙΤΟΥΡΓ|Μακαρισμ/.test(headOf(x) || x.text), to);
    const cand = aiEnd >= 0 ? findFrom(items, aiEnd + 1, (x) => /^Στιχηρά Προσόμοια|^Στιχηρά/.test(headOf(x)), lit < 0 ? to : lit) : -1;
    if (cand >= 0) ap = cand;
  }
  if (ap >= 0) {
    const ad = findFrom(items, ap + 1, (x) => isDoxa(headOrShort(x)) || isKaiNyn(headOrShort(x)) || /^Θεοτοκίον|^Απολυτ[ιί]κ[ιί]ο[νv]|Δοξολογία|Αντίφωνα|^Αντίφωνον|Εξαιρέτως|^Κοινωνικόν|^Μακαρισμ|ΛΕΙΤΟΥΡΓ/.test(headOf(x)), to);
    // (Η επικεφαλίδα μπορεί να έχει τον πρώτο ύμνο στην ίδια γραμμή.)
    const apFirst = items[ap].kind === 'text' && items[ap].red && items[ap].text.length > 60 ? ap : ap + 1;
    out.aposticha = hymns(items, apFirst, ad < 0 ? to : ad);
    if (ad >= 0) Object.assign(out, prefix('aposticha', doxaKaiNyn(items, ad, to)));
    lastAsTheotokion(out);
  }
  return out;
}

/** Ανάλυση μίας ημέρας: { vespers, orthros } (το πρώτο τμήμα κάθε είδους). */
export function parseDay(rawItems, title = '', { preferFirst = false } = {}) {
  // Στίχος σε δύο γραμμές (κόκκινο «Στιχ.» και ο στίχος από κάτω): μία γραμμή στίχου.
  const items = [];
  for (let i = 0; i < rawItems.length; i++) {
    const x = rawItems[i];
    const n = rawItems[i + 1];
    if (x.kind === 'red' && /^Στ[ιί]χ(ος|\.)?$/.test(x.text.trim()) && n?.kind === 'text' && !n.red && n.text.length < 160) {
      items.push({ kind: 'text', red: x.text.trim(), text: n.text });
      i++;
    } else items.push(x);
  }
  const segs = segments(items, title);
  const day = {};
  // Το μεγαλύτερο τμήμα κάθε είδους (π.χ. όχι το κενό πριν από τον Μικρό Εσπερινό).
  // Προτιμάται το πρώτο τμήμα με αρκετούς ύμνους (το τελευταίο μπορεί να είναι της επόμενης ημέρας).
  const hymnCount = (s) => items.slice(s.from, s.to).filter(isHymnText).length;
  const largest = (kind) => {
    const all = segs.filter((s) => s.kind === kind);
    return (preferFirst ? all.find((s) => hymnCount(s) >= 4) : undefined) ?? all.sort((a, b) => b.to - b.from - (a.to - a.from))[0];
  };
  let v = largest('vespers');
  let o = largest('orthros');
  if (v && !o) {
    // Μ. Πέμπτη εσπέρας: ο Όρθρος της Μ. Παρασκευής αρχίζει με «ΑΚΟΛΟΥΘΙΑ ΤΩΝ … ΠΑΘΩΝ».
    const pathi = findFrom(items, v.from, (x) => x.kind === 'red' && /^ΑΚΟΛΟΥΘΙΑ ΤΩΝ .*ΠΑΘΩΝ/.test(x.text), v.to);
    if (pathi >= 0) {
      o = { kind: 'orthros', from: pathi, to: v.to };
      v = { ...v, to: pathi };
    }
  }
  if (v && !o) {
    // Σελίδα χωρίς «ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ»: ο Όρθρος αρχίζει με το πρώτο κάθισμα ή τον κανόνα μετά το απολυτίκιο.
    const ap = findFrom(items, v.from, (x) => /^Απολυτ[ιί]κ[ιί]ο[νv]/.test(headOf(x)), v.to);
    if (ap >= 0) {
      const os = findFrom(items, ap + 1, (x) => CANON_START(headOf(x)) || /^Κάθισμα|Στιχολογ/.test(headOf(x)), v.to);
      if (os >= 0) {
        o = { kind: 'orthros', from: os, to: v.to };
        v = { ...v, to: os };
      }
    }
  }
  if (v) day.vespers = vespers(items, v.from, v.to);
  if (o) day.orthros = orthros(items, o.from, o.to);
  const lit = liturgyPart(items, o ? o.from : 0);
  if (lit) day.liturgy = lit;
  return day;
}

/**
 * Η Λειτουργία της εορτής (Δεσποτικές/Θεομητορικές): αντίφωνα με στίχους και εφύμνια, εισοδικό,
 * «Εις το, Εξαιρέτως» (αντί του «Άξιόν εστιν») και κοινωνικό. Στη μορφή «[[ετικέτα]] κείμενο».
 */
function liturgyPart(items, from) {
  // (Πολυτονικές πηγές, π.χ. Τριώδιο: «ΕΙΣ ΤΗΝ ΛΕΙΤΟΥΡΓΙΑΝ», «Ἀντίφωνον α΄», και αραιωμένα γράμματα «Ε ι σ ο δ ι κ ο ν».)
  const H = (x) => M(headOf(x));
  const compact = (x) => H(x).replace(/\s+/g, '');
  const isEis = (x) => /Εισοδικόν/i.test(compact(x));
  const start = findFrom(items, from, (x) => /^Εις την Λειτουργίαν|^Αντίφωνον (Α|α)΄/i.test(H(x)), items.length);
  if (start < 0) return null;
  const out = {};
  // Συμπτυγμένη μορφή (π.χ. Μεταμόρφωση): όλες οι επικεφαλίδες («Αντίφωνον Α΄ Στίχος α΄ … Εισοδικόν») σε ένα
  // κόκκινο και όλο το κείμενο σε ένα κομμάτι. Εισοδικό: οι δύο τελευταίες προτάσεις, όταν η τελευταία είναι το
  // «Σώσον ημάς…». Τα υπόλοιπα, αντίφωνα.
  const merged = findFrom(items, start, (x) => x.kind === 'text' && /Αντίφωνον/i.test(H(x)) && /Εισοδικόν\s*$/i.test(compact(x)), items.length);
  if (merged >= 0 && merged - start < 5) {
    const sentences = M(items[merged].text.trim()).split(/(?<=[.;·])\s*(?=\p{Lu})/u);
    const last = sentences.length >= 2 && /^Σώσον ημάς/.test(sentences[sentences.length - 1]);
    out.antiphons = `[[Αντίφωνα]]\n${(last ? sentences.slice(0, -2) : sentences).join(' ')}`;
    if (last) out.eisodikon = sentences.slice(-2).join('\n');
  }
  const antiphons = [];
  let eisAt = -1;
  let i = start;
  for (; i < items.length; i++) {
    const h = H(items[i]);
    if (/^Κοινωνικόν|^Εις το,? Εξαιρέτως/i.test(h)) break;
    if (isEis(items[i])) {
      // Ο τελευταίος στίχος του Γ΄ αντιφώνου μπορεί να είναι στο ίδιο κομμάτι με την επικεφαλίδα.
      if (items[i].kind === 'text' && /^Στ[ιί]χ/.test(h) && antiphons.length) antiphons.push(`Στίχ. ${M(items[i].text.trim())}`);
      eisAt = i;
      break;
    }
    const a = /Αντίφωνον (Α|Β|Γ)΄/i.exec(h);
    if (a) {
      antiphons.push(`[[Αντίφωνο ${a[1].toUpperCase()}΄]]`);
      if (items[i].kind === 'text' && /^Στ[ιί]χ/.test(h)) {
        // «Στίχ. δ΄. Αντίφωνον Γ΄» με κείμενο: ο στίχος ανήκει στο προηγούμενο αντίφωνο.
        antiphons.splice(antiphons.length - 1, 0, `Στίχ. ${M(items[i].text.trim())}`);
      }
      continue;
    }
    const x = items[i];
    if (!antiphons.length || x.kind !== 'text') continue;
    if (isVerse(x)) antiphons.push(`Στίχ. ${M(x.text.trim())}`);
    else if (x.text.length > 15) antiphons.push(M(x.text.trim()));
  }
  if (antiphons.length > 1 && !out.antiphons) out.antiphons = antiphons.join('\n');
  // Επικεφαλίδα άλλης ενότητας: πριν από αυτήν δεν βρέθηκε κείμενο της ζητούμενης.
  const SECTION = /^(Κοινωνικόν|Εις το,? Εξαιρέτως|Αντίφωνον|Εισοδικόν|Απολυτ[ιί]κ|Κοντάκιον|Ο Απόστολος|Αλληλούια|Ευαγγέλιον|Προκείμενον|ΕΙΣ |ΕΝ ΤΩ)/i;
  const after = (k) => {
    if (k < 0) return null;
    const lines = [];
    for (let j = k + 1; j < items.length && lines.length < 3; j++) {
      const y = items[j];
      // (Κείμενο με κόκκινο «Ήχος…» μπροστά: είναι το ίδιο το εισοδικό/κοινωνικό.)
      if (y.kind !== 'text' || (y.red && !isVerse(y) && !/^Ήχος/.test(M(y.red)))) {
        if (lines.length) break;
        // Πριν από το κείμενο: ήχος, προσόμοιο κ.λπ. επιτρέπονται. Νέα ενότητα όχι.
        if (SECTION.test(M(headOf(y)))) break;
        continue;
      }
      lines.push(M(y.text.trim()));
    }
    return lines.length ? lines : null;
  };
  const eis = after(eisAt >= 0 ? eisAt : findFrom(items, start, isEis, items.length));
  if (eis && !out.eisodikon) out.eisodikon = eis.slice(0, 2).join('\n');
  const ex = after(findFrom(items, start, (x) => /^Εις το,? Εξαιρέτως/i.test(H(x)), items.length));
  if (ex) out.axion = ex.join('\n');
  const kn = after(findFrom(items, start, (x) => /^Κοινωνικόν/i.test(H(x)), items.length));
  if (kn) out.koinonikon = kn[0];
  return Object.keys(out).length ? out : null;
}

/** Σύντομη αναφορά πληρότητας ημέρας. */
export function summary(day) {
  const v = day.vespers ?? {};
  const o = day.orthros ?? {};
  return [
    `Ψ140=${v.stichera?.length ?? 0}${v.sticheraDoxastikon ? '+Δ' : ''}${v.sticheraTheotokion ? '+Θ' : ''}`,
    `απόστ=${v.aposticha?.length ?? 0}`,
    `απολ=${v.apolytikion ? '✓' : '–'}`,
    `καθ=${o.kathismata?.length ?? 0}`,
    `ωδές=${o.canon?.length ?? 0}`,
    `κοντ=${o.kontakion ? '✓' : '–'}`,
    `εξαπ=${o.exaposteilaria?.length ?? 0}`,
    `αίνοι=${o.ainoi?.length ?? 0}${o.ainoiDoxastikon ? '+Δ' : ''}`,
    `απόστΟ=${o.aposticha?.length ?? 0}`,
  ].join(' ');
}
