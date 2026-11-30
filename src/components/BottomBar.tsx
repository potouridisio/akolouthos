import { IconChevron, IconChevronLeft } from './ui';

interface Props {
  nextLabel: string | null;
  hasPrev: boolean;
  onPrev: () => void;
  onNext: () => void;
}

const BTN =
  'inline-flex size-12 items-center justify-center rounded-lg bg-card text-ink shadow-lg ring-1 ring-line transition duration-200 ease-out hover:text-brand disabled:text-line';

/** Πλοήγηση στα μεταβλητά: δύο μικρά κουμπιά κάτω δεξιά (προηγούμενο, επόμενο), χωρίς να καλύπτουν το κείμενο. */
export function BottomBar({ nextLabel, hasPrev, onPrev, onNext }: Props) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 pb-safe">
      <div className="mx-auto flex max-w-3xl justify-end gap-2 px-4">
        <button type="button" onClick={onPrev} disabled={!hasPrev} aria-label="Προηγούμενο μεταβλητό" className={`pointer-events-auto ${BTN}`}>
          <IconChevronLeft className="size-6" />
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!nextLabel}
          aria-label="Επόμενο μεταβλητό"
          title={nextLabel ?? 'Τέλος ακολουθίας'}
          className={`pointer-events-auto ${BTN}`}
        >
          <IconChevron className="size-6" />
        </button>
      </div>
    </div>
  );
}
