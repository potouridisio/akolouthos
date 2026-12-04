// Εισαγωγή των Μηναίων (azbyka.ru) → src/data/imported/menaion.json
// Διαβάζει μόνο τα αποθηκευμένα .cache/azbyka/men-*.html. Κλειδί: «MM-DD» από τον τίτλο κάθε σελίδας.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { parsePage } from './parse-azbyka.mjs';
import { parseDay, summary } from './day.mjs';
import { toMonotonic } from './monotonic.mjs';
import { apolytikiaOf } from './menaion-apolytikia.mjs';

const CACHE = '.cache/azbyka';
const OUT = 'src/data/imported/menaion.json';
const RU_MONTHS = {
  января: 1, февраля: 2, марта: 3, апреля: 4, мая: 5, июня: 6,
  июля: 7, августа: 8, сентября: 9, октября: 10, ноября: 11, декабря: 12,
};

const HEADING = /^(Απολυτ[ιί]κ[ιί]ο[νv]|Ωδή (?:στ|[αβγδεςζηθ])΄|Ήχος |Δόξα|Και ν[υύ]ν|Ή? ?Σταυροθεοτοκίον|Θεοτοκίον|Κοντάκιον|Ο Οίκος|Κάθισμα|Εξαποστειλάριον|Ο Ειρμός|Εις τους Αίνους|Απόστιχα|ΕΙΣ ΤΟΝ|ΕΝ ΤΩ)/;

/**
 * Μερικές σελίδες έχουν τις επικεφαλίδες ως απλό κείμενο: τις κάνουμε κόκκινες.
 * Μετά από επικεφαλίδα, μια σύντομη γραμμή χωρίς τελική στίξη είναι το προσόμοιο (π.χ. «Ο υψωθείς εν τω Σταυρώ»).
 */
function promoteHeadings(items) {
  return items.map((x, i) => {
    if (x.kind !== 'text' || x.red) return x;
    const t = x.text.trim();
    if (t.length < 80 && HEADING.test(t)) return { kind: 'red', text: t };
    // Προσόμοιο: μία σύντομη γραμμή αμέσως μετά από επικεφαλίδα ήχου, πριν από μακρύ ύμνο.
    const prev = items[i - 1];
    const next = items[i + 1];
    const afterTone = prev && /^Ήχος /.test(prev.kind === 'text' ? prev.text.trim() : prev.text);
    const beforeHymn = next && next.kind === 'text' && next.text.length > 60;
    if (afterTone && beforeHymn && t.length < 40 && !/[.,·;!»]$/.test(t)) return { kind: 'red', text: t };
    return x;
  });
}

function monoItems(items) {
  return promoteHeadings(items.map((x) => ({ ...x, text: toMonotonic(x.text), ...(x.red ? { red: toMonotonic(x.red) } : {}) })));
}

