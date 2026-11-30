import { useEffect, useRef } from 'react';
import type { ServiceId } from '../data/types';
import { SERVICE_NAMES, SERVICE_ORDER } from '../typikon';
import { Chip, MOTION } from './ui';

interface Props {
  active: ServiceId;
  current: ServiceId;
  onSelect: (id: ServiceId) => void;
}

/**
 * Επιλογέας ακολουθιών: «ράγα» με την ενεργή ακολουθία ως ανασηκωμένη κάρτα.
 * Η ακολουθία που τελείται «τώρα» έχει χρυσό κείμενο και τη λέξη «τώρα». Κυλά οριζόντια στο κινητό.
 */
export function ServiceTabs({ active, current, onSelect }: Props) {
  return (
    <nav className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl bg-paper-2 p-1 ring-1 ring-line" role="tablist">
      {SERVICE_ORDER.map((id) => {
        const on = id === active;
        const now = id === current;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onSelect(id)}
            className={`flex h-11 flex-none flex-col items-center justify-center whitespace-nowrap rounded-xl px-4 text-sm font-semibold leading-none ${MOTION} ${
              on ? 'bg-card text-ink shadow-sm ring-1 ring-line' : now ? 'text-gold' : 'text-ink-soft hover:text-ink'
            }`}
          >
            {SERVICE_NAMES[id]}
            {now && <span className="mt-1 text-xs font-medium uppercase tracking-wider text-gold">τώρα</span>}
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
