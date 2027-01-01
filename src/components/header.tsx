import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { ComponentType } from 'react';
import { el } from 'date-fns/locale';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Calendar } from '@/components/ui/calendar';
import { Card } from '@/components/ui/card';
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { BADGE, Button, FOCUS, HEADING, IconButton, IconCalendar, IconChevron, IconToday, IconChurch, IconFast, IconInfo, IconMusic, IconSettings, IconSpinner, LABEL, Logo, MOTION, SECTION_TITLE, TapTip, useOnePopover, VALUE } from './kit';

import { dayMonth, dayMonthShort, eothinonName, fastFor, startOfDay, toneOfDay, toneValue, weekdayName } from '../calendar';
import { COVERAGE_FROM, COVERAGE_TO } from '../lib/coverage';
import type { DayContext } from '../typikon';
import { MemoryLine } from './memory-line';
import type { Service } from '../data/types';

interface Props {
  service: Service;
  ctx: DayContext;
  now: Date;
  testMode: boolean;
  /** Η διεύθυνση δείχνει συγκεκριμένη ημέρα (όχι το τώρα). */
  pinned?: boolean;
  /** Η πραγματική σημερινή ημέρα. */
  today: Date;
  /** Άλλη ημέρα, από το ημερολόγιο της ημερομηνίας. */
  onPickDate: (date: Date) => void;
  /** Δεν υπάρχουν κείμενα για την ημέρα: μήνυμα κάτω από την ημερομηνία. */
  uncovered?: boolean;
  /** Επιστροφή στη σημερινή ακολουθία. */
  onToday?: () => void;
  /** Τα πλακίδια των ακολουθιών. */
  tiles: ReactNode;
  /** Ανοίγει το ημερολόγιο νηστείας. */
  onFast: () => void;
  /** Ανοίγει την επιλογή ναού. */
  onChurch?: () => void;
  /** Ο αυτόματος ναός ψάχνει ακόμα τον κοντινότερο ναό. */
  churchSearching?: boolean;
  /** Ανοίγει τις ρυθμίσεις. */
  onSettings?: () => void;
}

/** Ένα στοιχείο της ημέρας: εικονίδιο, μικρή ετικέτα και τιμή (κουμπί όταν ανοίγει κάτι). */
function Fact({ icon: Icon, caption, children, onClick, part, busy = false }: { icon: ComponentType<{ className?: string }>; caption: string; children: ReactNode; onClick?: () => void; part?: string; busy?: boolean }) {
  // Ετικέτα και τιμή. Τα κελιά της ίδιας σειράς έχουν ίσο ύψος (το grid τα τεντώνει).
  const body = (
    <>
      {/* Το εικονίδιο κεντραρισμένο στη γραμμή της ετικέτας (20px). */}
      <span className="flex h-5 flex-none items-center">
        <Icon className="text-brand" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className={`truncate ${LABEL} leading-5`}>{caption}</span>
        {/* Η τιμή πάντα σε μία γραμμή: ό,τι δε χωρά κόβεται με «…» και φαίνεται ολόκληρο στο tooltip. */}
        <TapTip text={children} passive={!!onClick}>
          <span className={`min-w-0 truncate leading-5 ${VALUE}`}>{children}</span>
        </TapTip>
      </span>
    </>
  );
  // (relative + z-10 στην εστίαση: ο δακτύλιος φαίνεται πάνω από τα διπλανά κελιά.)
  const box = 'relative flex h-full items-start gap-2 bg-card px-4 py-4 text-left focus-visible:z-10 sm:py-5';
  // Σε αναμονή (π.χ. ο αυτόματος ναός ψάχνει): ανενεργό, με ένδειξη φόρτωσης στη θέση του βέλους.
  if (onClick && busy) {
    return (
      <button type="button" data-part={part} disabled aria-busy="true" className={`${box} cursor-default`}>
        {body}
        <IconSpinner className="animate-spin self-center text-ink-soft" />
      </button>
    );
  }
  return onClick ? (
    // Πατιέται: βέλος δεξιά (όπως στις λίστες) και χρώμα στο πέρασμα του δείκτη.
    <button type="button" data-part={part} onClick={onClick} className={`group ${box} cursor-pointer hover:bg-gold-bg ${MOTION}`}>
      {body}
      <IconChevron className={`self-center text-ink-soft group-hover:text-brand ${MOTION}`} />
    </button>
  ) : (
    <div data-part={part} className={box}>
      {body}
    </div>
  );
}

/** Η ημέρα πάντα σε μία γραμμή, με τα ίδια γράμματα: αν δε χωρά («Παρασκευή 25 Σεπτεμβρίου» στο κινητό), σύντομος ο μήνας.
    Με πάτημα ανοίγει το ημερολόγιο, για άλλη ημέρα ή (onToday) για επιστροφή στη σημερινή. */
