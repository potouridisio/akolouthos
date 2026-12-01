import type { Tip } from '../data/types';

/**
 * Οδηγία για τους πιστούς (όρθιοι, σταυρός, υπόκλιση…): σκέτο κείμενο στο κέντρο, όρθια (όχι πλάγια) γράμματα
 * σε ανοιχτό petrol, με κενό πάνω-κάτω· ξεχωρίζει από τις τυπικές διατάξεις (πλάγια, σε πλαίσιο) και από τον διάλογο.
 * Οι πολλές σειρές ισορροπούν (text-balance). Η πηγή μένει μόνο στα δεδομένα.
 */
export function TipLine({ tip }: { tip: Tip }) {
  return (
    <p data-part="tip" className="mx-auto my-6 max-w-sm text-balance text-center text-sm font-medium leading-6 text-role-d">
      {tip.text}
    </p>
  );
}
