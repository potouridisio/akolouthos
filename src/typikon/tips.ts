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
  starts?: string;
  /** Αντί για την αρχή: έκφραση πάνω στο κείμενο όπως είναι (π.χ. Τριαδική εκφώνηση οπουδήποτε μέσα στο κείμενο). */
  re?: RegExp;
  /** Όχι σε αυτές τις ενότητες (π.χ. ο Εξάψαλμος, όπου δεν κάνουμε σταυρό). */
  skip?: string[];
  /** Αντί για το κείμενο: ταιριάζει με την ετικέτα ενός μεταβλητού (π.χ. «Απόλυση», που συντίθεται κατά την ημέρα). */
  byLabel?: boolean;
  /** Η οδηγία· ως συνάρτηση όταν εξαρτάται από την ημέρα (π.χ. γονυκλισία όχι Κυριακή). null = καμία. */
  tip: Tip | ((ctx: DayContext) => Tip | null);
  /** Σε κάθε εμφάνιση (η ίδια οδηγία επαναλαμβάνεται)· αλλιώς μόνο στην πρώτη μέσα στην ακολουθία. */
  every?: boolean;
}

// ── Πηγές (ελεγμένες στο πρωτότυπο κείμενο) ──
/** Οδηγός ενορίας, κατά στιγμή της Λειτουργίας. */
const ORTHIOI = 'pathanasios.gr, «Πότε είμαστε όρθιοι και πότε καθόμαστε κατά την διάρκεια της Θείας Λειτουργίας»';
/** Πότε κάνουμε το σταυρό μας και πότε όχι. */
const STAVROS = 'π. Γεώργιος Κουγιουμτζόγλου, «Λατρευτικό Εγχειρίδιο», σ. 168, 171 (dogma.gr, «Πότε κάνουμε το σταυρό μας κατά τις ακολουθίες»)';
/** Η γονυκλισία τις Κυριακές και την περίοδο του Πεντηκοσταρίου. */
const GONY = 'Α΄ Οικουμενική Σύνοδος, κανών κ΄· Εκκλησία της Ελλάδος, εγκύκλιος «Η κατά τας Κυριακάς γονυκλισία»';
/** Σχολικό εγχειρίδιο λειτουργικής (στάση του σώματος στις ακολουθίες). */
const LEITOURGIKI = 'Π. Σκαλτσής, Π. Σεραφείμ, Θ. Χριστοδούλου, «Στοιχεία Λειτουργικής και Τελετουργικής», Α΄ Εκκλησιαστικού Λυκείου (ΙΕΠ), σ. 61–62';
/** Πότε είμαστε όρθιοι στον Εσπερινό και στον Όρθρο. */
const ORTHIOI_AKOL = 'Εκκλησία Online, «Πότε είμαστε όρθιοι και πότε κάνουμε το σταυρό μας κατά τη διάρκεια των ακολουθιών της Εκκλησίας» (2020)';
/** Ερωτήσεις-απαντήσεις για τη στάση στον ναό (θυμίαμα, Εξάψαλμος, Τιμιωτέρα, μετάνοιες). */
const KOUG_SYMVOLI = 'π. Γεώργιος Κουγιουμτζόγλου, «Μικρή Συμβολή στη Χριστιανική Ζωή» (patirxristos.gr)';
/** Επίσημη εισήγηση για τον Όρθρο (κεφαλοκλισία). */
const SYMPOSIO_ORTHROS = 'Πρωτ. Θεμιστοκλής Χριστοδούλου, «Η Ακολουθία του Όρθρου: Ιστορία και Λατρεία», ΙΕ΄ Λειτουργικό Συμπόσιο, Ιερά Σύνοδος της Εκκλησίας της Ελλάδος (2014)';
/** Ο ασπασμός του Ευαγγελίου στον Όρθρο. */
const FOUNTOULIS = 'Ιωάννης Φουντούλης, «Όρθρος» (Ορθόδοξη Πορεία)';
/** Η Είσοδος του Εσπερινού. */
const LOUKAKIS = 'Μανόλης Α. Λουκάκης, «Η Ακολουθία του Εσπερινού: Ανάλυση και Θεολογική Ερμηνεία»';
/** Τα καθίσματα: γιατί λέγονται έτσι. */
const KATHISMATA = 'agiospatrokosmas.gr, «Ονόματα και είδη των ύμνων»· pemptousia.gr, «Μορφολογικοί τύποι της Υμνογραφίας» (2024)';
/** Γιατί δε γονατίζουμε στη Μεγάλη Είσοδο. */
const PSARIANOS = 'Επίσκ. Διονύσιος Ψαριανός, «Η Θεία Λειτουργία», Αποστολική Διακονία, σ. 281–288';

