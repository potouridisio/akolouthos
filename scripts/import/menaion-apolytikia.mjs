// Τα απολυτίκια του Εσπερινού κάθε ημέρας του Μηναίου, όλα (π.χ. της Αγίας Βαρβάρας ΚΑΙ του Οσίου Ιωάννου), με τον ήχο
// τους: από τα αποθηκευμένα .cache/azbyka/men-*.html. Τα «Έτερον» (εναλλακτικά του ίδιου Αγίου) παραλείπονται.
import { parsePage } from './parse-azbyka.mjs';
import { toMonotonic } from './monotonic.mjs';

const TONES = { 'α': 1, 'β': 2, 'γ': 3, 'δ': 4, 'πλ. α': 5, 'πλ. β': 6, 'βαρύς': 7, 'βαρυς': 7, 'πλ. δ': 8 };
const APOL = /^Απολυτ[ιί]κ[ιί]ο[νv]/;

/** «Ήχος πλ. δ΄» → 8. */
export function toneOf(s) {
  const m = /[Ήή]χος\s+(πλ\.?\s*[αβδ]|βαρ[ύυ]ς|[αβγδ])/.exec(s);
  if (!m) return undefined;
  return TONES[m[1].replace(/πλ\.?\s*/, 'πλ. ')];
}

/** Η πρώτη ομάδα διαδοχικών απολυτικίων (του Εσπερινού): [{ label, tone, text }]. */
export function apolytikiaOf(items) {
  const head = (x) => toMonotonic(x.kind === 'text' && x.red ? x.red : x.text).trim();
  const start = items.findIndex((x) => x.kind === 'red' && APOL.test(head(x)));
  if (start < 0) return [];
  const out = [];
  let i = start;
  while (i < items.length && items[i].kind !== 'text' && APOL.test(head(items[i]))) {
    const label = head(items[i]);
    let tone = toneOf(label);
    let j = i + 1;
    // Ήχος και προσόμοιο (κόκκινα) έως το κείμενο.
    // (Ή ως σύντομο κείμενο: «Ήχος δ΄, Ταχύ προκατάλαβε».)
    const isToneLine = (x) => x.kind === 'text' && !x.red && x.text.length < 60 && /^([Ήή]χος|Ποίημα)/.test(head(x));
    while (j < items.length && (items[j].kind !== 'text' || isToneLine(items[j])) && !APOL.test(head(items[j]))) {
      // (Χωρίς κείμενο: «Απολυτίκιον της Εορτής, και Απόλυσις. ΕΙΣ ΤΟΝ ΟΡΘΡΟΝ…».)
      if (/ΟΡΘΡΟΝ|Κανών|Στιχολογ|Απόλυσις|Θεοτοκίον/.test(head(items[j]))) break;
      tone ??= toneOf(head(items[j]));
      j++;
    }
    const t = items[j];
    if (!t || t.kind !== 'text' || /Απόλυσις/.test(label)) break;
    // (Μερικές σελίδες έχουν το τροπάριο σε στίχους, ένα κομμάτι ανά γραμμή: ενώνονται.)
    let text = head(t);
    while (text.length < 70 && items[j + 1]?.kind === 'text' && !items[j + 1].red) text += ' ' + head(items[++j]);
    if (!/Έτερον/i.test(label)) {
      const name = label.replace(APOL, '').replace(/^[.,\s]+/, '').replace(/[Ήή]χος.*$/, '').replace(/[.,\s]+$/, '').trim();
      out.push({ ...(name ? { label: name } : {}), ...(tone ? { tone } : {}), text });
    }
    i = j + 1;
  }
  return out;
}

// Έλεγχος: node scripts/import/menaion-apolytikia.mjs
if (process.argv[1]?.endsWith("menaion-apolytikia.mjs")) {
  const { readdirSync } = await import('node:fs');
  let n = 0, multi = 0, noTone = 0;
  for (const f of readdirSync('.cache/azbyka').filter((f) => /^men-.*\.html$/.test(f))) {
    const a = apolytikiaOf(parsePage(`.cache/azbyka/${f}`));
    n++;
    if (a.length > 1) multi++;
    for (const x of a) if (!x.tone) { noTone++; console.log('χωρίς ήχο', f, x.label, x.text.slice(0, 40)); }
    if (!a.length) console.log('κανένα', f);
  }
  console.log({ n, multi, noTone });
}
