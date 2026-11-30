import { IconButton, IconChevron, IconChevronLeft } from './kit';

interface Props {
  nextLabel: string | null;
  hasPrev: boolean;
  onPrev: () => void;
  onNext: () => void;
}

/** Πλοήγηση στα μεταβλητά: δύο μικρά κουμπιά κάτω δεξιά (προηγούμενο, επόμενο), χωρίς να καλύπτουν το κείμενο. */
export function BottomBar({ nextLabel, hasPrev, onPrev, onNext }: Props) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 pb-safe">
      <div className="mx-auto flex max-w-3xl justify-end gap-2 px-4">
        <IconButton onClick={onPrev} disabled={!hasPrev} aria-label="Προηγούμενο μεταβλητό" className="pointer-events-auto shadow-lg">
          <IconChevronLeft />
        </IconButton>
        <IconButton
          onClick={onNext}
          disabled={!nextLabel}
          aria-label="Επόμενο μεταβλητό"
          title={nextLabel ?? 'Τέλος ακολουθίας'}
          className="pointer-events-auto shadow-lg"
        >
          <IconChevron />
        </IconButton>
      </div>
    </div>
  );
}
