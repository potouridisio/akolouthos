import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { ComponentType } from 'react';
import { Card } from '@/components/ui/card';
import { BADGE, Button, HEADING, IconButton, IconCalendar, IconChevron, IconToday, IconChurch, IconFast, IconMusic, IconSettings, IconSpinner, LABEL, Logo, MOTION, SECTION_TITLE, TapTip, VALUE } from './kit';

import { dayMonth, dayMonthShort, eothinonName, fastFor, startOfDay, toneName, weekdayName } from '../calendar';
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
        <TapTip text={children} onlyIfTruncated passive={!!onClick}>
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

/**
 * Πίνακας «Σήμερα»: η ημέρα (μνήμη, ήχος, νηστεία, περίοδος, ναός) και οι ακολουθίες της ως πλακίδια.
 * Από κάτω ακολουθεί η ανάγνωση της επιλεγμένης ακολουθίας.
 */
/** Η ημέρα πάντα σε μία γραμμή, με τα ίδια γράμματα: αν δε χωρά («Παρασκευή 25 Σεπτεμβρίου» στο κινητό), σύντομος ο μήνας. */
function DayTitle({ day }: { day: Date }) {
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
    <h1 ref={title} className="relative whitespace-nowrap font-display text-3xl font-bold leading-tight sm:text-4xl">
      <span className="text-brand">{weekdayName(day)}</span> <span>{short ? dayMonthShort(day) : dayMonth(day)}</span>
      {/* Αόρατο, μόνο για μέτρηση: το πλάτος με ολόκληρο τον μήνα. */}
      <span aria-hidden="true" className="invisible absolute inset-0 overflow-hidden">
        <span ref={full} data-text={text} className="inline-block before:content-[attr(data-text)]" />
      </span>
    </h1>
  );
}

export function Header({ ctx, now, testMode, pinned = false, onToday, tiles, onFast, onChurch, churchSearching = false, onSettings }: Props) {
  // Η νηστεία αφορά την πολιτική ημέρα (την τροφή σήμερα), όχι τη λειτουργική.
  const fastToday = fastFor(startOfDay(now));
  const [fastPeriod, fastLevel] = fastToday.label.includes(' · ') ? fastToday.label.split(' · ') : [null, fastToday.label];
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
            {/* Στο κινητό το «Σήμερα» εδώ: δίπλα στην ημερομηνία την έσπαγε σε δύο γραμμές. (Κάτω από 360px μόνο το εικονίδιο.) */}
            {pinned && (
              <Button data-part="today" aria-label="Σήμερα" onClick={onToday} className="sm:hidden">
                <IconToday />
                <span className="max-[359px]:hidden">Σήμερα</span>
              </Button>
            )}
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
      {/* Επικεφαλίδα: η ημέρα σε μία γραμμή («Τρίτη 1 Δεκεμβρίου»), από κάτω οι μνήμες. Δεξιά η επιστροφή στο σήμερα. */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <DayTitle day={now} />
          <MemoryLine commemorations={ctx.commemorations} className="mt-2 text-base" />
        </div>
        {testMode && <span className={`mt-2 flex-none ${BADGE}`}>δοκιμή</span>}
        {/* Άλλη ημέρα από τη σημερινή: δεξιά του τίτλου «Σήμερα» (στο κινητό πάνω, δίπλα στις ρυθμίσεις). */}
        {pinned && (
          <Button data-part="today" onClick={onToday} className="flex-none max-sm:hidden sm:mt-1">
            <IconToday />
            Σήμερα
          </Button>
        )}
      </div>

      {/* Με μια ματιά (και στην καρτέλα «Σήμερα»): δύο στήλες και στο κινητό. */}
      {/* Μία κάρτα με τέσσερα κελιά. Μία λεπτή γραμμή ανάμεσα, όχι διπλή. Τα γωνιακά κελιά έχουν τη στρογγύλευση της κάρτας,
          ώστε ο δακτύλιος εστίασης να μην κόβεται στις γωνίες. */}
      <Card className="mt-6 grid grid-cols-1 gap-0 rounded-2xl border-line py-0 shadow-none *:border-line *:not-last:border-b sm:grid-cols-2 sm:*:not-last:border-b-0 sm:*:odd:border-r sm:*:nth-[-n+2]:border-b *:first:rounded-t-2xl *:last:rounded-b-2xl sm:*:first:rounded-tr-none sm:*:nth-2:rounded-tr-2xl sm:*:nth-3:rounded-bl-2xl sm:*:last:rounded-bl-none">
        <Fact icon={IconMusic} caption="Ήχος">
          {ctx.tone ? toneName(ctx.tone) : 'Χωρίς ήχο'}
          {ctx.eothinon && <span className="font-normal text-ink-soft"> · {eothinonName(ctx.eothinon)}</span>}
        </Fact>
        <Fact
          icon={IconFast}
          // Ετικέτα η περίοδος νηστείας (αν υπάρχει), τιμή τι τρώγεται. Της ημέρας του τίτλου (πολιτική ημέρα).
          caption={fastPeriod ?? 'Νηστεία'}
          onClick={onFast}
          part="fast"
        >
          {fastLevel}
        </Fact>
        <Fact icon={IconCalendar} caption="Περίοδος">
          {ctx.lection}
        </Fact>
        <Fact icon={IconChurch} caption="Ναός" onClick={onChurch} busy={churchSearching && !ctx.church}>
          {ctx.church?.name ?? <span className="font-normal text-ink-soft">{churchSearching ? 'Αναζήτηση ναού…' : 'Επιλογή ναού'}</span>}
        </Fact>
      </Card>

      <p className={`mb-2 mt-8 ${SECTION_TITLE}`}>Ακολουθίες</p>
      {tiles}
      </div>
      </div>
    </header>
  );
}
