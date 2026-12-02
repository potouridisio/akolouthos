// Σημάδια επανάληψης στα κείμενα. Τα βιβλία γράφουν άλλοτε «(τρις)», άλλοτε «(γ΄)» ή «(εκ γ΄)». Η εφαρμογή
// τα δείχνει ενιαία («(δις)», «(τρις)», «(12 φορές)») με εξήγηση πόσες φορές λέγεται.

const REPEATS: ReadonlyArray<readonly [RegExp, number]> = [
  [/^(?:δ[ιί]ς|β΄)$/, 2],
  [/^(?:τρ[ιί]ς|γ΄|εκ γ΄|εκ τρίτου)$/, 3],
  [/^ιβ΄$/, 12],
  [/^μ΄$/, 40],
];

/** Τα σημάδια επανάληψης μέσα σε ένα κείμενο, με θέση και πόσες φορές λέγεται. */
export function findRepeats(text: string): { start: number; end: number; times: number }[] {
  const out: { start: number; end: number; times: number }[] = [];
  for (const m of text.matchAll(/\(([^()]{1,12})\)/gu)) {
    const inner = (m[1] ?? '').trim().toLowerCase().replace(/[´'’ʹ]/g, '΄');
    const hit = REPEATS.find(([re]) => re.test(inner));
    if (hit) out.push({ start: m.index ?? 0, end: (m.index ?? 0) + m[0].length, times: hit[1] });
  }
  return out;
}

/** Ενιαία γραφή: «(δις)», «(τρις)», αλλιώς «(12 φορές)». */
export function repeatLabel(times: number): string {
  if (times === 2) return '(δις)';
  if (times === 3) return '(τρις)';
  return `(${times} φορές)`;
}

const WORDS: Record<number, string> = { 2: 'δύο', 3: 'τρεις', 12: 'δώδεκα', 40: 'σαράντα' };

/** Εξήγηση για το tooltip: «Λέγεται τρεις φορές.» */
export function repeatHint(times: number): string {
  return `Λέγεται ${WORDS[times] ?? times} φορές.`;
}