const and = (...s: string[]) => s.join('· ');

/** Όλες οι ακολουθίες. */
const ALL = ['liturgy', 'vespers', 'orthros', 'compline', 'paraklisi'] as const;
/** Ο σταυρός (Τριαδικές εκφωνήσεις, «Δόξα Πατρί», «Της Παναγίας»): η ίδια σύντομη οδηγία κάθε φορά. */
const CROSS: Tip = { text: 'Κάνουμε το σταυρό μας.', source: STAVROS };
/** Ο σταυρός, με τη φράση όπου γίνεται (χρωματίζεται στο κείμενο). */
const cross = (mark: RegExp): Tip => ({ ...CROSS, mark });

// Οι φράσεις όπου κάνουμε το σταυρό μας (χρωματίζονται στο κείμενο).
const M_TRIAD = /του Πατρός και του Υιού και του Αγίου Πνεύματος|τω Πατρί και τω Υιώ και τω Αγίω Πνεύματι/;
const M_DOXA = /Δόξα Πατρί και Υιώ και Αγίω Πνεύματι/;
const M_TRISAGION = /Άγιος ο Θεός, Άγιος ισχυρός, Άγιος αθάνατος, ελέησον ημάς/;
const M_PANAGIA = /Της Παναγίας, αχράντου[^.]*?Μαρίας/;
const M_START = /Ευλογητός ο Θεός ημών/;

/** Για τους υπότιτλους «Δόξα… Και νυν…» μέσα στα μεταβλητά (π.χ. στα καθίσματα): ο σταυρός, όπως σε κάθε «Δόξα Πατρί». */
export const DOXA_TIP = CROSS;
/** Μέσα στα μεταβλητά (υπότιτλοι και κείμενο): η φράση του σταυρού, «Δόξα…» ή «Δόξα Πατρί και Υιώ και Αγίω Πνεύματι». */
export const DOXA_MARK = /Δόξα Πατρί και Υιώ και Αγίω Πνεύματι|^Δόξα…/;
/**
 * Υπότιτλος που αρχίζει με «Δόξα… Και νυν…» (π.χ. «Δόξα… Και νυν… Σταυροθεοτοκίο»): το «Δόξα… Και νυν…» λέγεται
 * (είναι κείμενο), ο υπόλοιπος είναι τίτλος (το είδος του ύμνου). null αν δεν αρχίζει έτσι.
 */
export function splitDoxaHeading(h: string): { said: string; title: string } | null {
  const m = /^(Δόξα…(?:\s*Και νυν…)?)\s*(.*)$/s.exec(h.trim());
  return m ? { said: m[1] ?? '', title: (m[2] ?? '').replace(/^·\s*/, '') } : null;
}
/** Υπότιτλος που είναι «Δόξα Πατρί» (ολόκληρο ή συντομευμένο «Δόξα…»), όχι «Δόξα σοι…». */
export const isDoxaHeading = (h: string) => /^Δόξα(…| Πατρί)/.test(h.trim());

/** Κυριακή ή περίοδος του Πεντηκοσταρίου (από το Πάσχα ώς την Πεντηκοστή): όχι γονυκλισία (κανών κ΄). */
const noKneeling = (ctx: DayContext) => ctx.isSunday || (ctx.offset >= 0 && ctx.offset <= 49);

