import type { Tip } from '../data/types';
import { IconTip } from './kit';

/**
 * Οδηγία για τους πιστούς (όρθιοι, σταυρός, υπόκλιση…): κείμενο στο κέντρο με εικονίδιο λάμπας (συμβουλή), όρθια (όχι πλάγια)
 * γράμματα σε ανοιχτό petrol, με κενό πάνω-κάτω· ξεχωρίζει από τις τυπικές διατάξεις (πλάγια, σε πλαίσιο) και από τον
 * διάλογο. Το εικονίδιο μέσα στο κείμενο (δίπλα στην πρώτη λέξη)· οι πολλές σειρές ισορροπούν (text-balance).
 * Η πηγή μένει μόνο στα δεδομένα.
 */
export function TipLine({ tip, className = 'my-6' }: { tip: Tip; className?: string }) {
  return (
    // (span ως block: μπαίνει και μέσα σε παράγραφο, π.χ. κάτω από υπότιτλο «Δόξα…» ενός μεταβλητού.)
    <span data-part="tip" className={`mx-auto block max-w-sm text-balance text-center text-sm font-medium leading-6 text-role-d ${className}`}>
      <IconTip className="mr-1 inline-block size-4 align-[-3px]" aria-hidden="true" />
      {tip.text}
    </span>
  );
}
