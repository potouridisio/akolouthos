import type { Tip } from '../data/types';
import { IconTip } from './kit';

/**
 * Οδηγία για τους πιστούς (όρθιοι, σταυρός, υπόκλιση…).
 * Δικό της στυλ: κεντραρισμένο, όρθια (όχι πλάγια) γράμματα σε ανοιχτό petrol (role-d), χωρίς πλαίσιο, με κενό 24px πάνω-κάτω·
 * ξεχωρίζει από τις τυπικές διατάξεις (πλάγια, σε πλαίσιο) και από τον διάλογο. Το εικονίδιο μέσα στο κείμενο,
 * ώστε σε δύο γραμμές να μένει δίπλα στην πρώτη λέξη· οι γραμμές ισορροπούν (text-balance). Η πηγή μένει μόνο στα δεδομένα.
 */
export function TipLine({ tip }: { tip: Tip }) {
  return (
    <p data-part="tip" className="mx-auto my-6 max-w-md text-balance text-center text-sm font-medium leading-6 text-role-d">
      <IconTip className="mr-2 inline-block size-4 align-[-3px]" aria-hidden="true" />
      {tip.text}
    </p>
  );
}
