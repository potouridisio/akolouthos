// «Πού είμαστε;»: βρίσκει σε ποιο κομμάτι της ακολουθίας ανήκει ό,τι ακούστηκε (από αναγνώριση ομιλίας, με λάθη).
// Δεν χρειάζεται τέλεια αναγνώριση: λίγα σωστά ζευγάρια λέξεων αρκούν, γιατί ψάχνουμε μόνο μέσα στα κείμενα της ακολουθίας.
import { norm } from '../typikon/tips';

export interface Piece {
  /** Ο κωδικός του κομματιού (data-code). */
  code: string;
  text: string;
}

export interface PieceIndex {
  codes: string[];
  words: Set<string>[];
  pairs: Set<string>[];
}

/** Λέξεις χωρίς τόνους και στίξη, όχι πολύ μικρές (άρθρα, «και», «του» δεν βοηθούν). */
const tokens = (s: string) => norm(s).split(' ').filter((w) => w.length > 2);

export function buildIndex(pieces: Piece[]): PieceIndex {
  const codes: string[] = [];
  const words: Set<string>[] = [];
  const pairs: Set<string>[] = [];
  for (const p of pieces) {
    const t = tokens(p.text);
    if (!t.length) continue;
    codes.push(p.code);
    words.push(new Set(t));
    pairs.push(new Set(t.slice(1).map((w, i) => `${t[i]} ${w}`)));
  }
  return { codes, words, pairs };
}

export interface Match {
  code: string;
  score: number;
}

/**
 * Το κομμάτι που ταιριάζει καλύτερα με ό,τι ακούστηκε: ζευγάρια λέξεων (2 πόντοι) και λέξεις (1 πόντος).
 * Σε ισοβαθμία, το πιο κοντινό στη θέση ανάγνωσης (near: δείκτης κομματιού). null αν δεν φτάνει το minScore.
 */
export function locate(index: PieceIndex, heard: string, near = 0, minScore = 5): Match | null {
  // Μόνο τα πιο πρόσφατα λόγια (όχι όλα όσα ακούστηκαν): εκεί είναι η ακολουθία τώρα.
  const t = tokens(heard).slice(-12);
  if (t.length < 2) return null;
  const hw = new Set(t);
  const hp = new Set(t.slice(1).map((w, i) => `${t[i]} ${w}`));
  let best: Match | null = null;
  let bestRank = -Infinity;
  for (let i = 0; i < index.codes.length; i++) {
    let score = 0;
    for (const p of hp) if (index.pairs[i]!.has(p)) score += 2;
    for (const w of hw) if (index.words[i]!.has(w)) score += 1;
    if (score < minScore) continue;
    // (Η απόσταση μετρά λίγο: μόνο για να ξεχωρίσει ίδια κείμενα, π.χ. τα πολλά «Κύριε, ελέησον». Η ακολουθία
    // προχωρά: προτιμάται ό,τι είναι μετά από τη θέση ανάγνωσης, όχι πριν.)
    const rank = score - (i >= near ? (i - near) * 0.001 : (near - i) * 0.01);
    if (rank > bestRank) {
      bestRank = rank;
      best = { code: index.codes[i]!, score };
    }
  }
  return best;
}