function DayTitle({ day, today, onPick, onToday }: { day: Date; today: Date; onPick: (date: Date) => void; onToday?: () => void }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const calendar = useRef<HTMLDivElement>(null);
  const onCloseAutoFocus = useOnePopover(open, setOpen, trigger, calendar);
  const title = useRef<HTMLHeadingElement>(null);
  const full = useRef<HTMLSpanElement>(null);
  const [short, setShort] = useState(false);
  const text = `${weekdayName(day)} ${dayMonth(day)}`;
  useLayoutEffect(() => {
    const h = title.current;
    const f = full.current;
    if (!h || !f) return;
    const measure = () => setShort(f.getBoundingClientRect().width > h.getBoundingClientRect().width);
    measure();
    // (Και όταν φορτώσει η γραμματοσειρά ή γυρίσει η οθόνη.)
    const ro = new ResizeObserver(measure);
    ro.observe(h);
    ro.observe(f);
    return () => ro.disconnect();
  }, [text]);
  return (
    <h1 ref={title} className="relative whitespace-nowrap font-display text-3xl font-bold leading-tight max-[359px]:text-2xl sm:text-4xl">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger ref={trigger} data-part="date" className={`group cursor-pointer rounded-lg text-left ${FOCUS}`}>
          <span className="text-brand">{weekdayName(day)}</span> <span>{short ? dayMonthShort(day) : dayMonth(day)}</span>
          {/* Εικονίδιο ημερολογίου σε πλαίσιο κουμπιού: φαίνεται ότι η ημερομηνία πατιέται.
              (Πλάτος 40px μαζί με το κενό: μετρά και στο αόρατο κείμενο από κάτω.) Το ημερολόγιο ανοίγει κάτω από αυτό, προς τα αριστερά. */}
          <PopoverAnchor asChild>
            <span className={`ml-2 inline-flex size-8 items-center justify-center rounded-lg border border-line bg-card align-middle text-brand group-hover:bg-gold-bg group-data-[state=open]:bg-gold-bg ${MOTION}`}>
              <IconCalendar />
            </span>
          </PopoverAnchor>
        </PopoverTrigger>
        <PopoverContent ref={calendar} onCloseAutoFocus={onCloseAutoFocus} className="w-auto p-0" align="end" collisionPadding={16} aria-label="Επιλογή ημέρας">
          <Calendar
            mode="single"
            locale={el}
            selected={day}
            defaultMonth={day}
            today={today}
            // Μόνο οι ημέρες για τις οποίες έχουμε κείμενα.
            startMonth={COVERAGE_FROM}
            endMonth={COVERAGE_TO}
            disabled={{ before: COVERAGE_FROM, after: COVERAGE_TO }}
            onSelect={(date) => {
              // (Πάτημα στην ήδη επιλεγμένη ημέρα: καμία αλλαγή.)
              if (date) onPick(date);
              setOpen(false);
            }}
          />
          {/* Όπως τα «Presets» του Calendar στο shadcn. Μόνο σε άλλη ημέρα από τη σημερινή. */}
          {onToday && (
            <div className="border-t p-3">
              <Button
                data-part="today"
                className="w-full"
                onClick={() => {
                  setOpen(false);
                  onToday();
                }}
              >
                <IconToday />
                Σήμερα
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
      {/* Αόρατο, μόνο για μέτρηση: το πλάτος με ολόκληρο τον μήνα. */}
      <span aria-hidden="true" className="invisible absolute inset-0 overflow-hidden">
        <span ref={full} data-text={text} className="inline-block pr-10 before:content-[attr(data-text)]" />
      </span>
    </h1>
  );
}

/** Μία ημέρα με το έτος της («30 Ιουνίου 2027»). */
const dayMonthYear = (d: Date) => `${dayMonth(d)} ${d.getFullYear()}`;

/**
 * Πίνακας «Σήμερα»: η ημέρα (μνήμη, ήχος, νηστεία, περίοδος, ναός) και οι ακολουθίες της ως πλακίδια.
 * Από κάτω ακολουθεί η ανάγνωση της επιλεγμένης ακολουθίας.
 */
export function Header({ ctx, now, testMode, pinned = false, today, onPickDate, uncovered = false, onToday, tiles, onFast, onChurch, churchSearching = false, onSettings }: Props) {
  // Η νηστεία αφορά την πολιτική ημέρα (την τροφή σήμερα), όχι τη λειτουργική.
  const tone = toneOfDay(ctx.date);
  const fastToday = fastFor(startOfDay(now));
  return (
    <header data-part="header" className="print:hidden">
      {/* Γραμμή εφαρμογής σε όλο το πλάτος: λογότυπο και ρυθμίσεις (κυλά μαζί με τη σελίδα). */}
      <div className="border-b border-line bg-card">
        <div className="flex h-[calc(4rem+env(safe-area-inset-top,0px))] items-center justify-between gap-4 px-4 pt-[env(safe-area-inset-top,0px)] sm:px-6">
          <p className={`flex items-center gap-2 ${HEADING}`}>
            <Logo className="size-9" />
            Ακόλουθος
          </p>
          <div className="flex flex-none items-center gap-2">
            {onSettings && (
              <IconButton onClick={onSettings} aria-label="Ρυθμίσεις">
                <IconSettings />
              </IconButton>
            )}
          </div>
        </div>
      </div>

      {/* Η ημέρα και οι ακολουθίες: ζώνη σε όλο το πλάτος, με το περιεχόμενο στη στήλη των κειμένων. */}
      <div className="hero-pattern border-b border-line bg-paper-2">
      {/* Ίδιο κενό πάνω και κάτω (48px, 64px σε μεγάλη οθόνη). Ανάμεσα στα μέρη πολλαπλάσια του 8. */}
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      {/* Επικεφαλίδα: η ημέρα σε μία γραμμή («Τρίτη 1 Δεκεμβρίου»), από κάτω οι μνήμες. */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <DayTitle day={now} today={today} onPick={onPickDate} onToday={pinned ? onToday : undefined} />
          <MemoryLine commemorations={ctx.commemorations} className="mt-2 text-base" />
        </div>
        {testMode && <span className={`mt-2 flex-none ${BADGE}`}>δοκιμή</span>}
      </div>

      {uncovered && (
        <Alert data-part="uncovered" className="mt-6">
          <IconInfo />
          <AlertTitle className="line-clamp-none">Δεν υπάρχουν ακόμη κείμενα για αυτή την ημέρα</AlertTitle>
          <AlertDescription>
            Οι ακολουθίες είναι διαθέσιμες από {dayMonthYear(COVERAGE_FROM)} έως {dayMonthYear(COVERAGE_TO)}.
          </AlertDescription>
        </Alert>
      )}

      {/* Πρώτα οι ακολουθίες: γι' αυτές ανοίγει κανείς την εφαρμογή. Τα στοιχεία της ημέρας από κάτω. */}
      <p className={`mb-2 mt-8 ${SECTION_TITLE}`}>Ακολουθίες</p>
      {tiles}

      <p className={`mb-2 mt-8 ${SECTION_TITLE}`}>Η ημέρα</p>
      {/* Με μια ματιά (και στην καρτέλα «Σήμερα»): δύο στήλες και στο κινητό. */}
      {/* Μία κάρτα με τέσσερα κελιά. Μία λεπτή γραμμή ανάμεσα, όχι διπλή. Τα γωνιακά κελιά έχουν τη στρογγύλευση της κάρτας,
          ώστε ο δακτύλιος εστίασης να μην κόβεται στις γωνίες. */}
      <Card className="grid grid-cols-1 gap-0 rounded-2xl border-line py-0 shadow-none *:border-line *:not-last:border-b sm:grid-cols-2 sm:*:not-last:border-b-0 sm:*:odd:border-r sm:*:nth-[-n+2]:border-b *:first:rounded-t-2xl *:last:rounded-b-2xl sm:*:first:rounded-tr-none sm:*:nth-2:rounded-tr-2xl sm:*:nth-3:rounded-bl-2xl sm:*:last:rounded-bl-none">
        <Fact icon={IconMusic} caption="Ήχος">
          {tone ? toneValue(tone) : 'Χωρίς ήχο'}
          {ctx.eothinon && <span className="font-normal text-ink-soft">, {eothinonName(ctx.eothinon)}</span>}
        </Fact>
        <Fact
          icon={IconFast}
          // Ετικέτα η περίοδος νηστείας (αν υπάρχει), τιμή τι τρώγεται. Της ημέρας του τίτλου (πολιτική ημέρα).
          caption={fastToday.period ?? 'Νηστεία'}
          onClick={onFast}
          part="fast"
        >
          {fastToday.text}
        </Fact>
        <Fact icon={IconCalendar} caption="Περίοδος">
          {ctx.lection}
        </Fact>
        <Fact icon={IconChurch} caption="Ναός" onClick={onChurch} busy={churchSearching && !ctx.church}>
          {ctx.church?.name ?? <span className="font-normal text-ink-soft">{churchSearching ? 'Αναζήτηση ναού…' : 'Επιλογή ναού'}</span>}
        </Fact>
      </Card>

      </div>
      </div>
    </header>
  );
}
