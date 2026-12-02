import type { Tip } from '../data/types';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { IconTip } from './kit';

/**
 * Οδηγία για τους πιστούς (όρθιοι, σταυρός, υπόκλιση…): πλαίσιο (Alert του shadcn) στο κέντρο της στήλης, με το
 * περίγραμμα των μεταβλητών, κείμενο στοιχισμένο αριστερά και τη λάμπα δίπλα στην πρώτη γραμμή. Ανοιχτό petrol.
 * Όχι «alert» για τους αναγνώστες οθόνης: είναι σημείωση. Η πηγή μένει μόνο στα δεδομένα.
 */
export function TipLine({ tip, className = '' }: { tip: Tip; className?: string }) {
  return (
    <Alert
      role="note"
      data-part="tip"
      className={`mx-auto mb-2 mt-6 w-fit max-w-md border-gold-line px-4 py-2 text-role-d [&>svg]:translate-y-1 ${className}`}
    >
      <IconTip />
      <AlertDescription className="text-sm font-medium leading-6 text-role-d">{tip.text}</AlertDescription>
    </Alert>
  );
}
