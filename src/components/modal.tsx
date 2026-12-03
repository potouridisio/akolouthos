import type { ReactNode } from 'react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { DIALOG_TITLE, IconButton, IconClose } from './kit';

interface Props {
  /** Ανοιχτό ή κλειστό: το παράθυρο μένει στη σελίδα, ώστε το Radix να παίζει την κίνηση και στο άνοιγμα και στο κλείσιμο. */
  open?: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Πλάτος σε μεγάλη οθόνη: «narrow» για σύντομες φόρμες (Ρυθμίσεις). */
  size?: 'wide' | 'narrow';
}

/** Παράθυρο shadcn/ui (Radix Dialog): φύλλο από κάτω στο κινητό, κεντραρισμένο σε μεγάλη οθόνη. */
export function Modal({ open = true, title, onClose, children, size = 'wide' }: Props) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        // Εστίαση στο ίδιο το παράθυρο (όχι στο «Κλείσιμο», που θα άνοιγε το tooltip του).
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement | null)?.focus();
        }}
        // Ούτε στο κλείσιμο: η επιστροφή εστίασης στο κουμπί που το άνοιξε θα άνοιγε το tooltip του.
        onCloseAutoFocus={(e) => e.preventDefault()}
        className={`${size === 'narrow' ? 'sm:max-w-lg' : 'sm:max-w-2xl'} bottom-0 left-0 top-auto flex max-h-[calc(100dvh-2rem)] max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-b-none rounded-t-2xl bg-background p-0 pb-safe sm:pb-0 max-sm:data-[state=closed]:zoom-out-100 max-sm:data-[state=open]:zoom-in-100 data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:max-h-[calc(100dvh-4rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:data-[state=closed]:slide-out-to-bottom-0 sm:data-[state=open]:slide-in-from-bottom-0`}
      >
        <div className="mx-auto mt-2 h-1 w-10 flex-none rounded-full bg-border sm:hidden" />
        <div className="flex flex-none items-center justify-between gap-4 px-4 pb-4 pt-4">
          <DialogTitle className={DIALOG_TITLE}>{title}</DialogTitle>
          <DialogDescription className="sr-only">{title}</DialogDescription>
          <DialogClose asChild>
            <IconButton aria-label="Κλείσιμο">
              <IconClose />
            </IconButton>
          </DialogClose>
        </div>
        {/* Ο τίτλος χωρίζεται από το περιεχόμενο (που κυλά από κάτω), όπως η σταθερή μπάρα της ανάγνωσης. */}
        <Separator className="flex-none" />
        {/* Το περιεχόμενο παίρνει ό,τι μένει κάτω από τον τίτλο, μέσα στο όριο του παραθύρου, και κυλά: αλυσίδα flex
            (flex-1 min-h-0) ώς το viewport, γιατί το παράθυρο έχει μόνο μέγιστο ύψος (ένα ποσοστό ύψους δε θα ίσχυε). */}
        <ScrollArea className="flex min-h-0 flex-1 flex-col" viewportClassName="h-auto min-h-0 flex-1">
          <div className="px-4 pb-4 pt-4">{children}</div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
