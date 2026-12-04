import type { Church } from './types';

/**
 * Μονές με τους Αγίους που τιμώνται σε αυτές (αφιέρωση, λείψανα, τάφος). Σε ναούς κοντά τους ο ιερέας συχνά μνημονεύει
 * αυτούς τους Αγίους στην απόλυση, μετά τον Άγιο του ναού. Είναι τοπική πρακτική (όχι κανόνας του Ιερατικού), γι' αυτό
 * είναι επιλογή του χρήστη για τον ναό του. Κάθε μονή με πηγή. Νέες μονές μόνο με πηγή.
 */
/** Η τάξη του Αγίου: ορίζει τη σειρά στην απόλυση, όπως τη σειρά του Ιερατικού (Απόστολοι, Μάρτυρες, Όσιοι). */
export type SaintOrder = 'apostle' | 'martyr' | 'venerable';
export const SAINT_ORDER: SaintOrder[] = ['apostle', 'martyr', 'venerable'];

export interface LocalSaint {
  id: string;
  order: SaintOrder;
  /** Έτος κοίμησης/μαρτυρίου (κατά προσέγγιση): η σειρά μέσα στην ίδια τάξη. */
  year: number;
  /** Όπως φαίνεται στην επιλογή. */
  name: string;
  /** Όπως λέγεται στην απόλυση. */
  genitive: string;
}

export interface LocalMonastery {
  id: string;
  name: string;
  place: string;
  lat: number;
  lon: number;
  saints: LocalSaint[];
  sources: string[];
}

const LOCAL_MONASTERIES: LocalMonastery[] = [
  {
    id: 'saint-anastasia-vasilika',
    name: 'Μονή Αγίας Αναστασίας Φαρμακολυτρίας',
    place: 'Βασιλικά',
    // (Θέση: OpenStreetMap, node 300829481.)
    lat: 40.49082,
    lon: 23.20332,
    saints: [
      {
        id: 'anastasia-deliverer-from-potions',
        order: 'martyr',
        year: 304,
        name: 'Αγία Αναστασία η Φαρμακολύτρια',
        genitive: 'της αγίας Μεγαλομάρτυρος Αναστασίας της Φαρμακολυτρίας',
      },
    ],
    sources: ['https://www.allovergreece.com/Best-Sight/5/186/el'],
  },
  {
    id: 'souroti-john-theologian',
    name: 'Μονή Αγίου Ιωάννου Θεολόγου',
    place: 'Σουρωτή',
    // (Θέση: OpenStreetMap / Nominatim, amenity=monastery.)
    lat: 40.47456,
    lon: 23.07141,
    saints: [
      { id: 'arsenius-of-cappadocia', order: 'venerable', year: 1924, name: 'Άγιος Αρσένιος ο Καππαδόκης (λείψανα)', genitive: 'του οσίου πατρός ημών Αρσενίου του Καππαδόκου' },
      { id: 'paisius-the-athonite', order: 'venerable', year: 1994, name: 'Άγιος Παΐσιος ο Αγιορείτης (τάφος)', genitive: 'του οσίου πατρός ημών Παϊσίου του Αγιορείτου' },
      {
        id: 'john-theologian',
        order: 'apostle',
        year: 100,
        name: 'Άγιος Ιωάννης ο Θεολόγος (αφιέρωση)',
        genitive: 'του αγίου ενδόξου Αποστόλου και Ευαγγελιστού Ιωάννου του Θεολόγου',
      },
    ],
    sources: [
      'https://www.wikipedia.org/wiki/Monastery_of_Saint_John_the_Theologian_(Souroti)',
      'https://www.saint.gr/12973/downloadpdf.aspx',
    ],
  },
];

/**
 * Ως πόσο μακριά από τον ναό εμφανίζεται μια μονή στην επιλογή (μέτρα). Δεν υπάρχει γραπτός κανόνας: είναι μόνο όριο
 * εμφάνισης, γενναιόδωρο, αφού κάθε μονή δείχνει την απόστασή της και την επιλογή την κάνει ο χρήστης.
 */
const LOCAL_RADIUS_M = 30_000;

function meters(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const rad = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(rad(bLat - aLat) / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLon - aLon) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** Οι μονές κοντά στον ναό (με απόσταση), οι κοντινότερες πρώτα. Χωρίς θέση ναού: καμία. */
export function monasteriesNear(church: Church | null): (LocalMonastery & { distance: number })[] {
  if (church?.lat === undefined || church.lon === undefined) return [];
  return LOCAL_MONASTERIES.map((m) => ({ ...m, distance: meters(church.lat!, church.lon!, m.lat, m.lon) }))
    .filter((m) => m.distance <= LOCAL_RADIUS_M)
    .sort((a, b) => a.distance - b.distance);
}

/**
 * Οι γενικές των Αγίων που επέλεξε ο χρήστης για τον ναό του (μόνο από τις κοντινές μονές), με τη σειρά της απόλυσης:
 * κατά τάξη, όπως απαριθμεί το Ιερατικό (Απόστολοι, Μάρτυρες, Όσιοι), και μέσα στην ίδια τάξη κατά χρονολογία.
 */
export function localSaintGenitives(church: Church | null): string[] {
  const chosen = new Set(church?.saints ?? []);
  if (!chosen.size) return [];
  return monasteriesNear(church)
    .flatMap((m) => m.saints.filter((s) => chosen.has(s.id)))
    .sort((a, b) => SAINT_ORDER.indexOf(a.order) - SAINT_ORDER.indexOf(b.order) || a.year - b.year)
    .map((s) => s.genitive);
}
