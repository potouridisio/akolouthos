// Σημάδια επανάληψης στα κείμενα. Τα βιβλία γράφουν άλλοτε «(τρις)», άλλοτε «(γ΄)», «(εκ γ΄)» ή «(3)». Η εφαρμογή
// (και το PDF) τα γράφει ενιαία με αριθμό, όπως και τους ψαλμούς: «(2)», «(3)», «(12)», «(40)».

const REPEATS: ReadonlyArray<readonly [RegExp, number]> = [
  [/^(?:δ[ιί]ς|β΄)$/, 2],
  [/^(?:τρ[ιί]ς|γ΄|εκ γ΄|εκ τρίτου)$/, 3],
  [/^ιβ΄$/, 12],
  [/^μ΄$/, 40],
];

/** Πόσες φορές λέγεται, από το περιεχόμενο της παρένθεσης (και «3», όπως στο DCS: 2 ώς 40, όχι χρονολογίες). */
function timesOf(inner: string): number | undefined {
  if (/^\d{1,2}$/.test(inner)) {
    const n = Number(inner);
    return n >= 2 && n <= 40 ? n : undefined;
  }
  return REPEATS.find(([re]) => re.test(inner))?.[1];
}

/** Τα σημάδια επανάληψης μέσα σε ένα κείμενο, με θέση και πόσες φορές λέγεται. */
export function findRepeats(text: string): { start: number; end: number; times: number }[] {
  const out: { start: number; end: number; times: number }[] = [];
  for (const m of text.matchAll(/\(([^()]{1,12})\)/gu)) {
    const inner = (m[1] ?? '').trim().toLowerCase().replace(/[´'’ʹ]/g, '΄');
    const times = timesOf(inner);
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
