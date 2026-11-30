import type { ReactNode } from 'react';
import { Logo } from './kit';
import { dayMonth, eothinonName, fastFor, formatLong, startOfDay, toneName, weekdayName } from '../calendar';
import type { DayContext } from '../typikon';
import type { NativityFastPractice } from '../calendar/fasting';
import type { Service } from '../data/types';

const WEEKDAYS_SHORT = ['Κυρ', 'Δευ', 'Τρ', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ'];

interface Props {
  service: Service;
  ctx: DayContext;
  now: Date;
  testMode: boolean;
  nativityFast?: NativityFastPractice;
  /** Τα πλακίδια των ακολουθιών. */
  tiles: ReactNode;
  /** Ανοίγει το ημερολόγιο νηστείας. */
  onFast: () => void;
}

/**
 * Πίνακας «Σήμερα»: η ημέρα (μνήμη, ήχος, νηστεία) και οι ακολουθίες της ως πλακίδια.
 * Από κάτω ακολουθεί η ανάγνωση της επιλεγμένης ακολουθίας.
 */
export function Header({ service, ctx, now, testMode, nativityFast, tiles, onFast }: Props) {
  const evening = service.id === 'vespers' || service.id === 'compline';
  // Η νηστεία αφορά την πολιτική ημέρα (την τροφή σήμερα), όχι τη λειτουργική.
  const fastToday = fastFor(startOfDay(now), nativityFast);
  return (
    <header data-part="header" className="px-4 pb-4 pt-safe">
      {/* Λογότυπο: μόνο στην κορυφή (κυλά μαζί με τη σελίδα). */}
      <p className="flex items-center gap-2 font-serif text-lg font-bold">
        <Logo className="size-10" />
        Ακόλουθος
      </p>

      <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-brand">
        {weekdayName(now)}
        {testMode && <span className="ml-2 rounded-lg bg-gold-bg px-2 py-0.5 text-xs normal-case tracking-normal">δοκιμή</span>}
      </p>
      <h1 className="mt-0.5 font-serif text-4xl font-bold leading-tight">{dayMonth(now)}</h1>
      <p className="mt-2 text-base leading-snug text-ink-soft">{ctx.commemorations.join(' · ')}</p>

      {/* Με μια ματιά: ήχος, νηστεία, ανάγνωσμα, ναός (όλα και στην καρτέλα «Σήμερα» από τη σταθερή μπάρα). */}
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">
        <span className="font-semibold text-ink">
          {ctx.tone ? toneName(ctx.tone) : 'Χωρίς ήχο της Οκτωήχου'}
          {ctx.eothinon && ` · ${eothinonName(ctx.eothinon)}`}
        </span>
        <span className="mx-2 text-line">|</span>
        {/* Με πάτημα: ημερολόγιο νηστείας. */}
        <button type="button" data-part="fast" onClick={onFast} className="cursor-pointer text-left underline decoration-line decoration-dotted underline-offset-4 hover:text-ink">
          {testMode ? `Νηστεία ${WEEKDAYS_SHORT[now.getDay()]} ${now.getDate()}/${now.getMonth() + 1}` : 'Σήμερα'}: {fastToday.label}
        </button>
        <span className="mx-2 text-line">|</span>
        {ctx.lection}
        {ctx.church && (
          <>
            <span className="mx-2 text-line">|</span>
            {ctx.church.name}
          </>
        )}
      </p>

      <p className="mb-2 mt-6 font-serif text-lg font-bold">Ακολουθίες</p>
      {tiles}
      {evening && <p className="mt-4 text-sm font-semibold text-brand">Λειτουργική ημέρα: {formatLong(ctx.date)}</p>}
    </header>
  );
}
