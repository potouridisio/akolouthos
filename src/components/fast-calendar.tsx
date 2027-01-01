import { useEffect, useState } from 'react';
import { Modal } from './modal';
import { IconButton, IconChevron, IconChevronLeft, InfoPopover } from './kit';
import { cn } from '@/lib/utils';
import { fastFor, formatLong, LEVEL_HINT, LEVEL_TEXT, startOfDay, type FastLevel } from '../calendar';

const MONTHS = ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'];
const WEEK = ['Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σα', 'Κυ'];
/** Χωρίς νηστεία: ίδιο στο ημερολόγιο και στο υπόμνημα (λευκό με περίγραμμα, για να φαίνεται στο φόντο). */
const NONE = 'border bg-card text-ink';

/** Χρώμα ανά βαθμό νηστείας: μία κλίμακα του πετρόλ, πιο σκούρο όσο αυστηρότερη η νηστεία. */
const LEVEL: Record<FastLevel, { cls: string; legend: string } | null> = {
  strict: { cls: 'bg-fast-strict text-fast-ink-strong', legend: LEVEL_TEXT.strict },
  oil: { cls: 'bg-fast-oil text-fast-ink-strong', legend: LEVEL_TEXT.oil },
  fish: { cls: 'bg-fast-fish text-ink', legend: LEVEL_TEXT.fish },
  dairy: { cls: 'bg-fast-dairy text-ink', legend: LEVEL_TEXT.dairy },
  free: { cls: 'bg-fast-free text-ink', legend: LEVEL_TEXT.free },
  none: null,
};

interface Props {
  open?: boolean;
  now: Date;
  onClose: () => void;
}

/**
 * Μία ημέρα του ημερολογίου: τι ισχύει φαίνεται σε popover, με πάτημα.
 * Η ημέρα δεν επιλέγεται: δεν αλλάζει τίποτα στη σελίδα.
 */
function Day({ date, today }: { date: Date; today: boolean }) {
  const fast = fastFor(date);
  const cls = LEVEL[fast.level]?.cls ?? NONE;
  return (
    <InfoPopover
      aria-label={`${today ? 'Σήμερα, ' : ''}${formatLong(date)}, ${fast.label}`}
      // Η ημερομηνία, η περίοδος και (με το χρώμα του υπομνήματος) τι ισχύει, σε γραμμές.
      title={`${today ? 'Σήμερα, ' : ''}${formatLong(date)}`}
      text={
        <span className="flex flex-col gap-1">
          {fast.period && <span>{fast.period}</span>}
          <span className="flex items-center gap-2">
            <span className={cn('size-3 flex-none rounded-sm', cls)} />
            {fast.text}
          </span>
          <span>{LEVEL_HINT[fast.level]}</span>
        </span>
      }
      className={cn('flex aspect-square w-full items-center justify-center rounded-lg text-sm font-medium', cls, today && 'relative')}
    >
      {date.getDate()}
      {/* Η σημερινή ημέρα: κουκκίδα κάτω από τον αριθμό (όπως στα ημερολόγια του κινητού), στο χρώμα του αριθμού, ώστε
          να φαίνεται σε κάθε χρώμα νηστείας. Όχι δακτύλιος ή γέμισμα (θα έμοιαζε με επιλεγμένη ημέρα). */}
      {today && <span aria-hidden="true" className="absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-current" />}
    </InfoPopover>
  );
}

/** Ημερολόγιο νηστείας: ο μήνας με χρώμα ανά ημέρα. Τι ισχύει κάθε ημέρα φαίνεται σε popover. Χωράει χωρίς κύλιση. */
export function FastCalendar({ open = true, now, onClose }: Props) {
  const today = startOfDay(now);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  // Σε κάθε άνοιγμα ο τρέχων μήνας (το παράθυρο μένει στη σελίδα και κρατά τον μήνα που κοιτάχτηκε τελευταίος).
  useEffect(() => {
    if (open) setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const first = (month.getDay() + 6) % 7; // Δευτέρα πρώτη
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const same = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  return (
    <Modal open={open} title="Νηστεία" onClose={onClose} size="narrow">
      <div className="mb-4 flex items-center justify-between gap-2">
        <IconButton aria-label="Προηγούμενος μήνας" onClick={() => shift(-1)}>
          <IconChevronLeft />
        </IconButton>
        <p className="font-display text-base font-semibold">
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
          return <Day key={d.getDate()} date={d} today={same(d, today)} />;
        })}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted-foreground sm:grid-cols-3">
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
          {LEVEL_TEXT.none}
        </li>
      </ul>
    </Modal>
  );
}
