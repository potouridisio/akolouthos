// Οδηγίες για τους πιστούς (όρθιοι, σταυρός, υπόκλιση, καθίστε…) μέσα στις ακολουθίες.
// Κάθε οδηγία στηρίζεται σε γραπτή πηγή (πεδίο source)· όπου η πράξη διαφέρει, διατυπώνεται ήπια («συνηθίζεται»).
// Οι κανόνες δένουν την οδηγία στην αρχή ενός κειμένου ή μιας τυπικής διάταξης, χωρίς να αλλάζουν τα κείμενα ή την αρίθμηση.
import type { Block, Service, ServiceId, Tip } from '../data/types';
import type { DayContext } from './context';

export interface TipRule {
  service: ServiceId;
  /** Μόνο σε αυτή την ενότητα (id), αν δοθεί. */
  section?: string;
  /** Η αρχή του κειμένου (χωρίς τόνους/στίξη δεν χρειάζεται: γίνεται κανονικοποίηση). */
  starts: string;
  /** Η οδηγία· ως συνάρτηση όταν εξαρτάται από την ημέρα (π.χ. γονυκλισία όχι Κυριακή). null = καμία. */
  tip: Tip | ((ctx: DayContext) => Tip | null);
  /** Μόνο στην πρώτη εμφάνιση μέσα στην ακολουθία (προεπιλογή: ναι). */
  every?: boolean;
}

// ── Πηγές (ελεγμένες στο πρωτότυπο κείμενο) ──
/** Οδηγός ενορίας, κατά στιγμή της Λειτουργίας. */
const ORTHIOI = 'pathanasios.gr, «Πότε είμαστε όρθιοι και πότε καθόμαστε κατά την διάρκεια της Θείας Λειτουργίας»';
/** Πότε κάνουμε τον σταυρό μας και πότε όχι. */
const STAVROS = 'π. Γεώργιος Κουγιουμτζόγλου, «Λατρευτικό Εγχειρίδιο», σ. 168, 171 (dogma.gr, «Πότε κάνουμε το σταυρό μας κατά τις ακολουθίες»)';
/** Η γονυκλισία τις Κυριακές και την περίοδο του Πεντηκοσταρίου. */
const GONY = 'Α΄ Οικουμενική Σύνοδος, κανών κ΄· Εκκλησία της Ελλάδος, εγκύκλιος «Η κατά τας Κυριακάς γονυκλισία»';
/** Σχολικό εγχειρίδιο λειτουργικής (στάση του σώματος στις ακολουθίες). */
const LEITOURGIKI = 'Π. Σκαλτσής, Π. Σεραφείμ, Θ. Χριστοδούλου, «Στοιχεία Λειτουργικής και Τελετουργικής», Α΄ Εκκλησιαστικού Λυκείου (ΙΕΠ), σ. 61–62';
/** Γιατί δεν γονατίζουμε στη Μεγάλη Είσοδο. */
const PSARIANOS = 'Επίσκ. Διονύσιος Ψαριανός, «Η Θεία Λειτουργία», Αποστολική Διακονία, σ. 281–288';

const and = (...s: string[]) => s.join('· ');

/** Κυριακή ή περίοδος του Πεντηκοσταρίου (από το Πάσχα ώς την Πεντηκοστή): όχι γονυκλισία (κανών κ΄). */
const noKneeling = (ctx: DayContext) => ctx.isSunday || (ctx.offset >= 0 && ctx.offset <= 49);

