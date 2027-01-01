import { useLenis } from '../hooks/use-lenis';
import { useEffect, useRef, useState, type JSX } from 'react';
import type { ServiceId } from '../data/types';
import { SERVICE_NAMES, SERVICE_ORDER } from '../typikon';
import { Chip, FOCUS, HEADING, IconChevron, IconCompline, IconHours, IconLiturgy, IconMatins, IconParaklesis, IconVespers, MOTION, SELECTED } from './kit';
import { ScrollArea } from './ui/scroll-area';

interface Props {
  active: ServiceId;
  /** Η ακολουθία που τελείται τώρα. Null όταν φαίνεται άλλη ημέρα. */
  current: ServiceId | null;
  onSelect: (id: ServiceId) => void;
  /** Οι ακολουθίες της ημέρας (οι Μεγάλες Ώρες μόνο όπου υπάρχουν). */
  available?: ServiceId[];
}

/** Εικονίδια των ακολουθιών (Phosphor). */
const ICONS: Record<ServiceId, (p: { className?: string }) => JSX.Element> = {
  matins: IconMatins,
  hours: IconHours,
  liturgy: IconLiturgy,
  vespers: IconVespers,
  compline: IconCompline,
  paraklesis: IconParaklesis,
};

/** Το πλακίδιο μιας ακολουθίας (χωρίς το χρώμα): ίδιο στην κεφαλίδα και στη συνέχεια στην επόμενη ακολουθία. */
const TILE = `flex min-h-24 flex-col justify-between gap-4 rounded-2xl py-4 pl-4 text-left ${FOCUS} ${MOTION}`;
const TILE_IDLE = 'bg-card text-ink ring-1 ring-line hover:ring-brand';

/** Συνέχεια στην επόμενη ακολουθία, μέσα στα κείμενα: το πλακίδιό της, σε όλο το πλάτος και με βέλος. */
export function NextServiceTile({ id, label, onClick }: { id: ServiceId; label: string; onClick: () => void }) {
  const Icon = ICONS[id];
  return (
    <button type="button" data-part="next-service" onClick={onClick} className={`group relative my-8 w-full pr-12 font-sans ring-inset print:hidden ${TILE} ${TILE_IDLE}`}>
      <Icon className="size-6" />
      <span className={`leading-tight ${HEADING}`}>{label}</span>
      {/* (Ίδιο βέλος με τα πλακίδια «Νηστεία» και «Ναός»: στη μέση, δεξιά.) */}
      <IconChevron className={`absolute right-4 top-1/2 -translate-y-1/2 text-ink-soft group-hover:text-brand ${MOTION}`} />
    </button>
  );
}

/** Ένα πλακίδιο ακολουθίας: εικονίδιο, όνομα, και «Τώρα» για αυτή που τελείται. */
function ServiceTile({ id, on, now, onSelect }: { id: ServiceId; on: boolean; now: boolean; onSelect: (id: ServiceId) => void }) {
  const Icon = ICONS[id];
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={() => onSelect(id)}
      className={`pr-4 ${TILE} ${on ? SELECTED : TILE_IDLE}`}
    >
      <span className="flex items-center justify-between">
        <Icon className="size-6" />
        {now && <span className="rounded-lg bg-brand px-2 py-1 text-xs font-semibold text-byz-ink">Τώρα</span>}
      </span>
      <span className="flex flex-col">
        <span className={`leading-tight ${HEADING}`}>{SERVICE_NAMES[id]}</span>
      </span>
    </button>
  );
}

/**
 * Πλακίδια ακολουθιών (πίνακας «Σήμερα»): εικονίδιο και όνομα. Η επιλεγμένη γεμάτη με το χρώμα έμφασης·
 * αυτή που τελείται τώρα με την ετικέτα «Τώρα».
 */
