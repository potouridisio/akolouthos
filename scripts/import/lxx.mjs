// Αναγνώσματα της Παλαιάς Διαθήκης που το Τριώδιο/Μηναίο δίνει μόνο ως παραπομπή (π.χ. Μέγα Σάββατο):
// το κείμενο από την Παλαιά Διαθήκη κατά τους Ο΄ (Βικιθήκη, el.wikisource.org, ο Δανιήλ κατά Θεοδοτίωνα,
// όπως στην εκκλησιαστική χρήση). Συμπληρώνει ΜΟΝΟ αναγνώσματα χωρίς κείμενο. Τρέχει μετά τους importers
// του Τριωδίου/Πεντηκοσταρίου/Μηναίου και πριν από το accents.mjs.
// Χρήση: node scripts/import/lxx.mjs (κατεβάζει ό,τι λείπει στο .cache/wikisource).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { toMonotonic } from './monotonic.mjs';

const CACHE = '.cache/wikisource';
const SOURCE = 'Η Παλαιά Διαθήκη κατά τους Ο΄ (Βικιθήκη)';

// Ταίριασμα χωρίς τόνους: οι πηγές γράφουν τα ΐ/ό σε διαφορετικές μορφές Unicode.
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Βιβλίο (από τον τίτλο του αναγνώσματος, χωρίς τόνους) → σελίδα της Βικιθήκης και όνομα αρχείου στο cache. */
const BOOKS = [
  [/Γ[ει]νεσεως/, 'Γένεσις', 'genesis'],
  [/Εξοδου/, 'Έξοδος', 'exodus'],
  [/Ησαιου/, 'Ησαΐας', 'isaiah'],
  [/Ιωνα/, 'Ιωνάς', 'jonah'],
  [/Ναυη/, 'Ιησούς του Ναυή', 'joshua'],
  [/Σοφονιου/, 'Σοφονίας', 'zephaniah'],
  [/Βασιλειων τεταρτης/, "Βασιλειών Δ'", '4kings'],
  [/Ιερεμιου/, 'Ιερεμίας', 'jeremiah'],
  [/Δανιηλ/, 'Δανιήλ (Θεοδοτίων)', 'daniel'],
];

const NUM = { α: 1, β: 2, γ: 3, δ: 4, ε: 5, ϛ: 6, ς: 6, ζ: 7, η: 8, θ: 9, ι: 10, κ: 20, λ: 30, μ: 40, ν: 50, ξ: 60, ο: 70, π: 80, ϟ: 90, ρ: 100 };
/** Αριθμός: αραβικός («24») ή ελληνικός («ΙΓ΄», «λη'», «ΣΤ'»). */
function greekNum(s) {
  if (/^\s*\d+\s*$/.test(s)) return Number(s);
  const t = s.toLowerCase().replace(/[΄'’ʹʹ]/g, '').trim();
  let n = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === 'σ' && t[i + 1] === 'τ') {
      n += 6;
      i++;
      continue;
    }
    n += NUM[t[i]] ?? NaN;
  }
  return n;
}

async function page(title, file) {
  const path = `${CACHE}/${file}.txt`;
  if (!existsSync(path)) {
    mkdirSync(CACHE, { recursive: true });
    const res = await fetch(`https://el.wikisource.org/w/index.php?title=${encodeURIComponent(title)}&action=raw`, {
      headers: { 'User-Agent': 'analogio-import (liturgical texts)' },
    });
    if (!res.ok) throw new Error(`${title}: HTTP ${res.status}`);
    writeFileSync(path, await res.text());
  }
  return readFileSync(path, 'utf8');
}

const clean = (s) =>
  s
    .replace(/\[\[[a-z-]{2,}:[^\]]*\]\]/g, '') // σύνδεσμοι προς άλλες γλώσσες
    .replace(/\[\[(?:Κατηγορία|Category):[^\]]*\]\]/g, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'{2,}/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/~/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Κεφάλαια → στίχοι. */
function parseBook(raw) {
  const chapters = new Map();
  for (const part of raw.split(/^===\s*Κεφάλαιον\s+/m).slice(1)) {
    const head = /^([^=\s]+)\s*===/.exec(part);
    if (!head) continue;
    const body = part.slice(head[0].length).split(/^==/m)[0];
    const verses = new Map();
    const re = /\{\{κ\|([^}]+)\}\}/g;
    let m;
    let last = null;
    let lastEnd = 0;
    while ((m = re.exec(body))) {
      if (last !== null) verses.set(last, clean(body.slice(lastEnd, m.index)));
      last = greekNum(m[1]);
      lastEnd = m.index + m[0].length;
    }
    if (last !== null) verses.set(last, clean(body.slice(lastEnd)));
    chapters.set(greekNum(head[1]), verses);
  }
  return chapters;
}

