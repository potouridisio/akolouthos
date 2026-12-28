import { loose } from './greek';

// Σημάδια επανάληψης στα κείμενα. Τα βιβλία γράφουν άλλοτε «(τρις)», άλλοτε «(γ΄)», «(εκ γ΄)» ή «(3)». Η εφαρμογή
// (και το PDF) τα γράφει ενιαία με αριθμό, όπως και τους ψαλμούς: «(2)», «(3)», «(12)», «(40)».

// (Χωρίς τόνους και πνεύματα: η παρένθεση συγκρίνεται χωρίς αυτά, και στο πολυτονικό.)
const REPEATS: ReadonlyArray<readonly [RegExp, number]> = [
  [/^(?:δις|β΄)$/, 2],
  [/^(?:τρις|γ΄|εκ γ΄|εκ τριτου)$/, 3],
  [/^ιβ΄$/, 12],
  [/^μ΄$/, 40],
];

/** Πόσες φορές λέγεται, από το περιεχόμενο της παρένθεσης (και «3», όπως στο αρχικό κείμενο: 2 ώς 40, όχι χρονολογίες). */
function timesOf(inner: string): number | undefined {
  if (/^\d{1,2}$/.test(inner)) {
    const n = Number(inner);
    return n >= 2 && n <= 40 ? n : undefined;
  }
  return REPEATS.find(([re]) => re.test(inner))?.[1];
}

/** Η παρένθεση για σύγκριση: πεζά, η κεραία ενιαία («΄»), τα γράμματα χωρίς τόνους και πνεύματα. */
function plain(inner: string): string {
  return inner
    .trim()
    .toLowerCase()
    .replace(/[´'’ʹʹ΄]/g, '΄')
    .replace(/\p{L}/gu, (c) => c.normalize('NFD').replace(/\p{M}/gu, ''));
}

/** Τα σημάδια επανάληψης μέσα σε ένα κείμενο, με θέση και πόσες φορές λέγεται. */
export function findRepeats(text: string): { start: number; end: number; times: number }[] {
  const out: { start: number; end: number; times: number }[] = [];
  for (const m of text.matchAll(/\(([^()]{1,12})\)/gu)) {
    const times = timesOf(plain(m[1] ?? ''));
    if (times) out.push({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length, times });
  }
  return out;
}

/** Ενιαία γραφή: «(3)». */
export function repeatLabel(times: number): string {
  return `(${times})`;
}

/** Εξήγηση για το tooltip: «Λέγεται 3 φορές.» */
export function repeatHint(times: number): string {
  return `Λέγεται ${times} φορές.`;
}

/** Το κείμενο με τα σημάδια επανάληψης σε ενιαία γραφή («(τρις)», «(γ΄)» → «(3)»). */
export function normalizeRepeats(text: string): string {
  let out = text;
  for (const r of findRepeats(text).reverse()) out = out.slice(0, r.start) + repeatLabel(r.times) + out.slice(r.end);
  return out;
}

const LORD_HAVE_MERCY = loose(/Κύριε, ελέησον\./u);
const LORD_HAVE_MERCY_ALL = loose(/Κύριε, ελέησον\./gu);
const LORD_HAVE_MERCY_TWICE = loose(/Κύριε, ελέησον\. Κύριε, ελέησον\./u);
const LORD_HAVE_MERCY_RUN = loose(/Κύριε, ελέησον\.(?:\s+Κύριε, ελέησον\.)+/gu);

/**
 * Κείμενο γραμμένο ολόκληρο πολλές φορές («Κύριε, ελέησον. Κύριε, ελέησον. Κύριε, ελέησον.», ή ένα προκείμενο σε δύο
 * γραμμές) μία φορά με το σημάδι: «Κύριε, ελέησον. (3)». Και μέσα σε μεγαλύτερο κείμενο, μόνο το «Κύριε, ελέησον» (όχι
 * π.χ. το «Αλληλούϊα» του «Αλληλούϊα, Αλληλούϊα, Αλληλούϊα, δόξα σοι ο Θεός (3)», όπου λέγεται τρεις φορές όλο μαζί).
 * Και στο πολυτονικό («Κύριε, ἐλέησον»).
 */
function collapseRepeats(text: string): string {
  // Κείμενο σε γραμμές (π.χ. προκείμενο, προκείμενο, στίχος, προκείμενο): οι διαδοχικές ίδιες γραμμές μία φορά.
  const lines = text.split('\n');
  if (lines.length >= 2) {
    const out: { line: string; n: number }[] = [];
    for (const l of lines) {
      const last = out.at(-1);
      if (last && l.trim() && last.line.trim() === l.trim()) last.n++;
      else out.push({ line: l, n: 1 });
    }
    if (out.length < lines.length) return out.map((x) => (x.n > 1 ? `${x.line.trim()} ${repeatLabel(x.n)}` : x.line)).join('\n');
  }
  if (findRepeats(text).length && !LORD_HAVE_MERCY_TWICE.test(text)) return text;
  // (Η τελεία, η άνω τελεία και το ερωτηματικό και με τους ελληνικούς κωδικούς τους.)
  const whole = text.match(/^(.+?[.·;!·;])((?:\s+\1)+)$/su);
  if (whole) return `${whole[1]} ${repeatLabel(whole[2]!.split(whole[1]!).length)}`;
  return text.replace(LORD_HAVE_MERCY_RUN, (m) => `${LORD_HAVE_MERCY.exec(m)![0]} ${repeatLabel(m.match(LORD_HAVE_MERCY_ALL)!.length)}`);
}

/**
 * Το κείμενο όπως το δείχνει η εφαρμογή (και το PDF): χωρίς το μουσικό αστεράκι των βιβλίων (« * », πού χωρίζεται ο
 * στίχος στο ψάλσιμο), με τα σημάδια επανάληψης ενιαία («(3)») και ό,τι είναι γραμμένο πολλές φορές μία φορά.
 */
export function cleanText(text: string): string {
  return collapseRepeats(normalizeRepeats(text.replace(/ \* /g, ' ')));
}
