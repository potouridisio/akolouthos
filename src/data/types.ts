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
  /**
   * Κλειστό στην εφαρμογή: ό,τι λέγεται ή παραλείπεται ανάλογα με τον ψάλτη (π.χ. οι στίχοι πριν από τα στιχηρά). Τα
   * διαδοχικά κείμενα με το ίδιο `fold` φαίνονται ως μία γραμμή («18 στίχοι») που ανοίγει. Στο PDF τυπώνονται όλα.
   */
  fold?: string;
  /** Ο ήχος στον οποίο ψάλλεται (π.χ. το «Δόξα» πριν από Δοξαστικό: «Ήχος πλ. β΄»). */
  tone?: string;
}

/** Τυπική διάταξη (κόκκινη, πλάγια). */
export interface RubricBlock {
  kind: 'rubric';
  text: string;
  /**
   * Κλειστό στην εφαρμογή: ό,τι λέγεται ή παραλείπεται ανάλογα με τον ψάλτη (π.χ. οι στίχοι πριν από τα στιχηρά). Τα
   * διαδοχικά κείμενα με το ίδιο `fold` φαίνονται ως μία γραμμή («18 στίχοι») που ανοίγει. Στο PDF τυπώνονται όλα.
   */
  fold?: string;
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
  /** Κλειστό στην εφαρμογή (π.χ. το «Μακάριος ανήρ», που σπάνια διαβάζεται στις ενορίες), όπως στο TextBlock. */
  fold?: string;
  /** Μικρή σημείωση (π.χ. «αν υπάρχει»). */
  note?: string;
  /** Θέση του απολυτικίου του Ναού χωρίς επιλεγμένο ναό: δείχνει επιλογή ναού. */
  needsChurch?: boolean;
  /** Οδηγία για τους πιστούς, πριν από το κείμενο. */
  tip?: Tip;
}

/**
 * Επιλογή μέσα στη ροή της ακολουθίας (καρτέλες): ό,τι ακολουθεί εξαρτάται από αυτήν (π.χ. «Με αρτοκλασία» ή «Χωρίς
 * αρτοκλασία», το απολυτίκιο του ενός ή του άλλου Αγίου). Η ακολουθία ξαναχτίζεται με την επιλογή· φαίνεται μόνο το ένα από τα δύο.
 */
export interface ChoiceBlock {
  kind: 'choice';
  name: 'artoklasia' | 'apolytikion';
  options: { value: string; label: string }[];
  value: string;
  /** Η ετικέτα της επιλεγμένης καρτέλας (για αναζήτηση και έλεγχο· δεν φαίνεται ως κείμενο). */
  text: string;
  fold?: string;
  tip?: Tip;
}

export type Block = TextBlock | RubricBlock | VariableBlock | ChoiceBlock;

export interface Section {
  id: string;
  title: string;
  blocks: Block[];
}

export type ServiceId = 'matins' | 'hours' | 'liturgy' | 'vespers' | 'compline' | 'paraklesis';

export interface Service {
  id: ServiceId;
  title: string;
  /** Το βιβλίο των σταθερών μερών («Ωρολόγιο», «Ιερατικόν»). */
  fixedBook: string;
  sections: Section[];
  notes: string[];
  /** Όταν η ακολουθία έχει παραλλαγές (π.χ. του Μηναίου και πανηγυρική): οι επιλογές και η τρέχουσα. */
  variants?: { value: ServiceVariant; label: string }[];
  variant?: ServiceVariant;
}

/**
 * Παραλλαγή της ακολουθίας: του Μηναίου (για όλους τους Ναούς) ή η πανηγυρική (όπου πανηγυρίζει ο Άγιος). Στα απολυτίκια
 * και `common`: τρίτη καρτέλα, το κοινό του Μηναίου, όταν η δεύτερη είναι άλλου Αγίου της ημέρας.
 */
export type ServiceVariant = 'menaion' | 'panegyric' | 'common';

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
  /** Ειδικό κοινωνικό. */
  communionHymn?: string;
  /** Αντί του «Άξιόν εστιν» (εορτή και μεθέορτα). */
  megalynarion?: string;
  /** Ειδική αρχή απόλυσης (Δεσποτικές): «Ο εν σπηλαίω γεννηθείς…». */
  dismissalStart?: string;
  /** Αντικατάσταση του Τρισαγίου στη Λειτουργία. */
  trisagion?: 'baptized' | 'cross';
  /** Απόδοση: «MM-DD» για τις ακίνητες, ή αριθμός ημερών μεθεόρτων για τις κινητές. */
  apodosis?: string | number;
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
  /** Απόσταση σε μέτρα (μόνο για αποτελέσματα αναζήτησης). */
  distance?: number;
}
