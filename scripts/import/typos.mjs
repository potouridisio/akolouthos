// Διορθώσεις τυπογραφικών λαθών (λάθη OCR) των πηγών στα εισαγμένα κείμενα.
// Κάθε διόρθωση έχει ελεγχθεί στο κείμενό της: ολόκληρη λέξη, μόνο στο αρχείο όπου βρέθηκε, και μόνο όσες φορές
// αναμένεται (αλλιώς σφάλμα, ώστε να μη «χαλάσει» κάτι άλλο). Οι σωστές αρχαΐζουσες μορφές δεν αγγίζονται.
// Τρέχει μετά από κάθε εισαγωγή: node scripts/import/typos.mjs
import { readFileSync, writeFileSync } from 'node:fs';

/** [αρχείο, λάθος, σωστό, πόσες φορές] */
export const TYPOS = [
  ['theotokia.json', 'Παρτένε', 'Παρθένε', 1],
  ['theotokia.json', 'Χριτού', 'Χριστού', 1],
  ['theotokia.json', 'Θεοκτόκε', 'Θεοτόκε', 1],
];

const LETTER = 'Α-Ωα-ωΆ-ώϊϋΐΰ';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const byFile = new Map();
for (const t of TYPOS) byFile.set(t[0], [...(byFile.get(t[0]) ?? []), t]);
let total = 0;
for (const [file, list] of byFile) {
  const path = `src/data/imported/${file}`;
  let s = readFileSync(path, 'utf8');
  for (const [, wrong, right, n] of list) {
    const re = new RegExp(`(?<![${LETTER}])${esc(wrong)}(?![${LETTER}])`, 'g');
    const found = s.match(re)?.length ?? 0;
    if (found === 0) continue; // ήδη διορθωμένο
    if (found !== n) throw new Error(`${file}: «${wrong}» ${found} φορές (αναμένονταν ${n})`);
    s = s.replace(re, right);
    total += found;
  }
  writeFileSync(path, s);
}
console.log(`typos: ${total} διορθώσεις`);
