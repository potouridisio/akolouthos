// Συμπλήρωμα Μηναίου για Αγίους του ελληνικού εορτολογίου που λείπουν (ή είναι ελλιπείς) στο Μηναίο της
// πηγής μας: Όρθρος από τα PDF κειμένου του melodos.com (βλ. melodos-fetch.mjs) → greek-menaion.json.
// Εξάγει: προκείμενο, ιδιόμελο μετά τον Ν΄, κοντάκιο, Αίνους (4 στιχηρά, δοξαστικό, θεοτοκίο).
// Χρήση: node scripts/import/melodos-fetch.mjs && node scripts/import/melodos.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { MELODOS } from './melodos-fetch.mjs';
import { toMonotonic } from './monotonic.mjs';

const OUT = 'src/data/imported/greek-menaion.json';
const BASE_PAGE = 'https://melodos.com/bibliothiki/wp-content/uploads/';

/** Γραμμές χωρίς τις κεφαλίδες/αριθμούς σελίδας. */
function linesOf(file) {
  return readFileSync(file, 'utf8')
    .normalize('NFC')
    .replace(/\f/g, '\n')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^\d+$/.test(l) && !(/ΟΡΘΡΟΣ/.test(l) && l === l.toUpperCase()));
}

/** Ενώνει γραμμές (με επανένωση των συλλαβισμών «θά-\nνατος») σε μονοτονικό κείμενο. */
function join(lines) {
  let s = '';
  for (const l of lines) {
    if (s.endsWith('-')) s = s.slice(0, -1) + l;
    else s += (s ? ' ' : '') + l;
  }
  return toMonotonic(s.replace(/\s+/g, ' ').trim());
}

const TONE = /Ἦχος\s*((?:πλ\.\s*)?[ΑΒΓΔαβγδ]|βαρύς)/i;
function toneOf(line) {
  const m = TONE.exec(line);
  if (!m) return undefined;
  return toMonotonic(`${m[1].toLowerCase().replace(/\s+/g, ' ')}΄`).replace(/΄΄$/, '΄');
}

const find = (L, re, from = 0) => L.findIndex((l, i) => i >= from && re.test(l));

/** Επικεφαλίδα («Δόξα…», «Ἰδιόμελον. Ἦχος…») και ίσως μια γραμμή ήχου μετά: { tone, start }. */
function header(L, i) {
  let tone = toneOf(L[i]);
  let start = i + 1;
  if (!tone && /^Ἦχος/.test(L[start] ?? '')) tone = toneOf(L[start++]);
  return { tone, start };
}

function prokeimenon(L) {
  const i = find(L, /^Προκείμενον/);
  const end = find(L, /^(Ἡ Τάξις|Εὐαγγέλιον)/, i);
  if (i < 0 || end < 0) return undefined;
  const { tone, start } = header(L, i);
  const body = L.slice(start, end);
  const st = body.findIndex((l) => /^Στίχ/.test(l));
  if (st < 1) return undefined;
  const text = join(body.slice(0, st)).replace(/\s*\(δ[ιί]ς\)\s*$/, '');
  // Ο στίχος ως την επανάληψη του προκειμένου.
  const head = body.slice(0, st)[0];
  let ve = body.findIndex((l, k) => k > st && l === head);
  if (ve < 0) ve = body.length;
  const verse = join(body.slice(st, ve)).replace(/^Στ[ιί]χ\.?\s*/, '');
  return { tone: tone ? `Ήχος ${tone}` : '', text, verses: [verse] };
}

function idiomelon(L) {
  const i = find(L, /^Ἰδιόμελον/);
  if (i < 0) return undefined;
  const end = find(L, /^Σῶσον ὁ Θεὸς/, i);
  const { tone, start } = header(L, i);
  return { text: join(L.slice(start, end)), ...(tone ? { tone } : {}) };
}

function kontakion(L) {
  // Το τελευταίο κοντάκιο πριν από τους Αίνους (όχι άλλου Αγίου της ημέρας ή της Λειτουργίας).
  const ai = find(L, /^ΑΙΝΟΙ/);
  const i = L.findLastIndex((l, k) => (ai < 0 || k < ai) && /^Κοντάκιον/.test(l));
  const end = find(L, /^Ὁ Οἶκος/, i);
  if (i < 0 || end < 0) return undefined;
  let { tone, start } = header(L, i);
  // Προσόμοιο στην ίδια γραμμή με τον ήχο («Ἦχος δ´. Ἐπεφάνης σήμερον.») ή συλλαβισμένο στην επόμενη.
  const hl = TONE.test(L[i]) ? i : start - 1;
  let melody = L[hl].replace(/^.*?Ἦχος\s*(?:πλ\.\s*)?(?:[ΑΒΓΔαβγδ]|βαρύς)\S*\s*/i, '');
  if (melody.endsWith('-')) melody = join([melody, L[start++]]);
  else melody = melody ? toMonotonic(melody) : '';
  return { text: join(L.slice(start, end)), ...(tone ? { tone } : {}), ...(melody ? { label: melody.replace(/\.$/, '') } : {}) };
}

