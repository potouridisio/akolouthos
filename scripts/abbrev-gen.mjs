// Παράγει το src/lib/abbrev.ts: σταθερές λειτουργικές φράσεις που τα κείμενα γράφουν συντομευμένες («Δόξα…»),
// με το πλήρες κείμενο όπως υπάρχει ήδη μέσα στην εφαρμογή (όχι από μνήμης).
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const files = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const q = join(d, f);
    if (statSync(q).isDirectory()) walk(q);
    else if (/\.(ts|json)$/.test(f)) files.push(q);
  }
};
walk('src/typikon');
walk('src/data');
const all = files.map((f) => readFileSync(f, 'utf8')).join('\n');

const find = (re) => {
  const m = all.match(re);
  if (!m) throw new Error(`δεν βρέθηκε: ${re}`);
  return m[0];
};

const ENTRIES = [
  // [συντομογραφία (όπως στα κείμενα, χωρίς «…»), πλήρες κείμενο]
  ['Δόξα', find(/Δόξα Πατρί και Υιώ και Αγίω Πνεύματι\./)],
  ['Και νυν', find(/Και νυν και αεί και εις τους αιώνας των αιώνων\. Αμήν\./)],
  ['Χριστός ανέστη', find(/Χριστός ανέστη εκ νεκρών, θανάτω θάνατον πατήσας, και τοις εν τοις μνήμασι ζωήν χαρισάμενος\./)],
  ['Ταις της Θεοτόκου', find(/Ταις της Θεοτόκου πρεσβείαις, Ελεήμον, εξάλειψον τα πλήθη των εμών εγκλημάτων\./)],
  ['Ταις πρεσβείαις της Θεοτόκου', find(/Ταις πρεσβείαις της Θεοτόκου, Σώτερ, σώσον ημάς\./)],
  ['Την τιμιωτέραν', find(/Την τιμιωτέραν των Χερουβείμ, και ενδοξοτέραν ασυγκρίτως των Σεραφείμ, την αδιαφθόρως Θεόν Λόγον τεκούσαν, την όντως Θεοτόκον, σε μεγαλύνομεν\./)],
  ['Αινούμεν, ευλογούμεν, και προσκυνούμεν', find(/Αινούμεν, ευλογούμεν και προσκυνούμεν τον Κύριον\./)],
  ['Αινούμεν, ευλογούμεν και προσκυνούμεν', find(/Αινούμεν, ευλογούμεν και προσκυνούμεν τον Κύριον\./)],
  ['Ότι σου εστίν η βασιλεία', find(/Ότι σου εστίν η βασιλεία και η δύναμις και η δόξα, του Πατρός και του Υιού και του Αγίου Πνεύματος, νυν και αεί και εις τους αιώνας των αιώνων\./)],
  ['Ελέησόν με ο Θεός', find(/Ελέησόν με, ο Θεός, κατά το μέγα έλεός σου, και κατά το πλήθος των οικτιρμών σου εξάλειψον το ανόμημά μου\./)],
  ['Ελέησόν με, ο Θεός', find(/Ελέησόν με, ο Θεός, κατά το μέγα έλεός σου, και κατά το πλήθος των οικτιρμών σου εξάλειψον το ανόμημά μου\./)],
];

const out = `// Παράγεται από το scripts/abbrev-gen.mjs: μην το αλλάζετε με το χέρι.
// Σταθερές λειτουργικές φράσεις που τα κείμενα γράφουν συντομευμένες («Δόξα…»), με το πλήρες κείμενό τους
// όπως υπάρχει ήδη στα βιβλία της εφαρμογής. Μόνο σταθερές φράσεις: όχι όσες έχουν μεταβλητή κατάληξη.
export const ABBREVIATIONS: ReadonlyArray<readonly [short: string, full: string]> = ${JSON.stringify(ENTRIES, null, 2)};

/** Οι συντομογραφίες (με «…» ή «...») μέσα σε ένα κείμενο, με θέση και πλήρες κείμενο. */
export function findAbbreviations(text: string): { start: number; end: number; full: string }[] {
  const out: { start: number; end: number; full: string }[] = [];
  // Η μεγαλύτερη πρώτα (π.χ. «Ταις πρεσβείαις της Θεοτόκου» πριν από «Ταις της Θεοτόκου»).
  const keys = [...ABBREVIATIONS].sort((a, b) => b[0].length - a[0].length);
  for (const [short, full] of keys) {
    const re = new RegExp(\`(^|[^\\\\p{L}])(\${short.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&')}[,.]?\\\\s?(?:…|\\\\.\\\\.\\\\.))\`, 'gu');
    for (const m of text.matchAll(re)) {
      const start = (m.index ?? 0) + (m[1] ?? '').length;
      const end = start + (m[2] ?? '').length;
      if (!out.some((o) => start < o.end && end > o.start)) out.push({ start, end, full });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}
`;
writeFileSync('src/lib/abbrev.ts', out);
console.log(ENTRIES.length, 'φράσεις');