/**
 * Λέξεις γραμμένες με κεφαλαία στην αρχή κεφαλαίου («ΦΩΤΙΖΟΥ», «ΕΙΠΕ»): η τονισμένη μορφή της ίδιας λέξης
 * από το ίδιο βιβλίο (χωρίς μαντεψιές, αν δεν βρεθεί, μένει χωρίς τόνο).
 */
function decapitalize(text, bookText) {
  const forms = new Map();
  for (const w of toMonotonic(bookText).match(/[\p{L}]+/gu) ?? []) {
    if (w === w.toUpperCase()) continue;
    const k = fold(w).toLowerCase();
    const f = forms.get(k) ?? new Map();
    f.set(w.toLowerCase(), (f.get(w.toLowerCase()) ?? 0) + 1);
    forms.set(k, f);
  }
  return text.replace(/\p{Lu}{2,}/gu, (w) => {
    const f = forms.get(fold(w).toLowerCase());
    const best = f ? [...f.entries()].sort((a, b) => b[1] - a[1])[0][0] : w.toLowerCase();
    return best.replace(/ς(?=\p{L})/gu, 'σ');
  });
}

/**
 * Παραπομπή → τμήματα [κεφ, από, έως]. Μορφές: «Α΄, 1–13», «ΙΓ΄, 20–22 ΙΔ΄, 1–31», «Α΄ – Δ΄» (ολόκληρα κεφάλαια),
 * «Γ΄, 1–23 και Ύμνου Τριών Παίδων 1–33» (ο Ύμνος = Δαν. 3, 24–56 στην αρίθμηση των Ο΄).
 * (Η παραπομπή έρχεται χωρίς τόνους, η κεραία ως U+0384.)
 */
function parseRef(label) {
  const inner = /\(Κεφ\.?\s*([^)]*)\)/.exec(label)?.[1];
  if (!inner) return null;
  const out = [];
  const whole = /^([Α-Ωα-ωϛ]+)΄?\s*[–-]\s*([Α-Ωα-ωϛ]+)΄?$/.exec(inner.trim());
  if (whole) {
    for (let c = greekNum(whole[1]); c <= greekNum(whole[2]); c++) out.push([c, 1, Infinity]);
    return out;
  }
  const [main, hymn] = inner.split(/\s+και\s+Υμνου Τριων Παιδων\s+/);
  const re = /([Α-Ωα-ωϛ]{1,3})΄?,?\s*(\d+)\s*[–-]\s*(\d+)/g;
  let m;
  while ((m = re.exec(main))) out.push([greekNum(m[1]), Number(m[2]), Number(m[3])]);
  if (hymn) {
    const h = /(\d+)\s*[–-]\s*(\d+)/.exec(hymn);
    if (h && out.length) out.push([out[out.length - 1][0], 23 + Number(h[1]), 23 + Number(h[2])]);
  }
  return out.length && out.every(([c]) => Number.isFinite(c)) ? out : null;
}

function textOf(chapters, parts, bookText) {
  const vs = [];
  for (const [c, a, b] of parts) {
    const ch = chapters.get(c);
    if (!ch) return null;
    for (const [n, v] of ch) if (n >= a && n <= b) vs.push(v);
  }
  if (!vs.length) return null;
  const t = decapitalize(toMonotonic(vs.join(' ')), bookText).trim();
  // Το ανάγνωσμα αρχίζει με κεφαλαίο.
  return t.charAt(0).toUpperCase() + t.slice(1);
}

let filled = 0;
const missing = [];
for (const book of ['triodion', 'pentecostarion', 'menaion']) {
  const file = `src/data/imported/${book}.json`;
  const data = JSON.parse(readFileSync(file, 'utf8'));
  let changed = false;
  for (const [key, day] of Object.entries(data.days)) {
    for (const r of day?.vespers?.readings ?? []) {
      if (r.text) continue;
      const label = fold(r.label).replace(/[ʹʹ]/g, '΄');
      const b = BOOKS.find(([re]) => re.test(label));
      const parts = b && parseRef(label);
      const raw = parts ? await page(b[1], b[2]) : null;
      const text = raw && textOf(parseBook(raw), parts, raw);
      if (text) {
        r.text = text;
        r.source = SOURCE;
        filled++;
        changed = true;
      } else missing.push(`${book} ${key}: ${r.label}`);
    }
  }
  if (changed) writeFileSync(file, JSON.stringify(data));
}
console.log(`Αναγνώσματα από τους Ο΄: ${filled}`);
if (missing.length) console.log(`Χωρίς κείμενο (${missing.length}):\n  ${missing.join('\n  ')}`);
