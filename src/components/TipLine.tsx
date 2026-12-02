import type { Tip } from '../data/types';
import { IconTip } from './kit';

/**
 * Οδηγία για τους πιστούς (όρθιοι, σταυρός, υπόκλιση…): μπλοκ στο κέντρο της στήλης, με το κείμενο στοιχισμένο αριστερά
 * (όλες οι γραμμές στο ίδιο σημείο) και τη λάμπα μόνο δίπλα στην πρώτη γραμμή. Ανοιχτό petrol, λίγο περισσότερο κενό
 * από πάνω. Η πηγή μένει μόνο στα δεδομένα.
 */
export function TipLine({ tip, className = '' }: { tip: Tip; className?: string }) {
  return (
    <span data-part="tip" className={`mx-auto flex w-fit max-w-md gap-2 pb-2 pt-4 text-sm font-medium leading-7 text-role-d ${className}`}>
      <span className="flex h-7 flex-none items-center" aria-hidden="true">
        <IconTip className="size-4" />
      </span>
      <span className="min-w-0">{tip.text}</span>
    </span>
  );
}
