import type { Ref } from '../data/types';

/** Ετικέτα για την εμφάνιση: κόμμα αντί για τον διαχωριστή « · » (η άνω τελεία γράφεται μόνο στα λειτουργικά κείμενα). */
export const plainLabel = (s: string) => s.replace(/\s*[\u00B7\u0387]\s*/g, ', ');

export function refText(r: Ref): string {
  return plainLabel([r.book, ...r.path].filter(Boolean).join(', '));
}

/**
 * Ο επίσκοπος και ο τόπος στις δεήσεις, με τις επιλογές σε παρένθεση και κενό για το όνομα, όπως στα βιβλία των
 * ενοριών (π.χ. «Υπέρ της πόλεως (Μονής, Κώμης) ταύτης»): ο ιερέας λέει ό,τι ισχύει.
 */
const PARTS: Record<string, string> = {
  '{BISHOP}': 'Ἀρχιεπισκόπου (Μητροπολίτου, Ἐπισκόπου) ἡμῶν (…)',
  '{PLACE_GEN}': 'τῆς πόλεως (Μονῆς, Κώμης) ταύτης',
  '{PLACE_DAT}': 'τῇ πόλει (Μονῇ, Κώμῃ) ταύτῃ',
  '{PLACE_ACC}': 'τὴν πόλιν (Μονήν, Κώμην) ταύτην',
  '{FOUNDED}': 'τῆς ἁγίας Ἐκκλησίας ταύτης',
  '{ARMED_FORCES}': ', καὶ τοῦ κατὰ ξηράν, θάλασσαν καὶ ἀέρα φιλοχρίστου ἡμῶν στρατοῦ',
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