/** Οι κανόνες ανά ακολουθία. */
export const TIP_RULES: TipRule[] = [
  // ── Θεία Λειτουργία ──
  {
    service: 'liturgy',
    starts: 'Ευλογημένη η Βασιλεία',
    tip: { text: 'Όρθιοι. Στο «του Πατρός και του Υιού και του Αγίου Πνεύματος» κάνουμε τον σταυρό μας.', source: and(ORTHIOI, STAVROS) },
  },
  {
    service: 'liturgy',
    section: 'eirinika',
    starts: 'Εν ειρήνη του Κυρίου δεηθώμεν',
    tip: { text: 'Από εδώ μπορούμε να καθίσουμε, αν χρειάζεται· κατά προτίμηση στεκόμαστε.', source: ORTHIOI },
  },
  {
    service: 'liturgy',
    section: 'eirinika',
    starts: 'Της Παναγίας, αχράντου',
    tip: { text: 'Σε κάθε «Της Παναγίας, αχράντου…» κάνουμε τον σταυρό μας.', source: STAVROS },
  },
  {
    service: 'liturgy',
    section: 'eisodos',
    starts: 'Μικρά Είσοδος',
    tip: { text: 'Όρθιοι· κάνουμε τον σταυρό μας καθώς περνά το Ευαγγέλιο. Στα απολυτίκια μπορούμε να καθίσουμε.', source: and(ORTHIOI, STAVROS) },
  },
  {
    service: 'liturgy',
    section: 'trisagio',
    starts: 'Άγιος ο Θεός, Άγιος ισχυρός',
    tip: { text: 'Όρθιοι· κάνουμε τον σταυρό μας.', source: and(ORTHIOI, STAVROS) },
  },
  {
    service: 'liturgy',
    section: 'apostolos',
    starts: 'Πρόσχωμεν',
    tip: { text: 'Στον Απόστολο μπορούμε να καθίσουμε.', source: ORTHIOI },
  },
  {
    service: 'liturgy',
    starts: 'Σοφία. Ορθοί. Ακούσωμεν του αγίου Ευαγγελίου',
    tip: { text: 'Όρθιοι για το Ευαγγέλιο.', source: ORTHIOI },
  },
  {
    service: 'liturgy',
    starts: 'Οι τα Χερουβείμ',
    tip: {
      text: 'Όρθιοι ώς το τέλος της Μεγάλης Εισόδου· κάνουμε τον σταυρό μας καθώς περνούν τα Τίμια Δώρα. Δεν γονατίζουμε: τα Δώρα δεν έχουν ακόμη καθαγιαστεί.',
      source: and(ORTHIOI, STAVROS, PSARIANOS),
    },
  },
  {
    service: 'liturgy',
    starts: 'Πιστεύω εις ένα Θεόν',
    tip: { text: 'Όρθιοι για το Σύμβολο της Πίστεως.', source: ORTHIOI },
  },
  {
    service: 'liturgy',
    starts: 'Στώμεν καλώς',
    tip: { text: 'Όρθιοι σε όλη την Αγία Αναφορά.', source: ORTHIOI },
  },
  {
    service: 'liturgy',
    starts: 'Τα σα εκ των σων',
    tip: (ctx) =>
      noKneeling(ctx)
        ? {
            text: `Στον καθαγιασμό σκύβουμε βαθιά το σώμα. ${ctx.isSunday ? 'Κυριακή' : 'Περίοδος του Πεντηκοσταρίου'}: δεν γονατίζουμε, κατά τους ιερούς κανόνες.`,
            source: GONY,
          }
        : { text: 'Στον καθαγιασμό σκύβουμε βαθιά το σώμα. Η γονυκλισία συνηθίζεται, αλλά δεν προβλέπεται στη Θεία Λειτουργία.', source: and(LEITOURGIKI, GONY) },
  },
  {
    service: 'liturgy',
    starts: 'Εξαιρέτως της Παναγίας',
    tip: { text: 'Στο «Άξιόν εστιν» δεν καθόμαστε.', source: ORTHIOI },
  },
  {
    service: 'liturgy',
    starts: 'Και καταξίωσον ημάς, Δέσποτα',
    tip: { text: 'Όρθιοι για το «Πάτερ ημών», ώς το «Τα Άγια τοις αγίοις».', source: ORTHIOI },
  },
  {
    service: 'liturgy',
    starts: 'Τας κεφαλάς ημών τω Κυρίω κλίνωμεν',
    tip: { text: 'Σκύβουμε το κεφάλι.', source: LEITOURGIKI },
  },
  {
    service: 'liturgy',
    starts: 'Μετά φόβου Θεού',
    tip: { text: 'Όρθιοι ώς την απόλυση. Όσοι κοινωνούν κάνουν τον σταυρό τους πριν και μετά τη Θεία Κοινωνία.', source: and(ORTHIOI, STAVROS) },
  },
  {
    service: 'liturgy',
    starts: 'Δόξα σοι, ο Θεός, η ελπίς ημών',
    tip: { text: 'Στην απόλυση κάνουμε τον σταυρό μας. Όταν παίρνουμε το αντίδωρο και φιλάμε το χέρι του ιερέα, δεν κάνουμε σταυρό.', source: STAVROS },
  },

  // ── Εσπερινός, Όρθρος, Απόδειπνο, Παράκληση (σταυρός: Κουγιουμτζόγλου) ──
  ...(['vespers', 'orthros', 'compline', 'paraklisi'] as const).map(
    (service): TipRule => ({ service, starts: 'Ευλογητός ο Θεός ημών', tip: { text: 'Στην αρχή της ακολουθίας κάνουμε τον σταυρό μας.', source: STAVROS } }),
  ),
  ...(['vespers', 'compline'] as const).map(
    (service): TipRule => ({
      service,
      starts: 'Δεύτε προσκυνήσωμεν τω Βασιλεί',
      tip: { text: 'Σε κάθε «Δεύτε προσκυνήσωμεν» (τρεις φορές) κάνουμε τον σταυρό μας και μια μικρή μετάνοια.', source: STAVROS },
    }),
  ),
  ...(['vespers', 'orthros'] as const).map(
    (service): TipRule => ({
      service,
      section: 'eirinika',
      starts: 'Της Παναγίας, αχράντου',
      tip: { text: 'Σε κάθε «Της Παναγίας, αχράντου…» κάνουμε τον σταυρό μας.', source: STAVROS },
    }),
  ),
  {
    service: 'vespers',
    starts: 'Νυν απολύεις τον δούλόν σου',
    tip: { text: 'Στο «Νυν απολύεις» κάνουμε τον σταυρό μας.', source: STAVROS },
  },
  {
    service: 'orthros',
    section: 'exapsalmos',
    starts: 'Δόξα εν υψίστοις Θεώ',
    tip: {
      text: 'Στον Εξάψαλμο δεν κάνουμε τον σταυρό μας (ούτε στο «Δόξα… Και νυν… Αλληλούια» στη μέση), μόνο στην αρχή και στο τέλος του· τον παρακολουθούμε σε σιωπή.',
      source: STAVROS,
    },
  },
  {
    service: 'orthros',
    starts: 'Την τιμιωτέραν των Χερουβείμ',
    tip: { text: 'Στην «Τιμιωτέρα» κάνουμε τον σταυρό μας, καλύτερα στο «την όντως Θεοτόκον».', source: STAVROS },
  },
  ...(['vespers', 'orthros'] as const).map(
    (service): TipRule => ({ service, starts: 'Δόξα σοι, Χριστέ ο Θεός, η ελπίς ημών', tip: { text: 'Στην απόλυση κάνουμε τον σταυρό μας.', source: STAVROS } }),
  ),
  { service: 'compline', starts: 'Δόξα σοι, ο Θεός, η ελπίς ημών', tip: { text: 'Στην απόλυση κάνουμε τον σταυρό μας.', source: STAVROS } },
  { service: 'paraklisi', section: 'p13', starts: 'Δι᾽ ευχών των Αγίων Πατέρων', tip: { text: 'Στην απόλυση κάνουμε τον σταυρό μας.', source: STAVROS } },
];