/** «Τη α΄ του μηνός… (1 сентября)» → «09-01» και ο ελληνικός τίτλος. */
function keyOf(file) {
  const html = readFileSync(file, 'utf8');
  const title = (/<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '').replace(/&amp;#39;|&#39;/g, '΄');
  const m = /\((\d{1,2}) ([а-я]+)\)/.exec(title);
  if (!m || !RU_MONTHS[m[2]]) return null;
  const key = `${String(RU_MONTHS[m[2]]).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return { key, title: toMonotonic(title.split('(')[0].replace(/,.*$/, '').trim()) };
}

/**
 * Η μνήμη της ημέρας (π.χ. «Μνήμη του Αγίου Αποστόλου Ακύλα»): από την περιγραφή της σελίδας,
 * μετά την ημερομηνία («Τη ΙΔ΄ του αυτού μηνός…») και πριν από την ακολουθία («ΕΝ ΤΩ ΕΣΠΕΡΙΝΩ»).
 */
function memoryOf(file, items) {
  const html = readFileSync(file, 'utf8');
  const raw = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '';
  const desc = raw.replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"');
  const head = desc.replace(/^Τ[Ηῌ]\s+[^.]*?ΜΗΝΟΣ\s+\S+?\.\s*/, '');
  const END = /\s(?:ΕΝ Τ|ΕΙΣ ΤΟΝ|Εἰς τ[όὸ],|Τ[ΗΩῌῼ] ΚΥΡΙΑΚ)/;
  let text = head;
  let cut = text.search(END);
  // Κομμένη περιγραφή («…»): συνεχίζουμε από το ίδιο σημείο μέσα στο κείμενο της σελίδας.
  if (cut < 0 && head.endsWith('…')) {
    const plain = html
      .replace(/<[^>]+>/g, ' ')
      .replace(/&#0?39;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ');
    const at = plain.indexOf(head.slice(0, 40));
    if (at >= 0) {
      text = plain.slice(at, at + 600);
      cut = text.search(END);
    }
  }
  if (cut <= 0) return firstLines(items);
  const body = text.slice(0, cut).trim();
  // Η πηγή έχει σε λίγα σημεία λατινικό «i» αντί για «ι».
  const memory = toMonotonic(body).replace(/Οσiου/g, 'Οσίου').replace(/i/g, 'ι').replace(/[.·,]\s*$/, '').trim();
  return memory && memory.length < 300 && !/ΜΗΝΟΣ/.test(memory) ? { memory } : firstLines(items);
}

/** Εφεδρεία: οι πρώτες γραμμές κειμένου πριν από την πρώτη κόκκινη. */
function firstLines(items) {
  const head = [];
  for (const x of items) {
    if (x.kind !== 'text' || x.red) break;
    head.push(x.text.trim());
  }
  const memory = head.join(' ').replace(/\s+/g, ' ').replace(/[.·,]\s*$/, '').trim();
  return memory && memory.length < 300 ? { memory } : {};
}

const days = {};
const files = readdirSync(CACHE).filter((f) => /^men-.*\.html$/.test(f));
for (const f of files) {
  const k = keyOf(`${CACHE}/${f}`);
  if (!k) {
    console.warn(`χωρίς ημερομηνία: ${f}`);
    continue;
  }
  const items = monoItems(parsePage(`${CACHE}/${f}`));
  const day = { title: k.title, ...memoryOf(`${CACHE}/${f}`, items), ...parseDay(items, 'ΕΣΠΕΡΙΝΩ', { preferFirst: true }) };
  // Όλα τα απολυτίκια (π.χ. της Αγίας ΚΑΙ του Οσίου), με τον ήχο τους: για τη σειρά και το ομόηχο θεοτοκίο.
  const apolytikia = apolytikiaOf(parsePage(`${CACHE}/${f}`));
  if (apolytikia.length && day.vespers) day.vespers.apolytikia = apolytikia;
  days[k.key] = day;
}

mkdirSync('src/data/imported', { recursive: true });
writeFileSync(
  OUT,
  JSON.stringify({
    source: {
      title: 'Μηναία (σε μονοτονικό)',
      url: 'https://azbyka.ru/otechnik/greek/mineja-sentjabr-na-grecheskom-jazyke/',
      retrieved: new Date().toISOString().slice(0, 10),
    },
    days,
  }),
);
const keys = Object.keys(days).sort();
const byMonth = {};
for (const k of keys) byMonth[k.slice(0, 2)] = (byMonth[k.slice(0, 2)] ?? 0) + 1;
console.log('ημέρες ανά μήνα:', JSON.stringify(byMonth));
let full = 0;
for (const k of keys) {
  const d = days[k];
  if (d.vespers?.stichera?.length && d.vespers?.apolytikion && d.orthros?.canon?.length) full++;
}
console.log(`πλήρεις (στιχηρά + απολυτίκιο + κανών): ${full}/${keys.length}`);
for (const k of ['09-01', '09-08', '10-26', '11-30', '12-06', '12-25', '01-06']) if (days[k]) console.log(k, summary(days[k]));
