import type { ReactNode } from 'react';
import { CalendarDays, Church, Music, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { Button, IconButton, IconSliders, Logo, MOTION } from './kit';
import { dayMonth, eothinonName, fastFor, formatLong, startOfDay, toneName, weekdayName } from '../calendar';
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
  const body = (
    <>
      <Icon className="mt-1 size-4 flex-none text-brand" strokeWidth={1.75} aria-hidden="true" />
      <span className="flex min-w-0 flex-col">
        <span className="font-serif text-base font-semibold text-ink-soft">{caption}</span>
        <span className="text-sm font-semibold leading-snug text-ink">{children}</span>
      </span>
    </>
  );
  const box = 'flex items-start gap-2 rounded-xl border bg-card px-3 py-2 text-left shadow-xs';
  return onClick ? (
    <button type="button" data-part={part} onClick={onClick} className={`${box} cursor-pointer hover:border-gold-line hover:bg-gold-bg ${MOTION}`}>
      {body}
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
export function Header({ service, ctx, now, testMode, pinned = false, onToday, tiles, onFast, onChurch, onSettings }: Props) {
  const evening = service.id === 'vespers' || service.id === 'compline';
  // Η νηστεία αφορά την πολιτική ημέρα (την τροφή σήμερα), όχι τη λειτουργική.
  const fastToday = fastFor(startOfDay(now));
  const [fastPeriod, fastLevel] = fastToday.label.includes(' · ') ? fastToday.label.split(' · ') : [null, fastToday.label];
  return (
    <header data-part="header">
      {/* Γραμμή εφαρμογής σε όλο το πλάτος: λογότυπο και ρυθμίσεις (κυλά μαζί με τη σελίδα). */}
      <div className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top,0px))]">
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
      <div className="border-b border-line bg-paper-2">
      {/* Ίδιο κενό πάνω και κάτω (32px)· ανάμεσα στα μέρη πολλαπλάσια του 8. */}
      <div className="mx-auto max-w-3xl px-4 py-8">
      {/* Επικεφαλίδα: η ημέρα σε μία γραμμή («Τρίτη 1 Δεκεμβρίου»), από κάτω οι μνήμες· δεξιά η επιστροφή στο σήμερα. */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-serif text-3xl font-bold leading-tight sm:text-4xl">
            <span className="text-brand">{weekdayName(now)}</span> <span className="whitespace-nowrap">{dayMonth(now)}</span>
          </h1>
          {/* Εσπερινός/Απόδειπνο: ανήκουν στην επόμενη ημέρα, της οποίας είναι και οι μνήμες από κάτω. */}
          {evening && <p className="mt-2 text-sm font-semibold text-brand">Λειτουργική ημέρα: {formatLong(ctx.date)}</p>}
          {ctx.commemorations.length > 0 && <p className={`${evening ? 'mt-1' : 'mt-2'} text-base leading-snug text-ink-soft`}>{ctx.commemorations.join(' · ')}</p>}
        </div>
        {testMode && <span className="mt-2 flex-none rounded-lg bg-gold-bg px-2 py-0.5 text-xs font-semibold text-brand">δοκιμή</span>}
        {pinned && (
          <Button variant="outline" data-part="today" onClick={onToday} className="flex-none bg-card">
            Σήμερα
          </Button>
        )}
      </div>

      {/* Με μια ματιά (και στην καρτέλα «Σήμερα»): δύο στήλες και στο κινητό. */}
      <div className="mt-6 grid grid-cols-2 gap-2">
        <Fact icon={Music} caption="Ήχος">
          {ctx.tone ? toneName(ctx.tone).replace(/^Ήχος /, '') : 'Χωρίς ήχο'}
          {ctx.eothinon && <span className="font-normal text-ink-soft"> · {eothinonName(ctx.eothinon)}</span>}
        </Fact>
        <Fact
          icon={UtensilsCrossed}
          // Η νηστεία είναι της ημέρας του τίτλου (πολιτική ημέρα), γι' αυτό χωρίς ημερομηνία εδώ.
          caption="Νηστεία"
          onClick={onFast}
          part="fast"
        >
          {fastLevel}
          {fastPeriod && <span className="block text-xs font-normal text-ink-soft">{fastPeriod}</span>}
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
