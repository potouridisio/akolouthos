// Διορθώσεις της Θείας Λειτουργίας στο texts.json, όπου το αρχικό κείμενο διαφέρει από ό,τι ψάλλεται στην Ελλάδα
// (φυλλάδες users.uoa.gr/~nektar/fyllades/mousika/2026/, κατά τον Απόστολο της Εκκλησίας της Ελλάδος):
//  - το προκείμενο του Αποστόλου: 16/11 (Απ. Ματθαίος), 5/12 (Όσ. Σάββας), 12/12 (Άγ. Σπυρίδων),
//    Μεσοπεντηκοστή, Απόδοση της Πεντηκοστής.
// Χρήση: node scripts/text-fixes/liturgy-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));

const APOSTLES = ['Προκείμενον. Ήχος πλ. δ΄. Ψαλμός 18', 'Εις πάσαν την γην εξήλθεν ο φθόγγος αυτών και εις τα πέρατα της οικουμένης τα ρήματα αυτών.', 'Οι ουρανοί διηγούνται δόξαν Θεού, ποίησιν δε χειρών αυτού αναγγέλλει το στερέωμα.'];
const VENERABLE = ['Προκείμενον. Ήχος βαρύς. Ψαλμός 115', 'Τίμιος εναντίον Κυρίου ο θάνατος του οσίου αυτού.', 'Τι ανταποδώσωμεν τω Κυρίω περί πάντων, ων ανταπέδωκεν ημίν;'];
const MIDPENTECOST = ['Προκείμενον. Ήχος γ΄. Ψαλμός 146', 'Μέγας ο Κύριος ημών, και μεγάλη η ισχύς αυτού, και της συνέσεως αυτού ουκ έστιν αριθμός.', 'Αινείτε τον Κύριον, ότι αγαθόν ψαλμός· τω Θεώ ημών ηδυνθείη αίνεσις.'];

/** Ημέρα → προκείμενο (επικεφαλίδα, προκείμενο, στίχος). */
const PROKEIMENA = {
  '2026-11-16': APOSTLES,
  '2026-12-05': VENERABLE,
  '2026-12-12': VENERABLE,
  '2027-05-26': MIDPENTECOST,
  '2027-06-26': APOSTLES, // της Πεντηκοστής
};

const done = [];
for (const [date, [heading, refrain, verse]] of Object.entries(PROKEIMENA)) {
  const rd = data.days[date]?.liturgy?.readings;
  if (!rd) throw new Error(`${date}: δεν υπάρχουν αναγνώσματα`);
  const h = rd.findIndex((x) => x.kind === 'heading' && /^Προκείμενον/.test(x.text));
  if (h < 0 || rd[h + 1]?.kind !== 'refrain' || rd[h + 2]?.kind !== 'verse') throw new Error(`${date}: δεν βρέθηκε το προκείμενο`);
  if (rd[h + 1].text === refrain) continue;
  rd[h].text = heading;
  rd[h + 1].text = refrain;
  rd[h + 2].text = verse;
  done.push(date);
}
console.log('Προκείμενα:', done.join(', ') || '—');
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