/** Οι κανόνες ανά ακολουθία. */
export const TIP_RULES: TipRule[] = [
  // ── Θεία Λειτουργία ──
  {
    service: 'liturgy',
    starts: 'Ευλογημένη η Βασιλεία',
    tip: { text: 'Όρθιοι. Στο «του Πατρός και του Υιού και του Αγίου Πνεύματος» κάνουμε το σταυρό μας.', source: and(ORTHIOI, STAVROS), mark: M_TRIAD },
  },
  {
    service: 'liturgy',
    section: 'eirinika',
    starts: 'Εν ειρήνη του Κυρίου δεηθώμεν',
    tip: { text: 'Από εδώ μπορούμε να καθίσουμε, αν χρειάζεται· κατά προτίμηση στεκόμαστε.', source: ORTHIOI },
  },
  {
    service: 'liturgy',
    section: 'eisodos',
    starts: 'Μικρά Είσοδος',
    tip: { text: 'Όρθιοι· κάνουμε το σταυρό μας καθώς περνά το Ευαγγέλιο. Στα απολυτίκια μπορούμε να καθίσουμε.', source: and(ORTHIOI, STAVROS) },
  },
  {
    service: 'liturgy',
    section: 'trisagio',
    starts: 'Άγιος ο Θεός, Άγιος ισχυρός',
    tip: { text: 'Όρθιοι· κάνουμε το σταυρό μας.', source: and(ORTHIOI, STAVROS), mark: M_TRISAGION },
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
      text: 'Όρθιοι ώς το τέλος της Μεγάλης Εισόδου· κάνουμε το σταυρό μας καθώς περνούν τα Τίμια Δώρα. Δε γονατίζουμε: τα Δώρα δεν έχουν ακόμη καθαγιαστεί.',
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
            text: `Στον καθαγιασμό σκύβουμε βαθιά το σώμα. ${ctx.isSunday ? 'Κυριακή' : 'Περίοδος του Πεντηκοσταρίου'}: δε γονατίζουμε, κατά τους ιερούς κανόνες.`,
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
    tip: { text: 'Όρθιοι ώς την απόλυση. Όσοι κοινωνούν κάνουν το σταυρό τους πριν και μετά τη Θεία Κοινωνία.', source: and(ORTHIOI, STAVROS) },
  },
  {
    service: 'liturgy',
    starts: 'Απόλυση',
    byLabel: true,
    tip: { text: 'Στην απόλυση κάνουμε το σταυρό μας. Όταν παίρνουμε το αντίδωρο και φιλάμε το χέρι του ιερέα, δεν κάνουμε σταυρό.', source: STAVROS },
  },

  // ── Εσπερινός: στάση ──
  {
    service: 'vespers',
    starts: 'Ευλογητός ο Θεός ημών',
    tip: { text: 'Όρθιοι ώς το τέλος του Προοιμιακού· στην αρχή κάνουμε το σταυρό μας.', source: and(ORTHIOI_AKOL, STAVROS), mark: M_START },
  },
  {
    service: 'vespers',
    starts: 'Κύριε, εκέκραξα προς σε',
    tip: {
      text: 'Όρθιοι ώς το τέλος του θυμιάματος. Όταν μας θυμιάζει ο ιερέας, σκύβουμε το κεφάλι αντί για σταυρό.',
      source: and(ORTHIOI_AKOL, KOUG_SYMVOLI, STAVROS),
    },
  },
  {
    service: 'vespers',
    section: 'eisodos',
    starts: 'Φως ιλαρόν',
    tip: { text: 'Όρθιοι στην Είσοδο, στο «Φως ιλαρόν», στο Προκείμενο και στο «Καταξίωσον, Κύριε».', source: and(ORTHIOI_AKOL, LOUKAKIS) },
  },
  {
    service: 'vespers',
    starts: 'Τας κεφαλάς ημών τω Κυρίω κλίνωμεν',
    tip: { text: 'Όρθιοι, με σκυμμένο το κεφάλι.', source: and(ORTHIOI_AKOL, LOUKAKIS) },
  },
  {
    service: 'vespers',
    starts: 'Νυν απολύεις τον δούλόν σου',
    tip: { text: 'Όρθιοι ώς το τέλος του Εσπερινού· κάνουμε το σταυρό μας.', source: and(ORTHIOI_AKOL, STAVROS), mark: /Νυν απολύεις/ },
  },

  // ── Όρθρος: στάση ──
  {
    service: 'orthros',
    starts: 'Ευλογητός ο Θεός ημών',
    tip: { text: 'Όρθιοι ώς το τέλος του Εξάψαλμου· στην αρχή κάνουμε το σταυρό μας.', source: and(ORTHIOI_AKOL, KOUG_SYMVOLI, STAVROS), mark: M_START },
  },
  {
    service: 'orthros',
    starts: 'Θεός Κύριος, και επέφανεν ημίν',
    tip: { text: 'Όρθιοι ώς το τέλος των απολυτικίων.', source: ORTHIOI_AKOL },
  },
  {
    service: 'orthros',
    section: 'stichologia',
    starts: 'Στιχολογία',
    byLabel: true,
    tip: { text: 'Στη στιχολογία και στα καθίσματα μπορούμε να καθίσουμε· από αυτό πήραν το όνομά τους τα καθίσματα.', source: KATHISMATA },
  },
  {
    service: 'orthros',
    starts: 'Σοφία· ορθοί· ακούσωμεν του αγίου Ευαγγελίου',
    tip: { text: 'Μετά την ανάγνωση προσκυνούμε το Ευαγγέλιο.', source: and(FOUNTOULIS, KOUG_SYMVOLI) },
  },
  {
    service: 'orthros',
    starts: 'Την τιμιωτέραν των Χερουβείμ',
    every: true,
    tip: { text: 'Όρθιοι· κάνουμε το σταυρό μας, καλύτερα στο «την όντως Θεοτόκον».', source: and(ORTHIOI_AKOL, KOUG_SYMVOLI, STAVROS), mark: /την όντως Θεοτόκον/ },
  },
  {
    service: 'orthros',
    section: 'doxologia',
    starts: 'Δόξα σοι τω δείξαντι το φως',
    tip: { text: 'Όρθιοι από τη Δοξολογία ώς το τέλος του Όρθρου.', source: ORTHIOI_AKOL },
  },
  {
    service: 'orthros',
    starts: 'Τας κεφαλάς ημών τω Κυρίω κλίνωμεν',
    tip: { text: 'Σκύβουμε το κεφάλι, σε σιωπή.', source: SYMPOSIO_ORTHROS },
  },

  // ── Παράκληση ──
  {
    service: 'paraklisi',
    starts: 'Πάντων προστατεύεις, Αγαθή',
    tip: { text: 'Κάνουμε μεγάλη μετάνοια με το σταυρό μας.', source: KOUG_SYMVOLI },
  },

  // ── Εσπερινός, Όρθρος, Απόδειπνο, Παράκληση (σταυρός: Κουγιουμτζόγλου) ──
  ...(['compline', 'paraklisi'] as const).map(
    (service): TipRule => ({ service, starts: 'Ευλογητός ο Θεός ημών', tip: { text: 'Στην αρχή της ακολουθίας κάνουμε το σταυρό μας.', source: STAVROS, mark: M_START } }),
  ),
  // Επαναλαμβανόμενα: η ίδια σύντομη οδηγία σε κάθε εμφάνιση (όχι στον Εξάψαλμο, όπου δεν κάνουμε σταυρό).
  ...ALL.map((service): TipRule => ({ service, re: /^Δόξα Πατρί και Υιώ/, every: true, skip: ['exapsalmos'], tip: cross(M_DOXA) })),
  // (Στην Παράκληση το «Δόξα…» είναι συντομογραφία· όχι το «Δόξα σοι, Κύριε».)
  { service: 'paraklisi', re: /^Δόξα…/, every: true, tip: cross(/Δόξα…/) },
  // Τριαδικές εκφωνήσεις («…του Πατρός και του Υιού και του Αγίου Πνεύματος», «…τω Πατρί και τω Υιώ και τω Αγίω Πνεύματι»).
  ...ALL.map(
    (service): TipRule => ({
      service,
      re: /του Πατρός και του Υιού και του Αγίου Πνεύματος|τω Πατρί και τω Υιώ και τω Αγίω Πνεύματι/,
      every: true,
      skip: ['exapsalmos'],
      tip: cross(M_TRIAD),
    }),
  ),
  ...ALL.map((service): TipRule => ({ service, starts: 'Της Παναγίας, αχράντου', every: true, tip: cross(M_PANAGIA) })),
  ...ALL.map((service): TipRule => ({ service, starts: 'Άγιος ο Θεός, Άγιος ισχυρός', every: true, tip: cross(M_TRISAGION) })),
  ...(['vespers', 'compline'] as const).map(
    (service): TipRule => ({
      service,
      starts: 'Δεύτε προσκυνήσωμεν',
      every: true,
      tip: { text: 'Κάνουμε το σταυρό μας και μια μικρή μετάνοια.', source: STAVROS, mark: /Δεύτε προσκυνήσωμεν/ },
    }),
  ),
  {
    service: 'orthros',
    section: 'exapsalmos',
    starts: 'Δόξα εν υψίστοις Θεώ',
    tip: {
      text: 'Στον Εξάψαλμο δεν κάνουμε το σταυρό μας (ούτε στο «Δόξα… Και νυν… Αλληλούια» στη μέση), μόνο στην αρχή και στο τέλος του· τον παρακολουθούμε σε σιωπή.',
      source: STAVROS,
    },
  },
  ...(['vespers', 'orthros'] as const).map(
    (service): TipRule => ({ service, starts: 'Απόλυση', byLabel: true, tip: { text: 'Στην απόλυση κάνουμε το σταυρό μας.', source: STAVROS } }),
  ),
  { service: 'compline', starts: 'Απόλυση', byLabel: true, tip: { text: 'Στην απόλυση κάνουμε το σταυρό μας.', source: STAVROS } },
  { service: 'paraklisi', section: 'p13', starts: 'Δι᾽ ευχών των Αγίων Πατέρων', tip: { text: 'Στην απόλυση κάνουμε το σταυρό μας.', source: STAVROS } },
];

