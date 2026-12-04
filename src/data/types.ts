/**
 * Αυστηροί τύποι για το περιεχόμενο των ακολουθιών.
 * Όλα τα κείμενα είναι σε μονοτονικό.
 */

/** Ετικέτα ρόλου: Ιερεύς, Διάκονος, Χορός, Αναγνώστης, Στίχος, Λαός. */
export type Role = 'I' | 'D' | 'X' | 'An' | 'St' | 'L';

export const ROLE_LABELS: Record<Role, string> = {
  I: 'Ι.',
  D: 'Δ.',
  X: 'Χ.',
  An: 'Αν.',
  St: 'Στίχ.',
  L: 'Λ.',
};

/** Παραπομπή σε βιβλίο: «Μηναίο Νοεμβρίου · 30 Νοεμβρίου · Εσπερινός · Ψαλμοί 140, 141». */
export interface Ref {
  book: string;
  path: string[];
}

/** Οδηγία για τους πιστούς (όρθιοι, σταυρός, υπόκλιση…), πάντα με γραπτή πηγή. */
export interface Tip {
  text: string;
  /** Από πού προέρχεται («Α΄ Οικουμενική Σύνοδος, κανών κ΄»). */
  source: string;
  /** Η φράση του κειμένου όπου γίνεται (π.χ. ο σταυρός στο «Δόξα Πατρί…»): χρωματίζεται με το χρώμα της οδηγίας. */
  mark?: RegExp;
}

/** Σταθερό κείμενο (Ωρολόγιο, Ιερατικόν). */
export interface TextBlock {
  kind: 'text';
  text: string;
  role?: Role;
  /** Οδηγία για τους πιστούς, πριν από το κείμενο. */
  tip?: Tip;
}

/** Τυπική διάταξη (κόκκινη, πλάγια). */
export interface RubricBlock {
  kind: 'rubric';
  text: string;
  /** Οδηγία για τους πιστούς, πριν από την τυπική διάταξη. */
  tip?: Tip;
}

/** Μεταβλητό μέρος: εμφανίζεται σε χρυσό πλαίσιο, πάντα με παραπομπή. */
export interface VariableBlock {
  kind: 'var';
  /** π.χ. «Απολυτίκιο του Αγίου» */
  label: string;
  ref: Ref;
  /** Ήχος, όπου έχει νόημα (π.χ. «Ήχος δ΄»). */
  tone?: string;
  /** Το κείμενο, αν υπάρχει στη βάση. Αλλιώς φαίνεται μόνο η παραπομπή. */
  text?: string;
  role?: Role;
  /** Μικρή σημείωση (π.χ. «αν υπάρχει»). */
  note?: string;
  /** Θέση του απολυτικίου του Ναού χωρίς επιλεγμένο ναό: δείχνει επιλογή ναού. */
  needsChurch?: boolean;
  /** Οδηγία για τους πιστούς, πριν από το κείμενο. */
  tip?: Tip;
}

export type Block = TextBlock | RubricBlock | VariableBlock;

export interface Section {
  id: string;
  title: string;
  blocks: Block[];
  /** Ενότητα που κρύβεται εκ προεπιλογής (π.χ. Βασιλικοί ψαλμοί). */
  optional?: boolean;
}

export type ServiceId = 'orthros' | 'liturgy' | 'vespers' | 'compline' | 'paraklisi';

export interface Service {
  id: ServiceId;
  title: string;
  /** Το βιβλίο των σταθερών μερών («Ωρολόγιο», «Ιερατικόν»). */
  fixedBook: string;
  sections: Section[];
  notes: string[];
}

/** Ύμνος με ήχο. Το κείμενο λείπει όταν δεν είναι βέβαιο. */
export interface Hymn {
  tone?: number;
  text?: string;
}

/** Βαθμίδα εορτής, από τη μεγαλύτερη στη μικρότερη. */
export type FeastRank =
  | 'despotic' // Δεσποτική
  | 'theometoric' // Θεομητορική
  | 'great' // Μεγάλη (Πρόδρομος, Απόστολοι, κινητές Κυριακές)
  | 'vigil' // Αγρυπνία / ολονύκτιος
  | 'polyeleos' // Πολυέλεος
  | 'doxology' // Μεγάλη Δοξολογία
  | 'simple'; // Απλή μνήμη