export function ServiceTabs({ active, current, onSelect, available = SERVICE_ORDER }: Props) {
  return (
    <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="tablist">
      {available.map((id) => (
        <ServiceTile key={id} id={id} on={id === active} now={id === current} onSelect={onSelect} />
      ))}
    </nav>
  );
}

/** Μάσκα για σταδιακό σβήσιμο στις δύο άκρες μιας οριζόντιας λωρίδας. */
/** Σβήσιμο στις άκρες της λωρίδας: μόνο από την πλευρά όπου υπάρχουν κι άλλα chips (32px). */
const edgeFade = (left: boolean, right: boolean) =>
  `linear-gradient(to right, ${left ? 'transparent, black 32px' : 'black, black'}, ${right ? 'black calc(100% - 32px), transparent' : 'black'})`;

interface ChipsProps {
  sections: { id: string; title: string }[];
  activeId: string | null;
  onJump: (id: string) => void;
}

/** Λίστα ενοτήτων (πλοήγηση): όλες ίδιες, τονισμένη μόνο η τρέχουσα. */
export function SectionChips({ sections, activeId, onJump }: ChipsProps) {
  const bar = useRef<HTMLDivElement>(null);
  // (Μόνο για τη μετακίνηση στο ενεργό chip: ο τροχός δεν κυλά τη λωρίδα.)
  const lenis = useLenis(bar, { orientation: 'horizontal', smoothWheel: false });
  const [edges, setEdges] = useState({ left: false, right: true });
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const update = () => setEdges({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 });
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [sections]);

  // Κρατά το ενεργό chip ορατό, κυλώντας οριζόντια μόνο τη λωρίδα των chips.
  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>('[data-active="true"]');
    const container = bar.current;
    if (!el || !container) return;
    const left = el.offsetLeft - container.clientWidth / 2 + el.clientWidth / 2;
    if (lenis.current) {
      lenis.current.resize();
      lenis.current.scrollTo(left, { duration: 0.8 });
    } else if (typeof container.scrollTo === 'function') container.scrollTo({ left, behavior: 'smooth' });
    else container.scrollLeft = left;
  }, [activeId, lenis]);

  // Οριζόντια κύλιση: με την αφή (μόνη της) και με σύρσιμο του ποντικιού. Όχι με τον τροχό: κυλά πάντα τη σελίδα.
  // Σύρσιμο με το ποντίκι: πάτημα και κίνηση αριστερά-δεξιά. Αν σύρθηκε, το chip κάτω από
  // τον δείκτη δεν «πατιέται». Αν απλώς πατήθηκε, μεταβαίνει στην ενότητα όπως πάντα.
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !bar.current) return;
    drag.current = { x: e.clientX, left: bar.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !bar.current) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 5) return;
    d.moved = true;
    bar.current.scrollLeft = d.left - dx;
  };
  const onPointerUp = () => {
    // (Το click έρχεται μετά το pointerup: το «σύρθηκε» μένει ώς τότε.)
    window.setTimeout(() => (drag.current = null), 0);
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current?.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <ScrollArea
      orientation="horizontal"
      hideScrollbar
      viewportRef={bar}
      // (-my-1/py-1: χώρος για τον δακτύλιο εστίασης των chips, που αλλιώς κόβεται πάνω-κάτω.)
      className="-mx-4 -my-1"
      // Σβήνει σταδιακά στις άκρες, αντί να κόβεται απότομα.
      style={{ maskImage: edgeFade(edges.left, edges.right), WebkitMaskImage: edgeFade(edges.left, edges.right) }}
    >
      <div
        className="flex gap-2 px-4 py-1 select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onClickCapture={onClickCapture}
        // (Χωρίς το εγγενές «σύρσιμο» συνδέσμων/εικόνων του browser.)
        onDragStart={(e) => e.preventDefault()}
      >
        {sections.map((s) => (
          <Chip key={s.id} active={s.id === activeId} onClick={() => onJump(s.id)}>
            {s.title}
          </Chip>
        ))}
      </div>
    </ScrollArea>
  );
}