/** Κανονικοποίηση για σύγκριση: χωρίς τόνους, πεζά, χωρίς στίξη και διπλά κενά. */
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * Το κομμάτι συνεχίζει τον ίδιο ομιλητή με το προηγούμενο (ίδιος ρόλος, χωρίς οδηγία ανάμεσα): το σήμα του ρόλου
 * εννοείται και δεν επαναλαμβάνεται.
 */
export const sameSpeaker = (prev: Block | undefined, b: Block) =>
  (b.kind === 'text' || b.kind === 'var') && !!b.role && !b.tip && (prev?.kind === 'text' || prev?.kind === 'var') && prev.role === b.role;

/** Η κανονικοποιημένη αρχή κάθε κανόνα, μία φορά. */
const startsCache = new WeakMap<TipRule, string>();
const normStarts = (r: TipRule) => {
  let s = startsCache.get(r);
  if (s === undefined) startsCache.set(r, (s = norm(r.starts ?? '')));
  return s;
};

const textOf = (b: Block) => (b.kind === 'var' ? (b.text ?? '') : b.text);

/**
 * Προσθέτει τις οδηγίες στα κείμενα της ακολουθίας (νέα αντικείμενα: τα σταθερά κείμενα μοιράζονται μεταξύ ημερών).
 * Σε κάθε κείμενο μπαίνει η οδηγία του πρώτου κανόνα (με τη σειρά της λίστας) που ταιριάζει.
 */
