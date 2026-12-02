// Εισαγωγή του Λειτουργικού Ψαλτηρίου (azbyka.ru) → src/data/imported/psalter.json
// Δομή: kathismata[1…20] = [στάση α΄, β΄, γ΄], κάθε στάση = [{ psalm, verses[] }].
import { readFileSync, writeFileSync } from 'node:fs';

/** Κεφαλαίο στην αρχή του στίχου (μετά από τυχόν «, ( κ.λπ.) και μετά από τελεία (όχι μετά από «;», όπως στα βιβλία). */
export const capitalizeVerse = (v) =>
  v
    .replace(/^([^\p{L}]*)(\p{L})/u, (_, pre, ch) => pre + ch.toUpperCase())
    .replace(/(\.\s+)(\p{L})/gu, (_, pre, ch) => pre + ch.toUpperCase());
import { toMonotonic } from './monotonic.mjs';

const FILE = '.cache/azbyka/bogosluzhebnaja-psaltir-i-biblejskie-pesni-na-grecheskom-jazyke.html';
const OUT = 'src/data/imported/psalter.json';

const ORDINALS = ['ΠΡΩΤΟΝ', 'ΔΕΥΤΕΡΟΝ', 'ΤΡΙΤΟΝ', 'ΤΕΤΑΡΤΟΝ', 'ΠΕΜΠΤΟΝ', 'ΕΚΤΟΝ', 'ΕΒΔΟΜΟΝ', 'ΟΓΔΟΟΝ', 'ΕΝΑΤΟΝ', 'ΔΕΚΑΤΟΝ',
  'ΕΝΔΕΚΑΤΟΝ', 'ΔΩΔΕΚΑΤΟΝ', 'ΔΕΚΑΤΟΝ ΤΡΙΤΟΝ', 'ΔΕΚΑΤΟΝ ΤΕΤΑΡΤΟΝ', 'ΔΕΚΑΤΟΝ ΠΕΜΠΤΟΝ', 'ΔΕΚΑΤΟΝ ΕΚΤΟΝ', 'ΔΕΚΑΤΟΝ ΕΒΔΟΜΟΝ',
  'ΔΕΚΑΤΟΝ ΟΓΔΟΟΝ', 'ΔΕΚΑΤΟΝ ΕΝΑΤΟΝ', 'ΕΙΚΟΣΤΟΝ'];
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯͅ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();

const html = readFileSync(FILE, 'utf8');
const body = html.slice(html.indexOf('<p class="txt"'), html.indexOf('related-header'));
const decode = (s) => s.replace(/&#0?39;/g, '΄').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const paras = [...body.matchAll(/<(p|h\d)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map((m) => {
  const inner = m[3];
  const red = decode([...inner.matchAll(/<span class="color-red">([\s\S]*?)<\/span>/g)].map((r) => r[1].replace(/<[^>]+>/g, '')).join(' ')).replace(/\s+/g, ' ').trim();
  // Στίχος χωρίς τα κόκκινα (π.χ. «(διάψαλμα)», αριθμοί).
  const text = decode(inner.replace(/<span class="color-red">[\s\S]*?<\/span>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  return { red, text };
});

const kathismata = {};
let k = 0;
let stasis = null;
let psalm = null;
for (const p of paras) {
  const r = fold(p.red);
  const km = /^ΚΑΘΙΣΜΑ (.+)$/.exec(r);
  if (km && !p.text) {
    const n = ORDINALS.indexOf(km[1]) + 1;
    if (n > 0) {
      k = n;
      kathismata[k] = [];
      stasis = [];
      kathismata[k].push(stasis);
      psalm = null;
    }
    continue;
  }
  if (!k) continue;
  // Τέλος του Ψαλτηρίου (Ωδές κ.λπ.)
  if (/^ΩΔ(Η|ΑΙ)/.test(r) && !p.text) break;
  const pm = /^ΨΑΛΜΟΣ (\d+)/.exec(r);
  if (pm && !p.text) {
    psalm = { psalm: Number(pm[1]), verses: [] };
    stasis.push(psalm);
    continue;
  }
  if (/^ΔΟΞΑ/.test(fold(p.text))) {
    // Τέλος στάσης: η επόμενη ξεκινά, εκτός αν ακολουθεί νέο κάθισμα.
    stasis = [];
    kathismata[k].push(stasis);
    psalm = null;
    continue;
  }
  // Κάθε στίχος με κεφαλαίο, όπως στα λειτουργικά βιβλία (η έκδοση των Ο΄ γράφει πεζό μετά την τελεία).
  if (psalm && p.text) psalm.verses.push(capitalizeVerse(toMonotonic(p.text)));
}
// Κενές τελικές στάσεις (μετά το τελευταίο «Δόξα»).
for (const n of Object.keys(kathismata)) kathismata[n] = kathismata[n].filter((s) => s.length);

writeFileSync(
  OUT,
  JSON.stringify({
    source: { title: 'Ψαλτήριο (λειτουργικό), σε μονοτονικό', url: 'https://azbyka.ru/otechnik/greek/bogosluzhebnaja-psaltir-i-biblejskie-pesni-na-grecheskom-jazyke/' },
    kathismata,
  }),
);
const psalms = Object.values(kathismata).flat(2).map((p) => p.psalm);
console.log(`καθίσματα: ${Object.keys(kathismata).length}, ψαλμοί: ${psalms.length} (${Math.min(...psalms)}–${Math.max(...psalms)})`);
console.log('στάσεις ανά κάθισμα:', Object.entries(kathismata).map(([n, s]) => `${n}:${s.length}`).join(' '));
const missing = [];
for (let i = 1; i <= 150; i++) if (!psalms.includes(i)) missing.push(i);
console.log('λείπουν ψαλμοί:', missing.join(' ') || '—');
