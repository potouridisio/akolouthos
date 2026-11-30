// Εισαγωγή του Τριωδίου (azbyka.ru, σύγχρονη ορθογραφία) → src/data/imported/triodion.json
// Διαβάζει μόνο τα αποθηκευμένα .cache/azbyka/tri-N.html. Κλειδί: απόσταση από το Πάσχα (λειτουργική ημέρα).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { parsePage } from './parse-azbyka.mjs';
import { parseDay, summary } from './day.mjs';
import { toMonotonic } from './monotonic.mjs';

const CACHE = '.cache/azbyka';
const OUT = 'src/data/imported/triodion.json';

/**
 * Σελίδα → λειτουργική ημέρα (απόσταση από το Πάσχα). Κάθε σελίδα αρχίζει με τον Εσπερινό
 * (ή τον Εσπερινό του Σαββάτου για τις Κυριακές), άρα ανήκει στην επόμενη ημέρα του τίτλου της.
 */
const OFFSETS = {
  1: -70, 2: -63, 3: -57, 4: -56,
  5: -55, 6: -54, 7: -53, 8: -52, 9: -51, 10: -50, 11: -49,
  12: -48, 13: -47, 14: -46, 15: -45, 16: -44, 17: -43, 18: -42,
  19: -41, 20: -40, 21: -39, 22: -38, 23: -37, 24: -36, 25: -35,
  26: -34, 27: -33, 28: -32, 29: -31, 30: -30, 31: -29, 32: -28,
  33: -27, 34: -26, 35: -25, 36: -24, 37: -23, 38: -22, 39: -21,
  40: -20, 41: -19, 42: -18, 43: -17, 44: -16, 45: -15,
  46: -13, 47: -12, 48: -11, 49: -10, 50: -9, 51: -8, 52: -7,
  53: -6, 54: -5, 55: -4, 56: -3, 57: -2, 58: -1,
};

function titleOf(file) {
  const html = readFileSync(file, 'utf8');
  const t = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '';
  return t.split(',')[0].replace(/&amp;#39;|&#39;/g, '΄').trim();
}

const days = {};
for (const [page, offset] of Object.entries(OFFSETS)) {
  const file = `${CACHE}/tri-${page}.html`;
  const title = titleOf(file);
  let items = parsePage(file);
  // Η σελίδα 45 περιέχει και την Ε΄ Κυριακή (Μαρίας Αιγυπτίας): τη χωρίζουμε.
  if (Number(page) === 45) {
    const split = items.findIndex((x) => x.kind === 'red' && /^ΚΥΡΙΑΚΗ Ε΄ ΤΩΝ ΝΗΣΤΕΙΩΝ/.test(x.text));
    if (split > 0) {
      const sunday = items.slice(split);
      days[-14] = { title: 'Κυριακή Ε΄ των Νηστειών', page: 45, ...parseDay(sunday, 'ΕΣΠΕΡΙΝΟΝ') };
      items = items.slice(0, split);
    }
    // Ο Όρθρος του Σαββάτου του Ακαθίστου αρχίζει με «ΤΩ ΣΑΒΒΑΤΩ ΤΗΣ Ε΄ ΕΒΔΟΜΑΔΟΣ…» χωρίς «ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ».
    const sat = items.findIndex((x) => x.kind === 'red' && /^ΤΩ ΣΑΒΒΑΤΩ ΤΗΣ Ε΄ ΕΒΔΟΜΑΔΟΣ/.test(x.text));
    if (sat > 0 && !items.slice(sat + 1, sat + 4).some((x) => x.kind === 'red' && /ΟΡΘΡΟΝ/.test(x.text))) {
      items = [...items.slice(0, sat + 1), { kind: 'red', text: 'ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ' }, ...items.slice(sat + 1)];
    }
    // Οι κεφαλαίες επικεφαλίδες του Ακαθίστου μέσα στον Όρθρο δεν είναι άλλη ακολουθία: σε πεζά.
    if (sat > 0) {
      items = items.map((x, i) => {
        if (i <= sat + 1 || x.kind !== 'red' || x.text !== x.text.toUpperCase() || /ΛΕΙΤΟΥΡΓ/.test(x.text)) return x;
        // («ΕΙΣ ΤΟΝ ΑΚΑΘΙΣΤΟΝ ΥΜΝΟΝ» θα διαβαζόταν ως αρχή ακολουθίας και με πεζά.)
        if (/ΑΚΑΘΙΣΤ/.test(x.text)) return { ...x, text: 'Ακάθιστος Ύμνος' };
        return { ...x, text: x.text.charAt(0) + x.text.slice(1).toLowerCase() };
      });
    }
  }
  // Η σελίδα 58 (Μ. Παρασκευή εσπέρας) περιέχει και τον Εσπερινό του Μ. Σαββάτου πρωί (με τη Λειτουργία
  // του Μ. Βασιλείου), που ανήκει στην Κυριακή του Πάσχα: τον χωρίζουμε ως ημέρα «0» (μόνο Εσπερινός).
  if (Number(page) === 58) {
    const split = items.findIndex((x) => x.kind === 'red' && /^ΤΩ ΑΓΙΩ ΚΑΙ ΜΕΓΑΛΩ ΣΑΒΒΑΤΩ ΕΣΠΕΡΑΣ/.test(x.text));
    if (split > 0) {
      const end = items.findIndex((x, i) => i > split && /^Και καθεξής η θεία Λειτουργία/.test(x.text));
      const sat = parseDay(items.slice(split + 1, end > 0 ? end : items.length), 'ΕΣΠΕΡΙΝΟΝ');
      // (Οι «Πράξεις» μετά τον Εσπερινό είναι η ανάγνωση του βιβλίου των Πράξεων τη νύχτα πριν από το Πάσχα, όχι ανάγνωσμα του Εσπερινού.)
      if (sat.vespers?.readings) sat.vespers.readings = sat.vespers.readings.filter((r) => !/^Πραξεων/.test(r.label.normalize('NFD').replace(/[̀-ͯ]/g, '')));
      days[0] = { title: 'Μέγα Σάββατο πρωί · Εσπερινός', page: 58, vespers: sat.vespers };
      items = items.slice(0, split);
    }
  }
  days[offset] = { title: toMonotonic(title), page: Number(page), ...parseDay(items, title) };
}

mkdirSync('src/data/imported', { recursive: true });
writeFileSync(
  OUT,
  JSON.stringify({
    source: {
      title: 'Τριώδιο (σύγχρονη ορθογραφία)',
      url: 'https://azbyka.ru/otechnik/greek/postnaja-i-tsvetnaja-triodi-na-grecheskom-jazyke-v-sovremennoj-orfografii/',
      retrieved: new Date().toISOString().slice(0, 10),
    },
    days,
  }),
);
for (const off of Object.keys(days).map(Number).sort((a, b) => a - b)) {
  console.log(String(off).padStart(4), summary(days[off]), '|', days[off].title.slice(0, 40));
}
