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

  // Λατινικοί χαρακτήρες (και µ, U+00B5) που μοιάζουν με ελληνικούς, από το OCR των πηγών.
  ['menaion.json', 'lσραήλ', 'Ισραήλ', 8],
  ['menaion.json', 'Δέσποιvα', 'Δέσποινα', 4],
  ['menaion.json', 'Οσiου', 'Οσίου', 3],
  ['menaion.json', 'lερουργέ', 'ιερουργέ', 2],
  ['menaion.json', 'lερέως', 'ιερέως', 2],
  ['menaion.json', 'Tον', 'Τον', 1],
  ['menaion.json', 'Tην', 'Την', 1],
  ['menaion.json', 'Tύπον', 'Τύπον', 1],
  ['menaion.json', 'τελειoύται', 'τελειούται', 1],
  ['menaion.json', 'lωνάν', 'Ιωνάν', 1],
  ['menaion.json', 'βυθoυ', 'βυθού', 1],
  ['menaion.json', 'lουδαίας', 'Ιουδαίας', 1],
  ['menaion.json', 'lσίδωρον', 'Ισίδωρον', 1],
  ['menaion.json', 'lδιόμελα', 'Ιδιόμελα', 1],
  ['menaion.json', 'nεριποιείσθαι', 'περιποιείσθαι', 1],
  ['menaion.json', 'lωακείμ', 'Ιωακείμ', 1],
  ['menaion.json', 'lούδα', 'Ιούδα', 1],
  ['menaion.json', 'τoυ', 'του', 1],
  ['menaion.json', 'Ειρμόςv', 'Ειρμός', 1],
  ['menaion.json', 'καινoυ', 'καινού', 1],
  ['menaion.json', 'lακωβ', 'Ιακώβ', 1],
  ['menaion.json', 'Ανάµνησιν', 'Ανάμνησιν', 1],
  ['menaion.json', 'επιτελούµεν', 'επιτελούμεν', 1],
  ['menaion.json', 'ηµων', 'ημών', 1],
  ['menaion.json', 'προσόµοια', 'προσόμοια', 1],
  ['menaion.json', 'lερόθεε', 'Ιερόθεε', 1],
  // (Επιβεβαιωμένο: «Ου τάφος ο πρόξενος λήθης, επικαλύψαι ίσχυσέ σου… αρετάς».)
  ['menaion.json', 'εmκαλύψαι', 'επικαλύψαι', 1],
  ['lectionary.json', 'eίδομεν', 'είδομεν', 1],
  ['octoechos.json', 'αχώρnτος', 'αχώρητος', 1],
  ['octoechos.json', 'αλnθους', 'αληθούς', 1],
  // Μεγαλυνάριο (Λουκ. 1, 46–56) στην Παράκληση: και ένα διπλό «το».
  ['paraklesis.json', 'το το οvομα', 'το όνομα', 1],
  ['paraklesis.json', 'πvεύμα', 'πνεύμα', 1],
  ['paraklesis.json', 'τηv', 'την', 1],
  ['paraklesis.json', 'ταπείvωσιν', 'ταπείνωσιν', 1],
  ['paraklesis.json', 'νυv', 'νυν', 1],
  ['paraklesis.json', 'γεvεαί', 'γενεαί', 1],
  ['paraklesis.json', 'δυvατός', 'δυνατός', 1],
  ['paraklesis.json', 'άγιοv', 'άγιον', 1],
  ['paraklesis.json', 'συv', 'συν', 1],
  ['paraklesis.json', 'μηvας', 'μήνας', 1],
  ['paraklesis.json', 'οίκοv', 'οίκον', 1],
  ['triodion.json', 'hμων', 'ημών', 2],
  ['triodion.json', 'Μωσiως', 'Μωσέως', 1],
  ['triodion.json', 'εiσωκίσθημεν', 'εισωκίσθημεν', 1],
  ['triodion.json', 'hμας', 'ημάς', 1],
  ['triodion.json', 'Αiγύπτιον', 'Αιγύπτιον', 1],
];

const LETTER = 'Α-Ωα-ωΆ-ώϊϋΐΰA-Za-zµ';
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
// Διπλή τελεία μετά από γράμμα («αυτής..» → «αυτής.»), σε όλα τα αρχεία· όχι τα αποσιωπητικά («…» ή «...»).
let dots = 0;
for (const file of ['lectionary.json', 'menaion.json', 'pentecostarion.json', 'psalter.json', 'triodion.json', 'octoechos.json', 'paraklesis.json', 'theotokia.json']) {
  const path = `src/data/imported/${file}`;
  const s = readFileSync(path, 'utf8');
  const t = s.replace(new RegExp(`(?<=[${LETTER}])\\.\\.(?!\\.)`, 'g'), () => {
    dots++;
    return '.';
  });
  if (t !== s) writeFileSync(path, t);
}
// Αριθμοί στίχων κολλημένοι στο κείμενο («17και απέστειλε» → «17 και απέστειλε»): ένα κενό μετά τον αριθμό.
// Όχι τα τακτικά αριθμητικά των ημερομηνιών («13ης Νοεμβρίου»).
let verses = 0;
for (const file of ['lectionary.json', 'menaion.json', 'pentecostarion.json', 'psalter.json', 'triodion.json', 'octoechos.json', 'paraklesis.json', 'theotokia.json']) {
  const path = `src/data/imported/${file}`;
  const s = readFileSync(path, 'utf8');
  const t = s.replace(new RegExp(`(?<=[\\s"·.,;:!»)])(\\d{1,3})(?=[${LETTER}])(?!(?:ης|ος|η)\\s+[Α-ΩΆ-Ώ])`, 'g'), (n) => {
    verses++;
    return `${n} `;
  });
  if (t !== s) writeFileSync(path, t);
}
console.log(`typos: ${total} διορθώσεις, ${dots} διπλές τελείες, ${verses} αριθμοί στίχων`);
