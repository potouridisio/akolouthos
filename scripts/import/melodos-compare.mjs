// Σύγκριση του δικού μας Εσπερινού με του melodos.com (ενορίες), ανά ημέρα και ενότητα: ποια τροπάρια λείπουν ή
// περισσεύουν, κατά τις πρώτες λέξεις, χωρίς τόνους. Χρειάζεται:
//   node scripts/import/melodos-days.mjs esperinos_aplos …   (κείμενα του melodos)
//   npx vitest run src/compare-melodos.tmp.test.ts            (.cache/melodos/ours-vespers.json)
// Χρήση: node scripts/import/melodos-compare.mjs [> report.txt]
import { existsSync, readFileSync } from 'node:fs';

const plain = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/[^\p{L}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
/** Οι πρώτες 4 λέξεις, χωρίς τόνους και σημεία: αρκούν για να ταυτιστεί ένα τροπάριο. */
const head = (s) => plain(s).split(' ').slice(0, 4).join(' ');

/** Τα τροπάρια μιας περιοχής του κειμένου του melodos: οι μακριές γραμμές, χωρίς στίχους και διατάξεις. */
function hymnsIn(lines) {
  return lines.filter(
    (l) =>
      l.length > 60 &&
      !/^Στίχος|^Στίχ\.|^Ὅταν|^Ἱερεύς|^Διάκονος|ψάλλουμε|^Εἰς τὸν Στίχον/.test(l) &&
      !/^(Δόξα|Καὶ νῦν|Ἀμήν)/.test(l),
  );
}

function melodosSections(text) {
  const L = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const at = (re, from = 0) => L.findIndex((l, i) => i >= from && re.test(l));
  const kek = at(/Ψαλμὸς ρμ[’΄']/);
  const kekEnd = at(/Ὅταν δὲ ψάλλωσι τὸ Καὶ νῦν|Φῶς ἱλαρὸν/, kek + 1);
  const apo = at(/ψάλλουμε τα Ἀπόστιχα|Ἀπόστιχα/, kekEnd + 1);
  const apoEnd = at(/Νῦν ἀπολύεις/, apo + 1);
  const amen = at(/^Ἀ ?μήν\.?$/, at(/Ὅτι σοῦ ἐστὶν ἡ βασιλεία/, apoEnd + 1));
  const apolEnd = at(/^Σοφία\.?$/, amen + 1);
  // (Στο «Κύριε εκέκραξα»: μόνο μετά τους στίχους των ψαλμών 140, 141, 129, 116, δηλαδή από τον πρώτο «Στίχος».)
  const firstStich = at(/^Στίχος/, kek + 1);
  return {
    kekragarion: kek >= 0 && kekEnd > kek ? hymnsIn(L.slice(firstStich, kekEnd)) : null,
    aposticha: apo >= 0 && apoEnd > apo ? hymnsIn(L.slice(apo, apoEnd)) : null,
    apolytikia: amen >= 0 && apolEnd > amen ? hymnsIn(L.slice(amen + 1, apolEnd)) : null,
  };
}

const ours = JSON.parse(readFileSync('.cache/melodos/ours-vespers.json', 'utf8'));
const stats = {};
let days = 0;
for (const [iso, mine] of Object.entries(ours)) {
  const file = `.cache/melodos/days/esperinos_aplos-${iso}.txt`;
  if (!existsSync(file)) continue;
  days++;
  const theirs = melodosSections(readFileSync(file, 'utf8'));
  const lines = [];
  for (const sec of ['kekragarion', 'aposticha', 'apolytikia']) {
    if (!theirs[sec]) {
      lines.push(`  ${sec}: (δεν βρέθηκε στο melodos)`);
      continue;
    }
    const oursList = (mine[sec] ?? []).map((x) => ({ label: x.slice(0, x.indexOf(': ')), head: head(x.slice(x.indexOf(': ') + 2)) }));
    const theirsList = theirs[sec].map((l) => ({ head: head(l), text: l }));
    const oursHeads = new Set(oursList.map((x) => x.head));
    const theirHeads = new Set(theirsList.map((x) => x.head));
    const missing = theirsList.filter((x) => !oursHeads.has(x.head));
    const extra = oursList.filter((x) => !theirHeads.has(x.head));
    stats[sec] ??= { days: 0, diff: 0 };
    stats[sec].days++;
    if (missing.length || extra.length) {
      stats[sec].diff++;
      for (const m of missing) lines.push(`  ${sec} − λείπει: ${m.text.slice(0, 90)}`);
      for (const e of extra) lines.push(`  ${sec} + περισσεύει [${e.label}]: ${e.head}`);
    }
  }
  if (lines.length) console.log(`${iso}\n${lines.join('\n')}`);
}
console.log(`\nΗμέρες: ${days}`);
for (const [sec, s] of Object.entries(stats)) console.log(`${sec}: διαφορές σε ${s.diff} από ${s.days} ημέρες`);
