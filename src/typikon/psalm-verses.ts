import type { Block } from '../data/types';
import { PSALM_102, PSALM_103, PSALM_142_SIX_PSALMS, PSALM_19, PSALM_20, PSALM_3, PSALM_37, PSALM_50, PSALM_62, PSALM_69, PSALM_87 } from '../data/horologion';
import { psalterVerses } from '../data/imported';
import { looseSource, looseStarts } from '../lib/greek';

/**
 * Οι ψαλμοί στίχο προς στίχο, όπως στο Ωρολόγιο (ένας στίχος ανά παράγραφο), και όταν η πηγή τους δίνει σε ένα κείμενο
 * (π.χ. ο Ν΄ και οι Αίνοι του καθημερινού Όρθρου). Μόνο αλλαγές παραγράφου: οι λέξεις μένουν όπως είναι.
 *
 * Η αρχή κάθε στίχου (από τον δεύτερο) κατά το Ωρολόγιο· ο στίχος χωρίζεται μόνο όπου βρίσκεται μετά από τέλος πρότασης.
 */
// (Χωρίς το «Καὶ πάλιν·» του Ωρολογίου και τη σκέτη δασεία «῾» του Ψαλτηρίου: «῾Ἱερουσαλήμ».)
const firstWords = (v: string) => v.replace(/^Καὶ πάλιν· /, '').replace(/\u1FFE/g, '').split(/\s+/).slice(0, 3).join(' ');

/** Οι στίχοι του Ωρολογίου, όπου τους έχουμε· για τους άλλους ψαλμούς του Ψαλτηρίου. */
const HOROLOGION: Record<string, string[]> = {
  '3': PSALM_3, '19': PSALM_19, '20': PSALM_20, '37': PSALM_37, '50': PSALM_50, '62': PSALM_62, '69': PSALM_69, '87': PSALM_87,
  '102': PSALM_102, '103': PSALM_103, '142': PSALM_142_SIX_PSALMS,
};

