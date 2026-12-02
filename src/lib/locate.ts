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
  /** Το ζευγάρι που γεφυρώνει το προηγούμενο κομμάτι με αυτό (τελευταία λέξη εκείνου, πρώτη αυτού). */
  bridge: (string | null)[];
}

/** Λέξεις χωρίς τόνους και στίξη, όχι πολύ μικρές (άρθρα, «και», «του» δεν βοηθούν). */
const tokens = (s: string) => norm(s).split(' ').filter((w) => w.length > 2);

export function buildIndex(pieces: Piece[]): PieceIndex {
  const codes: string[] = [];
  const words: Set<string>[] = [];
  const pairs: Set<string>[] = [];
  const bridge: (string | null)[] = [];
  let lastWord: string | null = null;
  for (const p of pieces) {
    const t = tokens(p.text);
    if (!t.length) continue;
    codes.push(p.code);
    words.push(new Set(t));
    pairs.push(new Set(t.slice(1).map((w, i) => `${t[i]} ${w}`)));
    bridge.push(lastWord ? `${lastWord} ${t[0]}` : null);
    lastWord = t[t.length - 1]!;
  }
  return { codes, words, pairs, bridge };
}

export interface Match {
  code: string;
  score: number;
  /** Η θέση του κομματιού στο ευρετήριο. */
  at: number;
}

/**
 * Το κομμάτι που ταιριάζει καλύτερα με ό,τι ακούστηκε: ζευγάρια λέξεων (2 πόντοι) και λέξεις (1 πόντος).
 * Μετριέται μαζί με το προηγούμενο κομμάτι: τα πρόσφατα λόγια πιάνουν συχνά δύο σύντομα κομμάτια (π.χ. στίχους ψαλμού),
 * και τότε κερδίζει το δεύτερο, εκεί που είναι η ακολουθία τώρα. Το κομμάτι πρέπει όμως να έχει και δικά του λόγια.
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
    let own = 0;
    for (const p of hp) if (index.pairs[i]!.has(p)) own += 2;
    for (const w of hw) if (index.words[i]!.has(w)) own += 1;
    if (own < 2) continue;
    // Μαζί με το προηγούμενο κομμάτι (και το ζευγάρι ανάμεσά τους): κάθε λέξη/ζευγάρι μετρά μία φορά.
    let score = 0;
    for (const p of hp) if (index.pairs[i]!.has(p) || (i > 0 && index.pairs[i - 1]!.has(p)) || index.bridge[i] === p) score += 2;
    for (const w of hw) if (index.words[i]!.has(w) || (i > 0 && index.words[i - 1]!.has(w))) score += 1;
    if (score < minScore) continue;
    // (Η απόσταση μετρά λίγο: μόνο για να ξεχωρίσει ίδια κείμενα, π.χ. τα πολλά «Κύριε, ελέησον». Η ακολουθία
    // προχωρά: προτιμάται ό,τι είναι μετά από τη θέση ανάγνωσης, όχι πριν. Τα δικά του λόγια μετρούν λίγο περισσότερο.)
    const rank = score + own * 0.01 - (i >= near ? (i - near) * 0.001 : (near - i) * 0.01);
    if (rank > bestRank) {
      bestRank = rank;
      best = { code: index.codes[i]!, score, at: i };
    }
  }
  return best;
}
