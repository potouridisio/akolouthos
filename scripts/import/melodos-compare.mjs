// Σύγκριση του δικού μας Εσπερινού με του melodos.com (ενορίες), ανά ημέρα: ποια τροπάρια του melodos δεν υπάρχουν
// πουθενά στον δικό μας, και ποια δικά μας μεταβλητά (Κύριε εκέκραξα, Απόστιχα, Απολυτίκια) δεν υπάρχουν στο melodos.
// Κατά τις πρώτες λέξεις, χωρίς τόνους και κενά. Χρειάζεται:
//   node scripts/import/melodos-days.mjs esperinos_aplos …   (κείμενα του melodos, μόνο −3/+7 ημέρες από σήμερα)
//   npx vitest run src/compare-melodos.tmp.test.ts            (.cache/melodos/ours-vespers.json)
// Χρήση: node scripts/import/melodos-compare.mjs
import { existsSync, readFileSync } from 'node:fs';

/** Χωρίς τόνους, σημεία και κενά: «Δ όξα» και «Δόξα» ίδια. */
const plain = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ς/g, 'σ')
    .replace(/[^\p{L}]/gu, '');
/** Οι πρώτοι 18 χαρακτήρες (χωρίς κενά): αρκούν για να ταυτιστεί ένα τροπάριο. */
const head = (s) => plain(s).slice(0, 18);
const RUBRIC = /^(Στίχος|Στίχ\.|Ὅταν|Ἱερεύς|Διάκονος|Χορός|ΑΝΑΓΝΩΣΤΗΣ|Εἰς τὸν Στίχον|Καὶ ψάλλουμε)/;

const ours = JSON.parse(readFileSync('.cache/melodos/ours-vespers.json', 'utf8'));
let days = 0;
const tally = { missing: 0, extra: 0 };
for (const [iso, mine] of Object.entries(ours)) {
  const file = `.cache/melodos/days/esperinos_aplos-${iso}.txt`;
  if (!existsSync(file)) continue;
  days++;
  const L = readFileSync(file, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);
  const from = L.findIndex((l) => /Ψαλμὸς ρμ[’΄']/.test(l));
  const theirs = L.slice(from).filter((l) => l.length > 60 && !RUBRIC.test(l));
  const allOurs = (mine.all ?? []).map(head);
  const theirHeads = theirs.map(head);
  // (Ένα τροπάριο «υπάρχει» αν οι αρχές του ταιριάζουν με την αρχή κάποιας γραμμής μας ή περιέχονται σε αυτήν.)
  const inOurs = (h) => allOurs.some((o) => o.startsWith(h.slice(0, 14)) || h.startsWith(o.slice(0, 14)));
  const inTheirs = (h) => theirHeads.some((t) => t.startsWith(h.slice(0, 14)) || h.startsWith(t.slice(0, 14)));
  const missing = theirs.filter((l) => !inOurs(head(l)));
  const extra = ['kekragarion', 'aposticha', 'apolytikia'].flatMap((sec) =>
    (mine[sec] ?? []).filter((x) => !inTheirs(head(x.slice(x.indexOf(': ') + 2)))).map((x) => `${sec} [${x.slice(0, x.indexOf(': '))}] ${x.slice(x.indexOf(': ') + 2, x.indexOf(': ') + 70)}`),
  );
  tally.missing += missing.length;
  tally.extra += extra.length;
  if (missing.length || extra.length) {
    console.log(iso);
    for (const m of missing) console.log(`  − λείπει από εμάς: ${m.slice(0, 100)}`);
    for (const e of extra) console.log(`  + δικό μας, όχι στο melodos: ${e}`);
  }
}
console.log(`\nΗμέρες: ${days}. Λείπουν από εμάς: ${tally.missing}. Δικά μας που δεν έχει το melodos: ${tally.extra}.`);