export type SaintCategory =
  | 'lord'
  | 'theotokos'
  | 'cross'
  | 'angels'
  | 'forerunner'
  | 'prophet'
  | 'apostle'
  | 'martyr'
  | 'female-martyr'
  | 'hierarch'
  | 'monastic'
  | 'unmercenary'
  | 'equal'
  | 'righteous'
  | 'fathers'
  | 'saints'
  | 'other';

export interface Readings {
  /** Αναγνώσματα Εσπερινού (π.χ. «Ησ. 11:1-10»). */
  vespers?: string[];
  /** Ευαγγέλιο Όρθρου. */
  orthrosGospel?: string;
  /** Απόστολος Λειτουργίας. */
  apostle?: string;
  /** Ευαγγέλιο Λειτουργίας. */
  gospel?: string;
}

export interface Prokeimenon {
  tone?: number;
  text: string;
  verse?: string;
}

export interface Feast {
  /** Μοναδικό αναγνωριστικό, π.χ. «11-30-andreas» ή «m-pentecost». */
  id: string;
  /** Όνομα για την κεφαλίδα. */
  name: string;
  /** Γενική για την απόλυση («του αγίου ενδόξου Αποστόλου Ανδρέου του Πρωτοκλήτου»). */
  genitive: string;
  rank: FeastRank;
  category: SaintCategory;
  /** Λέξεις-κλειδιά (ρίζες) για αναγνώριση ναού. Κάθε στοιχείο: όλες οι ρίζες πρέπει να υπάρχουν. */
  keywords?: string[][];
  apolytikion?: Hymn;
  /**
   * Τα απολυτίκια των άλλων Αγίων της ημέρας (μετά του κυρίου), όπου οι ενορίες ψάλλουν άλλα από όσα τυπώνει το Μηναίο
   * μας (π.χ. 4 Δεκ. «Ορθοδοξίας οδηγέ» για τον Δαμασκηνό). Κενό: κανένα άλλο.
   */
  moreApolytikia?: (Hymn & { label: string })[];
  kontakion?: Hymn;
  readings?: Readings;
  /** Προκείμενο Αποστόλου (Λειτουργία). */
  prokeimenon?: Prokeimenon;
  /** Ειδικό κοινωνικό. */
  koinonikon?: string;
  /** Αντί του «Άξιόν εστιν» (εορτή και μεθέορτα). */
  megalynarion?: string;
  /** Ειδική αρχή απόλυσης (Δεσποτικές): «Ο εν σπηλαίω γεννηθείς…». */
  dismissalStart?: string;
  /** Αντικατάσταση του Τρισαγίου στη Λειτουργία. */
  trisagion?: 'baptized' | 'cross';
  /** Απόδοση: «MM-DD» για τις ακίνητες, ή αριθμός ημερών μεθεόρτων για τις κινητές. */
  apodosis?: string | number;
  /** Ψάλλεται Μεγάλη Δοξολογία ακόμη και αν η βαθμίδα δεν το δηλώνει. */
  doxology?: boolean;
  /** Ελεύθερη σημείωση τυπικού. */
  note?: string;
}

/** Ναός. */
export interface Church {
  id: string;
  name: string;
  city?: string;
  /** Συνοικία ή χωριό μέσα στην πόλη (π.χ. «Καλαμαριά»), για να ξεχωρίζουν ναοί με το ίδιο όνομα. */
  area?: string;
  lat?: number;
  lon?: number;
  /** Αναγνωριστικό εορτής (Feast.id). */
  feastId?: string;
  /** Δεύτερος Άγιος του ναού (ναοί με δύο Αγίους), Feast.id: απολυτίκιο μετά του Ναού και μνημόνευση στην απόλυση. */
  feastId2?: string;
  custom?: boolean;
  /** Άγιοι κοντινών μονών που μνημονεύονται στην απόλυση σε αυτόν τον ναό (LocalSaint.id). */
  saints?: string[];
  /** Απόσταση σε μέτρα (μόνο για αποτελέσματα αναζήτησης). */
  distance?: number;
}
