// Πολυτονικό → μονοτονικό (τα κείμενα του αρχικού κειμένου).
const EXC = new Set(['ή', 'πού', 'πώς']);
const VOW = /(αι|ει|οι|υι|ου|αυ|ευ|ηυ|[αεηιουωϊϋ])/g;
function monoWord(w) {
  const bare = w.normalize('NFD').replace(/[\u0300\u0301\u0342]/g, '').normalize('NFC');
  const syl = (bare.toLowerCase().replace(/[^α-ωϊϋΐΰ]/g, '').match(VOW) || []).length;
  if (syl === 1 && !EXC.has(w.toLowerCase().replace(/[^\p{L}]/gu, ''))) return bare;
  return w;
}
function mono(s) {
  let x = s.normalize('NFD').replace(/[\u0313\u0314\u0345]/g, '').replace(/[\u0300\u0342]/g, '\u0301').normalize('NFC');
  x = x.replace(/[’'ʼ]/g, '᾽').replace(/ʹ/g, '΄');
  return x.replace(/[\p{L}\u0301\u0308]+/gu, monoWord);
}
module.exports = { mono };
if (require.main === module) console.log(mono(process.argv[2]));