const VERSE_STARTS: Record<string, string[]> = {
  '50': PSALM_50.slice(1).map(firstWords),
  '148': [
    'Αἰνεῖτε αὐτὸν πάντες οἱ Ἄγγελοι',
    'Αἰνεῖτε αὐτόν, ἥλιος καὶ σελήνη',
    'Αἰνεῖτε αὐτόν, οἱ οὐρανοὶ τῶν οὐρανῶν',
    'Αἰνεσάτωσαν τὸ ὄνομα Κυρίου, ὅτι αὐτὸς',
    'Ἔστησεν αὐτὰ',
    'Αἰνεῖτε τὸν Κύριον ἐκ τῆς γῆς',
    'Πῦρ, χάλαζα',
    'Τὰ ὄρη',
    'Τὰ θηρία',
    'Βασιλεῖς τῆς γῆς',
    'Νεανίσκοι καὶ παρθένοι',
    'Ἡ ἐξομολόγησις αὐτοῦ',
    'Ὕμνος πᾶσι',
  ],
  '149': [
    'Εὐφρανθήτω Ἰσραὴλ',
    'Αἰνεσάτωσαν τὸ ὄνομα αὐτοῦ',
    'Ὅτι εὐδοκεῖ Κύριος',
    'Καυχήσονται ὅσιοι',
    'Αἱ ὑψώσεις τοῦ Θεοῦ',
    'Τοῦ ποιῆσαι ἐκδίκησιν',
    'Τοῦ δῆσαι τοὺς βασιλεῖς',
    'Τοῦ ποιῆσαι ἐν αὐτοῖς',
  ],
  '150': [
    'Αἰνεῖτε αὐτὸν ἐπὶ ταῖς δυναστείαις',
    'Αἰνεῖτε αὐτὸν ἐν ἤχῳ',
    'Αἰνεῖτε αὐτὸν ἐν τυμπάνῳ',
    'Αἰνεῖτε αὐτὸν ἐν κυμβάλοις εὐήχοις',
    'Πᾶσα πνοὴ',
  ],
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** Οι στίχοι ενός ψαλμού (Ωρολόγιον, αλλιώς Ψαλτήριον). */
const versesCache = new Map<string, string[] | undefined>();
function verses(n: string): string[] | undefined {
  if (!versesCache.has(n)) versesCache.set(n, HOROLOGION[n] ?? psalterVerses(Number(n)));
  return versesCache.get(n);
}

/** Η αρχή κάθε στίχου από τον δεύτερο: ειδικά (Αίνοι) ή από τους στίχους του ψαλμού. */
function starts(n: string): string[] | undefined {
  return VERSE_STARTS[n] ?? verses(n)?.slice(1).map(firstWords);
}

/** Ο ψαλμός (από τον τίτλο του, π.χ. «Ψαλμός 50») σε στίχους· αλλιώς το κείμενο όπως είναι. */
export function psalmVerses(heading: string | undefined, text: string): string[] {
  const n = heading?.match(/^Ψαλμός (\d+)$/)?.[1];
  const list = n ? starts(n) : undefined;
  return list ? cut(text, list) : [text];
}

const reCache = new Map<string, RegExp>();
function startRe(start: string): RegExp {
  let re = reCache.get(start);
  if (!re) {
    // (Οι λέξεις με ή χωρίς κόμμα ανάμεσα: «αὐτὸν πάντες» και «αὐτόν, πάντες».)
    const words = start.replace(/[,·]/g, '').split(/\s+/).map((w) => looseSource(escapeRe(w)));
    re = new RegExp(`(?<=[.·;:!»]\\s+)${words.join('[\\s,·]+')}`, 'giu');
    reCache.set(start, re);
  }
  return re;
}

/** Το κείμενο χωρισμένο εκεί όπου αρχίζει, μετά από τέλος πρότασης, ένας από τους στίχους (με τη σειρά τους). */
function cut(text: string, list: string[]): string[] {
  const cuts: number[] = [];
  let from = 0;
  for (const start of list) {
    const re = startRe(start);
    re.lastIndex = from;
    const m = re.exec(text);
    if (!m) continue;
    cuts.push(m.index);
    from = m.index + 1;
  }
  if (!cuts.length) return [text];
  // Κάθε στίχος με κεφαλαίο, όπως στο Ωρολόγιο («Πῦρ, χάλαζα…», όχι «πῦρ, χάλαζα…» μετά από άνω τελεία).
  const capital = (v: string) => v.replace(/^\p{L}/u, (c) => (c.toUpperCase().length === 1 ? c.toUpperCase() : c)); // (με τόνους και πνεύματα: «Ἔστησεν»)
  return [0, ...cuts].map((c, i) => capital(text.slice(c, cuts[i] ?? text.length).trim())).filter(Boolean);
}

/**
 * Σε όλες τις ακολουθίες: όπου ένας ψαλμός («Ψαλμός 103», «Ψαλμός 4»…) δίνεται σε ένα ή σε λίγα μεγάλα κείμενα, στίχο
 * προς στίχο όπως στο Ωρολόγιο, ώστε να φαίνεται παντού το ίδιο. Μόνο κείμενα με τρεις στίχους του ψαλμού και πάνω (όχι
 * ευχές ή τροπάρια μετά από αυτόν)· οι λέξεις μένουν όπως είναι. Ο ψαλμός από τον υπότιτλό του ή, όπου δεν επαναλαμβάνεται
 * (Παράκλησις), από τον τίτλο της ενότητας.
 */
export function splitPsalms(blocks: Block[], title = ''): Block[] {
  const out: Block[] = [];
  const number = (s: string) => s.match(/^Ψαλμός (\d+)/)?.[1];
  let n = number(title);
  for (const b of blocks) {
    if (b.kind === 'rubric') n = number(b.text);
    if (b.kind !== 'text') {
      if (b.kind !== 'rubric') n = undefined;
      out.push(b);
      continue;
    }
    const all = n ? verses(n) : undefined;
    // Όχι οι στίχοι των στιχηρών, π.χ. «Ἐκ βαθέων ἐκέκραξά σοι, Κύριε· Κύριε, εἰσάκουσον…»: ένας στίχος, όπως στη
    // Σύνοψη, ας είναι και δύο στο Ψαλτήριο. Μόνο κείμενα με τρεις στίχους και πάνω (που δεν χωρούν σε λίγες λέξεις).
    if (!all || b.role === 'St' || b.text.length < 120) {
      out.push(b);
      continue;
    }
    // Από τον στίχο με τον οποίο αρχίζει το κείμενο· αλλιώς, π.χ. με λάθος στο Ψαλτήριο («Εὐράνθην»), από τον πρώτο:
    // τρεις στίχοι του ψαλμού με τη σειρά τους, μετά από τέλος πρότασης, δεν βρίσκονται σε ευχή ή τροπάριο.
    const k = Math.max(0, all.findIndex((v) => looseStarts(b.text, firstWords(v))));
    const parts = cut(b.text, all.slice(k + 1).map(firstWords));
    if (parts.length < 3) {
      out.push(b);
      continue;
    }
    // (Ο πρώτος στίχος κρατά ό,τι είχε το κείμενο, π.χ. την οδηγία· οι άλλοι μόνο πρόσωπο και αναδίπλωση.)
    parts.forEach((text, i) => out.push(i === 0 ? { ...b, text } : { kind: 'text', text, ...(b.role ? { role: b.role } : {}), ...(b.fold ? { fold: b.fold } : {}) }));
  }
  return out;
}
