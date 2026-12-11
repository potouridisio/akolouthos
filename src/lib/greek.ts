// Τα λειτουργικά κείμενα είναι πολυτονικά (όπως στα βιβλία), οι κανόνες της εφαρμογής (οδηγίες, επαναλήψεις) γραμμένοι
// μονοτονικά. Για να ταιριάζουν: κάθε ελληνικό γράμμα ενός κανόνα ταιριάζει με όλες τις μορφές του (με ή χωρίς τόνους,
// πνεύματα, υπογεγραμμένη, διαλυτικά), και η άνω τελεία και το ερωτηματικό με τους δύο κωδικούς τους.

/** Το γράμμα χωρίς σημάδια («ἂ» → «α», «Ἄ» → «Α»). */
const base = (c: string) => c.normalize('NFD').replace(/\p{M}/gu, '');

/** Για κάθε βασικό γράμμα, όλες οι μορφές του (στα Ελληνικά και Εκτεταμένα Ελληνικά του Unicode). */
const VARIANTS: Map<string, string> = (() => {
  const m = new Map<string, string>();
  const ranges: [number, number][] = [
    [0x0370, 0x03ff],
    [0x1f00, 0x1fff],
  ];
  for (const [a, z] of ranges) {
    for (let cp = a; cp <= z; cp++) {
      const c = String.fromCodePoint(cp);
      if (!/\p{L}/u.test(c)) continue;
      const b = base(c);
      if (b.length !== 1 || b === c) continue;
      m.set(b, (m.get(b) ?? b) + c);
    }
  }
  return m;
})();

/** Σημεία στίξης με δύο κωδικούς: άνω τελεία (· U+00B7, U+0387) και ερωτηματικό (; U+003B, U+037E). */
const PUNCT: Record<string, string> = { '·': '··', '·': '··', ';': ';;', ';': ';;' };

const escapeInClass = (s: string) => s.replace(/[\\\]^-]/g, '\\$&');

/**
 * Η πηγή μιας κανονικής έκφρασης ώστε να ταιριάζει και με πολυτονικό κείμενο: «Δόξα» ταιριάζει και με «Δόξα»
 * και με «Δόξα» γραμμένο πολυτονικά. Μέσα σε κλάσεις («[Αα]») προστίθενται οι μορφές κάθε γράμματος.
 */
export function looseSource(source: string): string {
  let out = '';
  let inClass = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i]!;
    if (c === '\\') {
      out += c + (source[i + 1] ?? '');
      i++;
      continue;
    }
    if (inClass) {
      if (c === ']') inClass = false;
      const v = VARIANTS.get(base(c)) ?? PUNCT[c];
      out += v ? escapeInClass(v) : c;
      continue;
    }
    if (c === '[') {
      inClass = true;
      out += c;
      continue;
    }
    const v = VARIANTS.get(base(c)) ?? PUNCT[c];
    out += v ? `[${escapeInClass(v)}]` : c;
  }
  return out;
}

const cache = new Map<string, RegExp>();

/** Η έκφραση, ώστε να ταιριάζει και με πολυτονικό κείμενο (ίδιες σημαίες). */
export function loose(re: RegExp): RegExp {
  const key = `${re.flags}/${re.source}`;
  let r = cache.get(key);
  if (!r) cache.set(key, (r = new RegExp(looseSource(re.source), re.flags.includes('u') ? re.flags : `${re.flags}u`)));
  return r;
}

/** Το κείμενο ως κυριολεκτική έκφραση (χωρίς ειδικούς χαρακτήρες). */
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const literal = (s: string, start: boolean, end: boolean) => loose(new RegExp(`${start ? '^' : ''}${escapeRe(s)}${end ? '$' : ''}`, 'u'));

/** Αρχίζει το κείμενο με αυτή τη φράση (με ή χωρίς τόνους και πνεύματα); */
export const looseStarts = (text: string | undefined, prefix: string) => literal(prefix, true, false).test(text ?? '');

/** Ίδιο κείμενο (με ή χωρίς τόνους και πνεύματα); */
export const looseEquals = (text: string | undefined, other: string) => literal(other, true, true).test(text ?? '');

/** Περιέχει το κείμενο αυτή τη φράση (με ή χωρίς τόνους και πνεύματα); */
export const looseIncludes = (text: string | undefined, part: string) => literal(part, false, false).test(text ?? '');

/** Το κείμενο χωρίς τόνους, πνεύματα, υπογεγραμμένες και διαλυτικά (π.χ. για σύγκριση στα tests). */
export const unaccented = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
