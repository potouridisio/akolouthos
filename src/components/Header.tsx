import type { ReactNode } from 'react';
import { AnimCalendar, AnimChevronRight, AnimChurch, AnimMusic, AnimSettings, AnimUtensils, useIconHover, type AnimatedIcon } from '@/components/ui/animated';
import { BADGE, Button, HEADING, IconButton, LABEL, Logo, MOTION, SECTION_TITLE, VALUE } from './kit';

import { dayMonth, eothinonName, fastFor, startOfDay, toneName, weekdayName } from '../calendar';
import type { DayContext } from '../typikon';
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
  /** Ανοίγει τις ρυθμίσεις. */
  onSettings?: () => void;
}

/** Ένα στοιχείο της ημέρας: εικονίδιο, μικρή ετικέτα και τιμή (κουμπί όταν ανοίγει κάτι). */
function Fact({ icon: Icon, caption, children, onClick, part }: { icon: AnimatedIcon; caption: string; children: ReactNode; onClick?: () => void; part?: string }) {
  // Το εικονίδιο (και το βέλος) κινούνται όταν ο δείκτης περνά από το κελί, μόνο όταν αυτό πατιέται (ενέργεια).
  const hover = useIconHover(2);
  // Ετικέτα και τιμή· τα κελιά της ίδιας σειράς έχουν ίσο ύψος (το grid τα τεντώνει).
  const body = (
    <>
      <Icon ref={hover.ref(0)} size={16} className="mt-0.5 text-brand" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 hyphens-auto">
        <span className={`${LABEL} leading-snug`}>{caption}</span>
        <span className={`leading-snug ${VALUE}`}>{children}</span>
      </span>
    </>
  );
  const box = 'flex h-full items-start gap-2 bg-card px-4 py-4 text-left sm:py-5';
  return onClick ? (
    // Πατιέται: βέλος δεξιά (όπως στις λίστες) και χρώμα στο πέρασμα του δείκτη.
    <button type="button" data-part={part} onClick={onClick} {...hover.handlers} className={`group ${box} cursor-pointer hover:bg-gold-bg ${MOTION}`}>
      {body}
      <AnimChevronRight ref={hover.ref(1)} size={16} className={`flex-none self-center text-ink-soft group-hover:text-brand ${MOTION}`} />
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
export function Header({ ctx, now, testMode, pinned = false, onToday, tiles, onFast, onChurch, onSettings }: Props) {
  // Η νηστεία αφορά την πολιτική ημέρα (την τροφή σήμερα), όχι τη λειτουργική.
  const fastToday = fastFor(startOfDay(now));
  const [fastPeriod, fastLevel] = fastToday.label.includes(' · ') ? fastToday.label.split(' · ') : [null, fastToday.label];
  return (
    <header data-part="header">
      {/* Γραμμή εφαρμογής σε όλο το πλάτος: λογότυπο και ρυθμίσεις (κυλά μαζί με τη σελίδα). */}
      <div className="border-b border-line bg-card">
        <div className="flex h-[calc(4rem+env(safe-area-inset-top,0px))] items-center justify-between gap-4 px-4 pt-[env(safe-area-inset-top,0px)] sm:px-6">
          <p className={`flex items-center gap-2 ${HEADING}`}>
            <Logo className="size-9" />
            Ακόλουθος
          </p>
          {onSettings && (
            <IconButton onClick={onSettings} aria-label="Ρυθμίσεις" icon={AnimSettings} />
          )}
        </div>
      </div>

      {/* Η ημέρα και οι ακολουθίες: ζώνη σε όλο το πλάτος, με το περιεχόμενο στη στήλη των κειμένων. */}
      <div className="hero-pattern border-b border-line bg-paper-2">
      {/* Ίδιο κενό πάνω και κάτω (48px, 64px σε μεγάλη οθόνη)· ανάμεσα στα μέρη πολλαπλάσια του 8. */}
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      {/* Επικεφαλίδα: η ημέρα σε μία γραμμή («Τρίτη 1 Δεκεμβρίου»), από κάτω οι μνήμες· δεξιά η επιστροφή στο σήμερα. */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
            <span className="text-brand">{weekdayName(now)}</span> <span className="whitespace-nowrap">{dayMonth(now)}</span>
          </h1>
          {ctx.commemorations.length > 0 && <p className="mt-2 text-base leading-snug text-ink-soft">{ctx.commemorations.join(' · ')}</p>}
        </div>
        {testMode && <span className={`mt-2 flex-none ${BADGE}`}>δοκιμή</span>}
        {pinned && (
          <Button variant="outline" data-part="today" onClick={onToday} className="flex-none bg-card">
            Σήμερα
          </Button>
        )}
      </div>

      {/* Με μια ματιά (και στην καρτέλα «Σήμερα»): δύο στήλες και στο κινητό. */}
      {/* Μία κάρτα με τέσσερα κελιά· μία λεπτή γραμμή ανάμεσα (δεξιά στα αριστερά κελιά, κάτω στα πάνω), όχι διπλή. */}
      <div className="mt-6 grid grid-cols-1 overflow-hidden rounded-2xl border border-line bg-card *:border-line *:not-last:border-b sm:grid-cols-2 sm:*:not-last:border-b-0 sm:*:odd:border-r sm:*:nth-[-n+2]:border-b">
        <Fact icon={AnimMusic} caption="Ήχος">
          {ctx.tone ? toneName(ctx.tone) : 'Χωρίς ήχο'}
          {ctx.eothinon && <span className="font-normal text-ink-soft"> · {eothinonName(ctx.eothinon)}</span>}
        </Fact>
        <Fact
          icon={AnimUtensils}
          // Ετικέτα η περίοδος νηστείας (αν υπάρχει), τιμή τι τρώγεται. Της ημέρας του τίτλου (πολιτική ημέρα).
          caption={fastPeriod ?? 'Νηστεία'}
          onClick={onFast}
          part="fast"
        >
          {fastLevel}
        </Fact>
        <Fact icon={AnimCalendar} caption="Περίοδος">
          {ctx.lection}
        </Fact>
        <Fact icon={AnimChurch} caption="Ναός" onClick={onChurch}>
          {ctx.church?.name ?? <span className="font-normal text-ink-soft">Επιλογή ναού</span>}
        </Fact>
      </div>

      <p className={`mb-2 mt-8 ${SECTION_TITLE}`}>Ακολουθίες</p>
      {tiles}
      </div>
      </div>
    </header>
  );
}
