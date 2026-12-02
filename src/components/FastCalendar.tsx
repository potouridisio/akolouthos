import { useState } from 'react';
import { Modal } from './Modal';
import { FOCUS, HEADING, IconButton, IconChevron, IconChevronLeft, LABEL, VALUE } from './kit';
import { cn } from '@/lib/utils';
import { fastFor, formatLong, startOfDay, type FastLevel } from '../calendar';

const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
const WEEK = ['Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σα', 'Κυ'];
/** Χωρίς νηστεία: ίδιο στο ημερολόγιο και στο υπόμνημα (λευκό με περίγραμμα, για να φαίνεται στο φόντο). */
const NONE = 'border bg-card text-ink';

/** Χρώμα ανά βαθμό νηστείας: μία κλίμακα του πετρόλ, πιο σκούρο όσο αυστηρότερη η νηστεία. */
const LEVEL: Record<FastLevel, { cls: string; legend: string } | null> = {
  strict: { cls: 'bg-fast-strict text-fast-ink-strong', legend: 'Αυστηρή νηστεία' },
  oil: { cls: 'bg-fast-oil text-fast-ink-strong', legend: 'Λάδι και κρασί' },
  fish: { cls: 'bg-fast-fish text-ink', legend: 'Ψάρι' },
  dairy: { cls: 'bg-fast-dairy text-ink', legend: 'Τυροφάγος' },
  free: { cls: 'bg-fast-free text-ink', legend: 'Κατάλυση εις πάντα' },
  none: null,
};

interface Props {
  now: Date;
  onClose: () => void;
}

/** Ημερολόγιο νηστείας: ο μήνας με χρώμα ανά ημέρα· με πάτημα σε ημέρα φαίνεται τι ισχύει. Χωράει χωρίς κύλιση. */
export function FastCalendar({ now, onClose }: Props) {
  const today = startOfDay(now);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [picked, setPicked] = useState<Date>(today);
  const first = (month.getDay() + 6) % 7; // Δευτέρα πρώτη
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const same = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const pickedFast = fastFor(picked);

  return (
    <Modal title="Νηστεία" onClose={onClose} size="narrow">
      <div className="mb-4 flex items-center justify-between gap-2">
        <IconButton aria-label="Προηγούμενος μήνας" onClick={() => shift(-1)}>
          <IconChevronLeft />
        </IconButton>
        <p className={HEADING}>
          {MONTHS[month.getMonth()]} {month.getFullYear()}
        </p>
        <IconButton aria-label="Επόμενος μήνας" onClick={() => shift(1)}>
          <IconChevron />
        </IconButton>
      </div>
      {/* Τετράγωνα σε όλο το πλάτος (7 στήλες), με ίσα κενά (8px) οριζόντια και κάθετα. */}
      <div className="grid grid-cols-7 gap-2 text-center">
        {WEEK.map((w) => (
          <span key={w} className="pb-1 text-xs font-medium text-muted-foreground">
            {w}
          </span>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} />;
          const lv = LEVEL[fastFor(d).level];
          return (
            <button
              key={d.getDate()}
              type="button"
              onClick={() => setPicked(d)}
              aria-label={formatLong(d)}
              aria-pressed={same(d, picked)}
              className={cn(
                'flex aspect-square w-full items-center justify-center rounded-lg text-sm font-medium',
                FOCUS,
                lv ? lv.cls : NONE,
                same(d, today) && 'font-bold',
                same(d, picked) && 'ring-2 ring-brand ring-offset-2 ring-offset-background',
              )}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
      <div className="mt-4 rounded-lg bg-paper-2 px-4 py-2">
        <p className={LABEL}>{formatLong(picked)}</p>
        <p className={`mt-1 ${VALUE}`}>{pickedFast.label}</p>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
        {Object.values(LEVEL)
          .filter((x) => x !== null)
          .map((x) => (
            <li key={x.legend} className="flex items-center gap-2">
              <span className={cn('size-4 flex-none rounded', x.cls)} />
              {x.legend}
            </li>
          ))}
        <li className="flex items-center gap-2">
          <span className={cn("size-4 flex-none rounded", NONE)} />
          Χωρίς νηστεία
        </li>
      </ul>
    </Modal>
  );
}
