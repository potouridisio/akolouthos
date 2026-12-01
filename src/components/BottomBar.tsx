import { IconButton, IconChevron, IconChevronLeft, IconSliders, MOTION } from './kit';

interface Props {
  /** Εμφανίζεται μόνο στην ανάγνωση (όταν η σταθερή μπάρα έχει «κολλήσει» πάνω), όχι στην κεφαλίδα. */
  visible: boolean;
  /** Τίτλος της επόμενης/προηγούμενης ενότητας (null: δεν υπάρχει). */
  nextLabel: string | null;
  prevLabel: string | null;
  onPrev: () => void;
  onNext: () => void;
  onSettings: () => void;
}

/**
 * Πλωτά κουμπιά κάτω δεξιά στην ανάγνωση: ρυθμίσεις (π.χ. μέγεθος γραμμάτων στη μέση της ακολουθίας),
 * προηγούμενη και επόμενη ενότητα. Δεν καλύπτουν το κείμενο.
 */
export function BottomBar({ visible, nextLabel, prevLabel, onPrev, onNext, onSettings }: Props) {
  return (
    <div
      aria-hidden={!visible}
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 pb-safe ${MOTION} ${visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
    >
      <div className={`mx-auto flex max-w-3xl justify-end gap-2 px-4 ${visible ? '[&>*]:pointer-events-auto' : ''}`}>
        <IconButton onClick={onSettings} aria-label="Ρυθμίσεις" tabIndex={visible ? 0 : -1} className="mr-2 shadow-lg">
          <IconSliders />
        </IconButton>
        <IconButton
          onClick={onPrev}
          disabled={!prevLabel}
          aria-label="Προηγούμενη ενότητα"
          tooltip={prevLabel ? `Προηγούμενη: ${prevLabel}` : undefined}
          tabIndex={visible ? 0 : -1}
          className="shadow-lg"
        >
          <IconChevronLeft />
        </IconButton>
        <IconButton
          onClick={onNext}
          disabled={!nextLabel}
          aria-label="Επόμενη ενότητα"
          tooltip={nextLabel ? `Επόμενη: ${nextLabel}` : undefined}
          tabIndex={visible ? 0 : -1}
          className="shadow-lg"
        >
          <IconChevron />
        </IconButton>
      </div>
    </div>
  );
}
