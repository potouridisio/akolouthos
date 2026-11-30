import { IconChevron, IconChevronLeft } from './ui';

interface Props {
  nextLabel: string | null;
  hasPrev: boolean;
  onPrev: () => void;
  onNext: () => void;
}

/** Αιωρούμενη πλοήγηση στα μεταβλητά: μικρή «κάψουλα» στο κάτω μέρος της οθόνης. */
export function BottomBar({ nextLabel, hasPrev, onPrev, onNext }: Props) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-4 pb-safe">
      <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-1 rounded-full bg-ink p-1.5 text-card shadow-2xl">
        <button
          type="button"
          onClick={onPrev}
          disabled={!hasPrev}
          aria-label="Προηγούμενο μεταβλητό"
          className="inline-flex size-11 flex-none items-center justify-center rounded-full transition duration-200 ease-out hover:bg-white/10 disabled:opacity-30"
        >
          <IconChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!nextLabel}
          className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-brand px-4 text-left text-byz-ink transition duration-200 ease-out hover:brightness-110 disabled:opacity-40"
        >
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="text-xs font-semibold opacity-80">Επόμενο μεταβλητό</span>
            <span className="truncate text-sm font-bold">{nextLabel ?? 'Τέλος ακολουθίας'}</span>
          </span>
          <IconChevron className="size-4 flex-none" />
        </button>
      </div>
    </div>
  );
}
