import type { Ref } from '../data/types';

export function refText(r: Ref): string {
  return [r.book, ...r.path].filter(Boolean).join(' · ');
}

/**
 * Ο επίσκοπος και ο τόπος στις δεήσεις, με τις επιλογές σε παρένθεση και κενό για το όνομα, όπως στα βιβλία των
 * ενοριών (π.χ. «Υπέρ της πόλεως (Μονής, Κώμης) ταύτης»): ο ιερέας λέει ό,τι ισχύει.
 */
const PARTS: Record<string, string> = {
  '{BISHOP}': 'Αρχιεπισκόπου (Μητροπολίτου, Επισκόπου) ημών (…)',
  '{PLACE_GEN}': 'της πόλεως (Μονής, Κώμης) ταύτης',
  '{PLACE_DAT}': 'τη πόλει (Μονή, Κώμη) ταύτη',
  '{PLACE_ACC}': 'την πόλιν (Μονήν, Κώμην) ταύτην',
  '{FOUNDED}': 'της αγίας Εκκλησίας ταύτης',
  '{ARMED_FORCES}': ', και του κατά ξηράν, θάλασσαν και αέρα φιλοχρίστου ημών στρατού',
};

export function substitute(text: string): string {
  return text.replace(/\{(?:BISHOP|PLACE_GEN|PLACE_DAT|PLACE_ACC|FOUNDED|ARMED_FORCES)\}/g, (m) => PARTS[m]!);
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
