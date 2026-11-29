import { useEffect, useRef } from 'react';
import type { ServiceId } from '../data/types';
import { SERVICE_NAMES, SERVICE_ORDER } from '../typikon';
import { Chip, MOTION } from './ui';

interface Props {
  active: ServiceId;
  current: ServiceId;
  onSelect: (id: ServiceId) => void;
}

/** Καρτέλες ακολουθιών (segmented control) με ένδειξη «τώρα». */
export function ServiceTabs({ active, current, onSelect }: Props) {
  return (
    <nav className="grid grid-cols-5 gap-1 rounded-xl bg-paper-2 p-1 ring-1 ring-line" role="tablist">
      {SERVICE_ORDER.map((id) => {
        const on = id === active;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onSelect(id)}
            className={`relative h-11 rounded-lg px-0.5 text-xs font-semibold sm:text-sm ${MOTION} ${
              on ? 'bg-paper text-tab-active shadow-sm ring-1 ring-line' : 'text-ink-soft hover:text-ink'
            }`}
          >
            {SERVICE_NAMES[id]}
            {id === current && (
              // Απόλυτη θέση: δεν μετακινεί τον τίτλο της καρτέλας.
              <span className="pointer-events-none absolute -top-1.5 right-1 rounded-full bg-rubric px-1.5 text-xs leading-tight font-semibold text-paper shadow-sm">
                τώρα
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

interface ChipsProps {
  sections: { id: string; title: string; hasVariable: boolean }[];
  activeId: string | null;
  onJump: (id: string) => void;
}

/** Λίστα ενοτήτων· χρυσές όσες έχουν μεταβλητά, τονισμένη η τρέχουσα. */
export function SectionChips({ sections, activeId, onJump }: ChipsProps) {
  const bar = useRef<HTMLDivElement>(null);

  // Κρατά το ενεργό chip ορατό, κυλώντας οριζόντια μόνο τη λωρίδα των chips.
  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>('[data-active="true"]');
    const container = bar.current;
    if (!el || !container) return;
    const left = el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2;
    if (typeof container.scrollTo === 'function') container.scrollTo({ left, behavior: 'smooth' });
    else container.scrollLeft = left;
  }, [activeId]);

  return (
    <div ref={bar} className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
      {sections.map((s) => (
        <Chip key={s.id} gold={s.hasVariable} active={s.id === activeId} onClick={() => onJump(s.id)}>
          {s.title}
        </Chip>
      ))}
    </div>
  );
}
