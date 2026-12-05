import type { Ref } from '../data/types';

export function refText(r: Ref): string {
  return [r.book, ...r.path].filter(Boolean).join(' · ');
}

/** Αντικατάσταση του {BISHOP} με το όνομα από τις ρυθμίσεις. */
/** Τα μέρη των δεήσεων που ορίζει ο χρήστης: ο επίσκοπος και (στη δέηση για το έθνος) η προσθήκη για τον στρατό. */
/** Ο τόπος της δέησης («Υπέρ της πόλεως ταύτης», «εν τη πόλει ταύτη»), όπως στο Ιερατικόν: πόλις, κώμη, νήσος ή μονή. */
export type Place = 'city' | 'village' | 'island' | 'monastery';
export const PLACE: Record<Place, { label: string; gen: string; dat: string; acc: string }> = {
  city: { label: 'Πόλη', gen: 'της πόλεως ταύτης', dat: 'τη πόλει ταύτη', acc: 'την πόλιν ταύτην' },
  village: { label: 'Κώμη (χωριό)', gen: 'της κώμης ταύτης', dat: 'τη κώμη ταύτη', acc: 'την κώμην ταύτην' },
  island: { label: 'Νήσος', gen: 'της νήσου ταύτης', dat: 'τη νήσω ταύτη', acc: 'την νήσον ταύτην' },
  monastery: { label: 'Μονή', gen: 'της αγίας μονής ταύτης', dat: 'τη αγία μονή ταύτη', acc: 'την αγίαν μονήν ταύτην' },
};

export function substitute(text: string, bishop: string, armedForces = '', place: Place = 'city'): string {
  const p = PLACE[place];
  return text
    .split('{BISHOP}').join(bishop)
    .split('{ARMED_FORCES}').join(armedForces)
    .split('{PLACE_GEN}').join(p.gen)
    .split('{PLACE_DAT}').join(p.dat)
    .split('{PLACE_ACC}').join(p.acc)
    // Οι κτίτορες: «της αγίας Εκκλησίας (ή της αγίας μονής) ταύτης».
    .split('{FOUNDED}').join(place === 'monastery' ? 'της αγίας μονής ταύτης' : 'της αγίας Εκκλησίας ταύτης');
}

/** Οι πρώτες λέξεις ενός κειμένου (για τη Λειτουργία ελέγχου). */
export function firstWords(text: string, n = 6): string {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  return words.slice(0, n).join(' ') + (words.length > n ? '…' : '');
}

export async function copyText(s: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(s);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = s;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${m} μ.` : `${(m / 1000).toFixed(1).replace('.', ',')} χλμ.`;
}
