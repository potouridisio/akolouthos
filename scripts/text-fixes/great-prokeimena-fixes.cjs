// Μεγάλα προκείμενα του Εσπερινού στο texts.json, όπου οι στίχοι διαφέρουν από το Μηναίο:
//  - 26/12 («Τίς Θεὸς μέγας»): το Μηναίο έχει δύο στίχους, χωρίς το «Ἐμνήσθην τῶν ἔργων Κυρίου» (έτσι και σε δύο
//    ενορίες, 25/12/2026 εσπέρας). Τη Δευτέρα του Αγίου Πνεύματος και τη Διακαινήσιμο μένουν και οι τρεις.
// Χρήση: node scripts/text-fixes/great-prokeimena-fixes.cjs [--write]
const fs = require('fs');
const path = require('path');

const WRITE = process.argv.includes('--write');
const TEXTS = path.join(__dirname, '../../.cache/texts.json');
const data = JSON.parse(fs.readFileSync(TEXTS, 'utf8'));

const items = data.days['2026-12-26'].vespers.full.find((p) => p.section === 'prokeimenon').items;
const at = items.findIndex((x) => x.kind === 'verse' && x.text.normalize('NFC').startsWith('Ἐμνήσθην τῶν ἔργων Κυρίου'));
if (at >= 0) {
  if (items[at + 1]?.kind !== 'refrain') throw new Error('2026-12-26: μετά τον στίχο δεν υπάρχει το προκείμενο');
  // Ο στίχος, και η επανάληψη του προκειμένου μετά από αυτόν.
  items.splice(at, 2);
}
console.log('26/12, στίχος που αφαιρέθηκε:', at >= 0 ? 'ναι' : '—');
if (WRITE) fs.writeFileSync(TEXTS, JSON.stringify(data));
