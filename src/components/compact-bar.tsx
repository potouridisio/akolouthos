import type { RefObject } from 'react';
import { createPortal } from 'react-dom';
import { type ReadingStore, useReading } from '../lib/reading-state';
import { SectionChips } from './service-tabs';
import { Progress } from './ui/progress';

/** Η μικρή μπάρα ανάγνωσης (sticky): οι ενότητες ως chips, και από κάτω η πρόοδος. */
export function CompactBar({ reading, progress, sections, onJump }: {
  reading: ReadingStore;
  /** Η γραμμή προόδου (η θέση της αλλάζει απευθείας στο DOM, σε κάθε κύλιση). */
  progress: RefObject<HTMLDivElement | null>;
  sections: { id: string; title: string }[];
  onJump: (sectionId: string) => void;
}) {
  const compact = useReading(reading, 'compact');
  const section = useReading(reading, 'section');
  return createPortal(
    // Έξω από την περιοχή κύλισης (portal), όπως τα πλωτά: σταθερή πάνω, με μετάβαση στην εμφάνιση.
    <div
      aria-hidden={!compact}
      inert={!compact}
      // (pt-safe: κάτω από τη γραμμή κατάστασης του κινητού, στην εφαρμογή και σε εγκατεστημένη PWA.)
      className={`fixed inset-x-0 top-0 z-20 bg-paper pt-[env(safe-area-inset-top,0px)] transition duration-200 print:hidden ${compact ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-full opacity-0'}`}
    >
      <nav data-part="compact-bar" aria-label="Ενότητες" className="relative mx-auto h-16 max-w-200 px-4 py-4 min-[800px]:px-8">
        {/* Από κάτω, στη θέση του Separator, η πρόοδος της ανάγνωσης: 4px, στο πλάτος της μπάρας. Με τη στρογγύλευση των
            κουμπιών (rounded-lg), και ίσια ώς τα 800px, όπου αγγίζει τις άκρες της οθόνης. */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0">
          <Progress indicatorRef={progress} data-part="progress" className="h-1 rounded-lg max-[801px]:rounded-none" />
        </div>
        {/* (Πριν από την πρώτη ενότητα: ενεργή η πρώτη.) */}
        <SectionChips
          sections={sections}
          activeId={section ?? sections[0]?.id ?? null}
          onJump={onJump}
        />
      </nav>
    </div>,
    document.body,
  );
}
