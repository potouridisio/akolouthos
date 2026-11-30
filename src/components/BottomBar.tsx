import type { ReactNode } from 'react';
import { IconBook, IconChevron, IconChevronLeft } from './ui';

interface Props {
  book: string;
  nextLabel: string | null;
  hasPrev: boolean;
  onPrev: () => void;
  onNext: () => void;
  /** Η μπάρα των ακολουθιών (εικονίδια), στο κάτω μέρος. */
  tabs: ReactNode;
}

/**
 * Κάτω μπάρα (όπως στις εφαρμογές του iPhone): θολό φόντο· επάνω «Βιβλίο τώρα» και πλοήγηση
 * στα μεταβλητά, από κάτω οι ακολουθίες.
 */
export function BottomBar({ book, nextLabel, hasPrev, onPrev, onNext, tabs }: Props) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/85 pb-safe backdrop-blur-xl">
      <div className="mx-auto max-w-3xl px-3 pt-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="Προηγούμενο μεταβλητό"
            className="inline-flex size-10 flex-none items-center justify-center rounded-full bg-paper-2 text-ink transition duration-200 ease-out disabled:opacity-30"
          >
            <IconChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!nextLabel}
            className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-brand px-4 text-left text-byz-ink transition duration-200 ease-out hover:brightness-110 disabled:opacity-40"
          >
            <span className="flex-none text-sm font-semibold">Επόμενο</span>
            <span className="truncate text-xs font-medium opacity-80">{nextLabel ?? 'Τέλος ακολουθίας'}</span>
            <IconChevron className="ml-auto size-4 flex-none" />
          </button>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 px-1 text-xs text-ink-soft">
          <IconBook className="size-3.5 flex-none text-gold" />
          <span className="flex-none">Βιβλίο τώρα:</span>
          <span key={book} className="animate-book-in truncate font-semibold text-gold">
            {book}
          </span>
        </div>
        {tabs}
      </div>
    </div>
  );
}
