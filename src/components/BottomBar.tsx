import { IconButton, IconChevron, IconChevronLeft } from './kit';

interface Props {
  /** Τίτλος της επόμενης/προηγούμενης ενότητας (null: δεν υπάρχει). */
  nextLabel: string | null;
  prevLabel: string | null;
  onPrev: () => void;
  onNext: () => void;
}

/** Πλοήγηση ανά ενότητα: δύο μικρά κουμπιά κάτω δεξιά (προηγούμενη, επόμενη), χωρίς να καλύπτουν το κείμενο. */
export function BottomBar({ nextLabel, prevLabel, onPrev, onNext }: Props) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 pb-safe">
      <div className="mx-auto flex max-w-3xl justify-end gap-2 px-4">
        <IconButton
          onClick={onPrev}
          disabled={!prevLabel}
          aria-label="Προηγούμενη ενότητα"
          tooltip={prevLabel ? `Προηγούμενη: ${prevLabel}` : undefined}
          className="pointer-events-auto shadow-lg"
        >
          <IconChevronLeft />
        </IconButton>
        <IconButton
          onClick={onNext}
          disabled={!nextLabel}
          aria-label="Επόμενη ενότητα"
          tooltip={nextLabel ? `Επόμενη: ${nextLabel}` : undefined}
          className="pointer-events-auto shadow-lg"
        >
          <IconChevron />
        </IconButton>
      </div>
    </div>
  );
}
