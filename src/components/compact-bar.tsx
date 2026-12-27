import type { RefObject } from 'react';
import { createPortal } from 'react-dom';
import { type ReadingStore, useReading } from '../lib/reading-state';
import { SectionChips } from './service-tabs';
import { Separator } from './ui/separator';

/** Η μικρή μπάρα ανάγνωσης (sticky): οι ενότητες ως chips, και από κάτω η πρόοδος. */
export function CompactBar({ reading, progress, sections, onJump }: {
  reading: ReadingStore;
  /** Η γραμμή προόδου (το πλάτος της αλλάζει απευθείας στο DOM, σε κάθε κύλιση). */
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
      <nav data-part="compact-bar" aria-label="Ενότητες" className="relative mx-auto h-16 max-w-3xl px-4 py-4">
        {/* Από κάτω Separator, και πάνω του η πρόοδος της ανάγνωσης (ίδιο πάχος, 2px). */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 sm:-inset-x-4">
          <Separator className="data-[orientation=horizontal]:h-0.5" />
          <div ref={progress} data-part="progress" style={{ width: 0 }} className="absolute bottom-0 left-0 h-0.5 bg-brand" />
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
