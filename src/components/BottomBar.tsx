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
      <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-paper/85 p-2 shadow-lg backdrop-blur-md">
        <div className="mb-2 flex items-center gap-1.5 px-1 text-xs text-ink-soft">
          <IconBook className="size-3.5 flex-none text-gold" />
          <span className="flex-none">Βιβλίο τώρα:</span>
          <span key={book} className="animate-book-in truncate font-semibold text-gold">
            {book}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="Προηγούμενο μεταβλητό"
            className="inline-flex h-12 flex-none items-center gap-1 rounded-xl border border-line bg-paper-2 pl-2 pr-3.5 text-sm font-semibold transition duration-200 ease-out disabled:opacity-40"
          >
            <IconChevronLeft className="size-4" />
            Προηγούμενο
          </button>
          <button
            type="button"
            onClick={onNext}
            disabled={!nextLabel}
            className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-xl bg-byz px-3.5 text-left text-byz-ink shadow-sm transition duration-200 ease-out hover:brightness-110 disabled:opacity-40"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-semibold">Επόμενο μεταβλητό</span>
              <span className="truncate text-xs opacity-80">{nextLabel ?? 'Τέλος ακολουθίας'}</span>
            </span>
            <IconChevron className="size-4 flex-none" />
          </button>
        </div>
      </div>
    </div>
  );
}
