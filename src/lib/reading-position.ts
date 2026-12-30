/**
 * Η θέση ανάγνωσης: αν η εφαρμογή κλείσει στη μέση της ακολουθίας (κλήση, άλλη εφαρμογή, το Android την τερματίζει),
 * ξανανοίγει εκεί που ήταν. Μία θέση, για την ακολουθία και την ημέρα που διαβαζόταν, για λίγες ώρες.
 */

const STORAGE_KEY = 'analogion.reading.v1';
/** Μετά από τόσες ώρες η ακολουθία έχει τελειώσει: ξεκινά από την αρχή. */
export const KEEP_MS = 3 * 3_600_000;
/** Τόσο μετά την τελευταία κύλιση θεωρείται ότι η ακολουθία διαβάζεται ακόμη: δεν αλλάζει με την ώρα (ο Όρθρος που αργεί). */
export const HOLD_MS = 3_600_000;

export interface ReadingPosition {
  /** Ακολουθία και ημέρα («matins|2026-12-06»). */
  key: string;
  /** Το κομμάτι στη γραμμή ανάγνωσης (data-code). */
  code: string;
  /** Η αρχή του κειμένου του: έλεγχος ότι το κομμάτι είναι το ίδιο (ο κωδικός είναι θέση, π.χ. «ΟΡ-3.2»). */
  text: string;
  /** Πόσο έχει περάσει η γραμμή ανάγνωσης μέσα στο κομμάτι (px). */
  offset: number;
  at: number;
}

/** Η αρχή του κειμένου ενός κομματιού, χωρίς διαφορές στα κενά. */
export function snippet(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, 40);
}

/** Η αποθηκευμένη θέση, αν είναι της ίδιας ακολουθίας και ημέρας και πρόσφατη. */
export function restorable(saved: ReadingPosition | null, key: string, now: number): ReadingPosition | null {
  if (!saved || saved.key !== key) return null;
  return now >= saved.at && now - saved.at <= KEEP_MS ? saved : null;
}

/** Η ακολουθία που διαβαζόταν ώς πριν από λίγο: με αυτήν ανοίγει η εφαρμογή, και αν στο μεταξύ ήρθε η ώρα της επόμενης. */
export function heldReading(saved: ReadingPosition | null, now: number): { service: string; day: string; at: number } | null {
  if (!saved || now < saved.at || now - saved.at > HOLD_MS) return null;
  const [service = '', day = ''] = saved.key.split('|');
  return { service, day, at: saved.at };
}

export function readPosition(): ReadingPosition | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as ReadingPosition | null;
  } catch {
    return null;
  }
}

export function writePosition(p: ReadingPosition | null): void {
  try {
    if (p) localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* χωρίς αποθήκευση */
  }
}
