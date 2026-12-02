import type { Ref } from '../data/types';

export function refText(r: Ref): string {
  return [r.book, ...r.path].join(' · ');
}

/** Αντικατάσταση του {EPISKOPOS} με το όνομα από τις ρυθμίσεις. */
/** Τα μέρη των δεήσεων που ορίζει ο χρήστης: ο επίσκοπος και (στη δέηση για το έθνος) η προσθήκη για τον στρατό. */
export function substitute(text: string, episkopos: string, stratos = ''): string {
  return text.split('{EPISKOPOS}').join(episkopos).split('{STRATOS}').join(stratos);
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

export function formatTime(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${m} μ.` : `${(m / 1000).toFixed(1).replace('.', ',')} χλμ.`;
}
