import type { ComponentType, ReactNode } from 'react';
import type { Tip } from '../data/types';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { IconTip } from './kit';

/**
 * Σημείωση μέσα στην ακολουθία: πλαίσιο (Alert του shadcn) στο κέντρο της στήλης, με το περίγραμμα των μεταβλητών, κείμενο
 * στοιχισμένο αριστερά και το εικονίδιο δίπλα στην πρώτη γραμμή. Όχι «alert» για τους αναγνώστες οθόνης: είναι σημείωση.
 */
export function NoteBox({ icon: Icon, part, children, className = '' }: { icon: ComponentType; part: string; children: ReactNode; className?: string }) {
  return (
    <Alert
      role="note"
      data-part={part}
      className={`mx-auto mb-2 mt-6 w-fit max-w-md border-gold-line px-4 py-2 text-role-d [&>svg]:translate-y-1 ${className}`}
    >
      <Icon />
      <AlertDescription className="text-sm font-medium leading-6 text-role-d">{children}</AlertDescription>
    </Alert>
  );
}

/** Οδηγία για τους πιστούς (όρθιοι, σταυρός, υπόκλιση…), με τη λάμπα. Η πηγή μένει μόνο στα δεδομένα. */
export function TipLine({ tip, className }: { tip: Tip; className?: string }) {
  return (
    <NoteBox icon={IconTip} part="tip" className={className}>
      {tip.text}
    </NoteBox>
  );
}
