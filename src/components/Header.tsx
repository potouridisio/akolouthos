import type { ReactNode } from 'react';
import { CalendarDays, ChevronRight, Church, Music, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { Button, IconButton, IconSliders, Logo, MOTION } from './kit';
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
function Fact({ icon: Icon, caption, children, onClick, part }: { icon: LucideIcon; caption: string; children: ReactNode; onClick?: () => void; part?: string }) {
  // Ετικέτα και τιμή· τα κελιά μένουν ίσα γιατί όλες οι σειρές του grid έχουν το ίδιο ύψος (auto-rows-fr).
  const body = (
    <>
      <Icon className="mt-1 size-4 flex-none text-brand" strokeWidth={1.75} aria-hidden="true" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-serif text-base font-semibold leading-snug text-ink-soft">{caption}</span>
        <span className="text-sm font-semibold leading-snug text-ink">{children}</span>
      </span>
    </>
  );
  const box = 'flex h-full items-start gap-2 bg-card px-4 py-5 text-left';
  return onClick ? (
    // Πατιέται: βέλος δεξιά (όπως στις λίστες) και χρώμα στο πέρασμα του δείκτη.
    <button type="button" data-part={part} onClick={onClick} className={`group ${box} cursor-pointer hover:bg-gold-bg ${MOTION}`}>
      {body}
      <ChevronRight className={`size-4 flex-none self-center text-ink-soft group-hover:translate-x-0.5 group-hover:text-brand ${MOTION}`} strokeWidth={1.75} aria-hidden="true" />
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
          <p className="flex items-center gap-2 font-serif text-lg font-bold">
            <Logo className="size-9" />
            Ακόλουθος
          </p>
          {onSettings && (
            <IconButton onClick={onSettings} aria-label="Ρυθμίσεις">
              <IconSliders />
            </IconButton>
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
          <h1 className="font-serif text-3xl font-bold leading-tight sm:text-4xl">
            <span className="text-brand">{weekdayName(now)}</span> <span className="whitespace-nowrap">{dayMonth(now)}</span>
          </h1>
          {ctx.commemorations.length > 0 && <p className="mt-2 text-base leading-snug text-ink-soft">{ctx.commemorations.join(' · ')}</p>}
        </div>
        {testMode && <span className="mt-2 flex-none rounded-lg bg-gold-bg px-2 py-0.5 text-xs font-semibold text-brand">δοκιμή</span>}
        {pinned && (
          <Button variant="outline" data-part="today" onClick={onToday} className="flex-none bg-card">
            Σήμερα
          </Button>
        )}
      </div>

      {/* Με μια ματιά (και στην καρτέλα «Σήμερα»): δύο στήλες και στο κινητό. */}
      {/* Μία κάρτα με τέσσερα ίσα κελιά (λεπτές γραμμές ανάμεσα: το κενό του grid δείχνει το χρώμα της γραμμής). */}
      <div className="mt-6 grid auto-rows-fr grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-xs">
        <Fact icon={Music} caption="Ήχος">
          {ctx.tone ? toneName(ctx.tone) : 'Χωρίς ήχο'}
          {ctx.eothinon && <span className="font-normal text-ink-soft"> · {eothinonName(ctx.eothinon)}</span>}
        </Fact>
        <Fact
          icon={UtensilsCrossed}
          // Ετικέτα η περίοδος νηστείας (αν υπάρχει), τιμή τι τρώγεται. Της ημέρας του τίτλου (πολιτική ημέρα).
          caption={fastPeriod ?? 'Νηστεία'}
          onClick={onFast}
          part="fast"
        >
          {fastLevel}
        </Fact>
        <Fact icon={CalendarDays} caption="Περίοδος">
          {ctx.lection}
        </Fact>
        <Fact icon={Church} caption="Ναός" onClick={onChurch}>
          {ctx.church?.name ?? <span className="font-normal text-ink-soft">Επιλογή ναού</span>}
        </Fact>
      </div>

      <p className="mb-2 mt-8 font-serif text-lg font-bold">Ακολουθίες</p>
      {tiles}
      </div>
      </div>
    </header>
  );
}
