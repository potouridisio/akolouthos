import type { Tip } from '../data/types';
import { IconTip } from './kit';

/**
 * Οδηγία για τους πιστούς (όρθιοι, σταυρός, υπόκλιση…), σαν ακόμη μία γραμμή του διαλόγου: στη στήλη των σημάτων
 * ένα απαλό σήμα με τη λάμπα (όσο και τα σήματα των ρόλων, 24px σε γραμμή 28px), το κείμενο στη στήλη του κειμένου,
 * ανοιχτό petrol, με λίγο περισσότερο κενό από πάνω. Η πηγή μένει μόνο στα δεδομένα.
 */
export function TipLine({ tip, className = '' }: { tip: Tip; className?: string }) {
  return (
    <span data-part="tip" className={`-mx-2 flex gap-4 px-2 pb-2 pt-4 ${className}`}>
      <span className="flex h-7 flex-none items-center" aria-hidden="true">
        <span className="flex size-6 items-center justify-center rounded-md bg-gold-bg text-role-d">
          <IconTip className="size-4" />
        </span>
      </span>
      <span className="min-w-0 flex-1 text-sm font-medium leading-7 text-role-d">{tip.text}</span>
    </span>
  );
}