/** Κανονικοποίηση για σύγκριση: χωρίς τόνους, πεζά, χωρίς στίξη και διπλά κενά. */
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** Η κανονικοποιημένη αρχή κάθε κανόνα, μία φορά. */
const startsCache = new WeakMap<TipRule, string>();
const normStarts = (r: TipRule) => {
  let s = startsCache.get(r);
  if (s === undefined) startsCache.set(r, (s = norm(r.starts)));
  return s;
};

const textOf = (b: Block) => (b.kind === 'var' ? (b.text ?? '') : b.text);

/** Προσθέτει τις οδηγίες στα κείμενα της ακολουθίας (νέα αντικείμενα: τα σταθερά κείμενα μοιράζονται μεταξύ ημερών). */
export function applyTips(service: Service, ctx: DayContext, rules: TipRule[] = TIP_RULES): Service {
  const mine = rules.filter((r) => r.service === service.id).map((r) => ({ r, starts: normStarts(r) }));
  if (!mine.length) return service;
  // Γρήγορο φίλτρο: τα πρώτα γράμματα (χωρίς τόνο) των κανόνων· μόνο τότε κανονικοποιείται το κείμενο (μια Λειτουργία έχει εκατοντάδες κείμενα).
  const firsts = new Set(mine.map((m) => m.starts.slice(0, 2)));
  // Αρκεί να κανονικοποιηθεί λίγο περισσότερο κείμενο από τη μακρύτερη αρχή (οι τόνοι/στίξη αφαιρούνται, οπότε περιθώριο).
  const span = Math.max(...mine.map((m) => m.starts.length)) * 2 + 8;
  const used = new Set<TipRule>();
  const sections = service.sections.map((sec) => ({
    ...sec,
    blocks: sec.blocks.map((b) => {
      const raw = textOf(b);
      if (!firsts.has(norm(raw.slice(0, 6)).slice(0, 2))) return b;
      const t = norm(raw.slice(0, span));
      const rule = mine.find((m) => (m.r.every || !used.has(m.r)) && (!m.r.section || m.r.section === sec.id) && t.startsWith(m.starts))?.r;
      if (!rule) return b;
      const tip = typeof rule.tip === 'function' ? rule.tip(ctx) : rule.tip;
      if (!tip) return b;
      used.add(rule);
      return { ...b, tip };
    }),
  }));
  return { ...service, sections };
}
