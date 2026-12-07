// Πολυτονικό → μονοτονικό: για ό,τι φαίνεται με τη γραμματοσειρά του UI (ετικέτες, ήχοι, τίτλοι), που δεν έχει
// πολυτονικά. Τα λειτουργικά κείμενα μένουν πολυτονικά.
const EXCEPTIONS = new Set(['ή', 'πού', 'πώς']);
const VOWELS = /(αι|ει|οι|υι|ου|αυ|ευ|ηυ|[αεηιουωϊϋ])/g;

/** Οι μονοσύλλαβες λέξεις χωρίς τόνο (εκτός από «ή», «πού», «πώς»). */
function monoWord(w: string): string {
  const bare = w.normalize('NFD').replace(/[̀́͂]/g, '').normalize('NFC');
  const syllables = (bare.toLowerCase().replace(/[^α-ωϊϋΐΰ]/g, '').match(VOWELS) ?? []).length;
  if (syllables === 1 && !EXCEPTIONS.has(w.toLowerCase().replace(/[^\p{L}]/gu, ''))) return bare;
  return w;
}

export function mono(s: string): string {
  let x = s.normalize('NFD').replace(/[̓̔ͅ]/g, '').replace(/[̀͂]/g, '́').normalize('NFC');
  x = x.replace(/[’'ʼ᾿]/g, '᾽').replace(/ʹ/g, '΄').replace(/´/g, '΄');
  return x.replace(/[\p{L}́̈]+/gu, monoWord);
}
