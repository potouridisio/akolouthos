import { useEffect, useRef, type JSX } from 'react';
import type { ServiceId } from '../data/types';
import { SERVICE_NAMES, SERVICE_ORDER } from '../typikon';
import { Chip, HEADING, SELECTED, IconCandle, IconChalice, IconMoon, IconSunrise, IconSunset, MOTION } from './kit';
import { animateIcon, useIconHover, type AnimatedIcon } from './ui/animated';
import { ScrollArea } from './ui/scroll-area';

interface Props {
  active: ServiceId;
  /** Η ακολουθία που τελείται τώρα· null όταν φαίνεται άλλη ημέρα. */
  current: ServiceId | null;
  onSelect: (id: ServiceId) => void;
  /** Μικρή σημείωση κάτω από το όνομα (π.χ. «της Τετάρτης 2/12» για τον Εσπερινό: η λειτουργική ημέρα). */
  notes?: Partial<Record<ServiceId, string>>;
}

/** Στατικά εικονίδια των ακολουθιών (π.χ. στη μπάρα ανάγνωσης). */
export const SERVICE_ICONS: Record<ServiceId, (p: { className?: string }) => JSX.Element> = {
  orthros: IconSunrise,
  liturgy: IconChalice,
  vespers: IconSunset,
  compline: IconMoon,
  paraklisi: IconCandle,
};

/** Εικονίδια των ακολουθιών, με δικό τους animation στο hover (ανατολή, κλίση ποτηρίου, δύση, φεγγάρι, φλόγα). */
const ICONS: Record<ServiceId, AnimatedIcon> = {
  orthros: animateIcon(IconSunrise, { y: [0, -3, 0] }),
  liturgy: animateIcon(IconChalice, { rotate: [0, -10, 8, 0] }),
  vespers: animateIcon(IconSunset, { y: [0, 3, 0] }),
  compline: animateIcon(IconMoon, { rotate: [0, -20, 0] }),
  paraklisi: animateIcon(IconCandle, { scale: [1, 1.12, 0.96, 1] }),
};

/** Ένα πλακίδιο: το εικονίδιο κινείται όταν ο δείκτης περνά από όλο το πλακίδιο. */
function ServiceTile({ id, on, now, note, onSelect }: { id: ServiceId; on: boolean; now: boolean; note?: string; onSelect: (id: ServiceId) => void }) {
  const hover = useIconHover();
  const Icon = ICONS[id];
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={() => onSelect(id)}
      {...hover.handlers}
      className={`flex min-h-24 flex-col justify-between gap-4 rounded-2xl p-4 text-left ${MOTION} ${
        on ? SELECTED : 'bg-card text-ink ring-1 ring-line hover:ring-brand'
      }`}
    >
      <span className="flex items-center justify-between">
        <Icon ref={hover.ref()} size={24} />
        {now && <span className="rounded-lg bg-brand px-2 py-0.5 text-xs font-semibold text-byz-ink">Τώρα</span>}
      </span>
      <span className="flex flex-col">
        <span className={`leading-tight ${HEADING}`}>{SERVICE_NAMES[id]}</span>
        {note && <span className="text-xs font-medium text-ink-soft">{note}</span>}
      </span>
    </button>
  );
}

/**
 * Πλακίδια ακολουθιών (πίνακας «Σήμερα»): εικονίδιο και όνομα. Η επιλεγμένη γεμάτη με το χρώμα έμφασης·
 * αυτή που τελείται τώρα με την ετικέτα «Τώρα».
 */
export function ServiceTabs({ active, current, onSelect, notes = {} }: Props) {
  return (
    <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="tablist">
      {SERVICE_ORDER.map((id) => (
        <ServiceTile key={id} id={id} on={id === active} now={id === current} note={notes[id]} onSelect={onSelect} />
      ))}
    </nav>
  );
}

/** Μάσκα για σταδιακό σβήσιμο στις δύο άκρες μιας οριζόντιας λωρίδας. */
const EDGE_FADE = 'linear-gradient(to right, transparent, black 16px, black calc(100% - 32px), transparent)';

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
    <ScrollArea
      orientation="horizontal"
      hideScrollbar
      viewportRef={bar}
      className="-mx-4"
      // Σβήνει σταδιακά στις άκρες, αντί να κόβεται απότομα.
      style={{ maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE }}
    >
      <div className="flex gap-2 px-4">
        {sections.map((s) => (
          <Chip key={s.id} gold={s.hasVariable} active={s.id === activeId} onClick={() => onJump(s.id)}>
            {s.title}
          </Chip>
        ))}
      </div>
    </ScrollArea>
  );
}