const VERSE_END = /^(.*?(?:μεγαλωσύνης αυτού|κιθάρα|οργάνω|αινεσάτω τον Κύριον|αλαλαγμού)\.)\s*(?=\S)(.*)$/;

function ainoi(L) {
  const a = find(L, /^ΑΙΝΟΙ/);
  if (a < 0) return undefined;
  const dox = find(L, /^Δόξα/, a);
  const kai = find(L, /^Καὶ νῦν/, dox);
  const end = find(L, /^(Δοξολογία Μεγάλη|Η ΜΕΓΑΛΗ ΔΟΞΟΛΟΓΙΑ|\* \* \*)/, kai);
  if (dox < 0 || kai < 0 || end < 0) return undefined;
  const stix = L.map((l, i) => (i > a && i < dox && /^Στίχ/.test(l) ? i : -1)).filter((i) => i >= 0);
  if (stix.length !== 4) throw new Error(`Αίνοι: ${stix.length} στίχοι`);
  // Ήχος και προσόμοιο: η τελευταία γραμμή «Ἦχος» πριν από τον πρώτο στίχο, και ό,τι ακολουθεί.
  let h = stix[0] - 1;
  while (h > a && !TONE.test(L[h])) h--;
  const tone = toneOf(L[h]);
  const melody = join([L[h].replace(/^.*?Ἦχος\s*(?:πλ\.\s*)?(?:[ΑΒΓΔαβγδ]|βαρύς)\S*\s*/i, ''), ...L.slice(h + 1, stix[0])]).replace(/\.$/, '');
  const label = ['Στιχηρά προσόμοια', ...(tone ? [`Ήχος ${tone}`] : []), ...(melody ? [melody] : [])].join(' · ');
  const stichera = stix.map((s, k) => {
    const chunk = join(L.slice(s, stix[k + 1] ?? dox)).replace(/^Στ[ιί]χ\.?\s*(?:[α-δ]΄\.?\s*)?/, '');
    const m = VERSE_END.exec(chunk);
    if (!m) throw new Error(`Αίνοι: δεν χωρίζει ο στίχος ${k + 1}`);
    // («…αλαλαγμού. Πάσα πνοή αινεσάτω τον Κύριον.»: ανήκει στον στίχο.)
    const tail = /^(Πάσα πνοή αινεσάτω τον Κύριον\.)\s*/.exec(m[2]);
    if (tail) [m[1], m[2]] = [`${m[1]} ${tail[1]}`, m[2].slice(tail[0].length)];
    return { text: m[2], verse: m[1], ...(k === 0 ? { label } : {}), ...(tone ? { tone } : {}) };
  });
  const d = header(L, dox);
  const t = header(L, kai);
  return {
    ainoi: stichera,
    ainoiDoxastikon: { text: join(L.slice(d.start, kai)), ...(d.tone ? { tone: d.tone } : {}) },
    ainoiTheotokion: { text: join(L.slice(t.start, end)), label: 'Θεοτοκίον', ...(t.tone ? { tone: t.tone } : {}) },
  };
}

const days = {};
for (const m of MELODOS) {
  const file = `.cache/melodos/${m.file}.raw.txt`;
  if (!existsSync(file)) {
    console.log(`${m.key}: λείπει το ${file} (τρέξτε το melodos-fetch.mjs)`);
    continue;
  }
  const L = linesOf(file);
  const orthros = Object.fromEntries(
    Object.entries({ prokeimenon: prokeimenon(L), idiomelon50: idiomelon(L), kontakion: kontakion(L), ...ainoi(L) }).filter(([, v]) => v),
  );
  days[m.key] = { orthros, source: BASE_PAGE + encodeURI(m.path) };
  console.log(m.key, Object.keys(orthros).join(', '));
}

writeFileSync(
  OUT,
  JSON.stringify(
    {
      source: { title: 'Ακολουθίες Όρθρου (κείμενα, melodos.com)', url: 'https://melodos.com/bibliothiki/', retrieved: new Date().toISOString().slice(0, 10) },
      days,
    },
    null,
    1,
  ),
);