export function applyTips(service: Service, ctx: DayContext, rules: TipRule[] = TIP_RULES): Service {
  const mine = rules.filter((r) => r.service === service.id);
  if (!mine.length) return service;
  const used = new Set<TipRule>();
  const sections = service.sections.map((sec) => ({
    ...sec,
    blocks: sec.blocks.map((b) => {
      const raw = textOf(b);
      // Κανονικοποίηση μόνο όταν χρειαστεί (μια ακολουθία έχει εκατοντάδες κείμενα): πρώτα τα δύο πρώτα γράμματα.
      let head: string | undefined;
      let t: string | undefined;
      const rule = mine.find((r) => {
        if (!r.every && used.has(r)) return false;
        if (r.section && r.section !== sec.id) return false;
        if (r.skip?.includes(sec.id)) return false;
        if (r.byLabel) return b.kind === 'var' && norm(b.label).startsWith(normStarts(r));
        if (r.re) return r.re.test(raw);
        const st = normStarts(r);
        if (!st || !raw) return false;
        head ??= norm(raw.slice(0, 6)).slice(0, 2);
        if (head !== st.slice(0, 2)) return false;
        t ??= norm(raw.slice(0, 240));
        return t.startsWith(st);
      });
      if (!rule) return b;
      const tip = typeof rule.tip === 'function' ? rule.tip(ctx) : rule.tip;
      if (!tip) return b;
      used.add(rule);
      return { ...b, tip };
    }),
  }));
  return { ...service, sections };
}
