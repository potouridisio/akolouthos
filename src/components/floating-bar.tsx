import type Lenis from 'lenis';
import type { RefObject } from 'react';
import { createPortal } from 'react-dom';
import { type ReadingStore, useReading } from '../lib/reading-state';
import { Button, COARSE, IconSearch, IconSettings, IS_MAC } from './kit';
import { Kbd, KbdGroup } from './ui/kbd';

/** Πλωτό κουμπί: εικονίδιο και κείμενο σε μία γραμμή (40px), με σκιά, ίδιο σε κάθε οθόνη. */
const FLOAT_BTN = 'pointer-events-auto shadow-lg dark:bg-card dark:hover:bg-accent';

/**
 * Πλωτά κουμπιά κάτω, μόλις φύγει η μεγάλη μπάρα: αναζήτηση αριστερά, ρυθμίσεις δεξιά (μόνο ό,τι χρειάζεται κανείς ενώ
 * διαβάζει· το PDF είναι στη μεγάλη μπάρα).
 */
export function FloatingBar({ reading, scroller, lenis, onSearch, onSettings }: {
  reading: ReadingStore;
  scroller: RefObject<HTMLDivElement | null>;
  lenis: RefObject<Lenis | null>;
  onSearch: () => void;
  onSettings: () => void;
}) {
  const shown = useReading(reading, 'floating');
  return createPortal(
    // Έξω από την περιοχή κύλισης (portal), όπως η πάνω μπάρα.
    <div
      // (Ο τροχός πάνω στα κουμπιά κυλά τη σελίδα.)
      onWheel={(e) => {
        const l = lenis.current;
        if (l) l.scrollTo(l.targetScroll + e.deltaY, { programmatic: false });
        else scroller.current?.scrollBy({ top: e.deltaY });
      }}
      data-part="floating"
      aria-hidden={!shown}
      inert={!shown}
      // (Ανάμεσα στα κουμπιά το πάτημα περνά στο κείμενο από πίσω.)
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 pb-safe transition duration-200 ${shown ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
    >
      <div className="mx-auto flex max-w-3xl justify-between gap-2 px-4 pb-4">
        <Button onClick={() => onSearch()} aria-keyshortcuts="Control+F Meta+F" className={FLOAT_BTN}>
          <IconSearch />
          <span>Αναζήτηση</span>
          {/* Η συντόμευση (μόνο με πληκτρολόγιο, όχι στην αφή ούτε σε στενή οθόνη): Kbd/KbdGroup του shadcn. */}
          {!COARSE && (
            <KbdGroup className="ml-1 max-sm:hidden">
              <Kbd>{IS_MAC ? '⌘' : 'Ctrl'}</Kbd>
              <span>+</span>
              <Kbd>F</Kbd>
            </KbdGroup>
          )}
        </Button>
        <Button onClick={() => onSettings()} className={FLOAT_BTN}>
          <IconSettings />
          <span>Ρυθμίσεις</span>
        </Button>
      </div>
    </div>,
    document.body,
  );
}
