import { IconBook, IconChevron, IconChevronLeft } from './ui';

interface Props {
  book: string;
  nextLabel: string | null;
  hasPrev: boolean;
  onPrev: () => void;
  onNext: () => void;
}

/** Αιωρούμενη κάτω μπάρα: «Βιβλίο τώρα» και πλοήγηση στα μεταβλητά. */
export function BottomBar({ book, nextLabel, hasPrev, onPrev, onNext }: Props) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 px-3 pb-safe">
      <div className="mx-auto max-w-3xl rounded-3xl bg-byz p-2 text-byz-ink shadow-xl ring-1 ring-white/10">
        <div className="mb-1.5 flex items-center gap-1.5 px-2 pt-1 text-xs opacity-80">
          <IconBook className="size-3.5 flex-none text-flame" />
          <span className="flex-none">Βιβλίο τώρα:</span>
          <span key={book} className="animate-book-in truncate font-semibold text-flame">
            {book}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="Προηγούμενο μεταβλητό"
            className="inline-flex size-12 flex-none items-center justify-center rounded-2xl bg-white/10 transition duration-200 ease-out hover:bg-white/20 disabled:opacity-30"
          >
            <IconChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!nextLabel}
            className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-2xl bg-flame px-4 text-left text-byz shadow-sm transition duration-200 ease-out hover:brightness-105 disabled:opacity-40"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold">Επόμενο μεταβλητό</span>
              <span className="truncate text-xs font-medium opacity-75">{nextLabel ?? 'Τέλος ακολουθίας'}</span>
            </span>
            <IconChevron className="size-4 flex-none" />
          </button>
        </div>
      </div>
    </div>
  );
}
