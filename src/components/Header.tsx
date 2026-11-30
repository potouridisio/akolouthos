import type { ReactNode } from 'react';
import { eothinonName, fastFor, formatLong, startOfDay, toneName } from '../calendar';
import type { DayContext } from '../typikon';
import type { NativityFastPractice } from '../calendar/fasting';
import type { Service } from '../data/types';
import { formatTime } from '../lib/format';
import { IconButton, IconSliders, Logo } from './ui';

const WEEKDAYS_SHORT = ['Κυρ', 'Δευ', 'Τρ', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ'];

interface Props {
  service: Service;
  ctx: DayContext;
  now: Date;
  testMode: boolean;
  onSettings: () => void;
  nativityFast?: NativityFastPractice;
  /** Τα πλακίδια των ακολουθιών. */
  tiles: ReactNode;
}

/**
 * Πίνακας «Σήμερα»: η ημέρα (μνήμη, ήχος, νηστεία) και οι ακολουθίες της ως πλακίδια.
 * Από κάτω ακολουθεί η ανάγνωση της επιλεγμένης ακολουθίας.
 */
export function Header({ service, ctx, now, testMode, onSettings, nativityFast, tiles }: Props) {
  const evening = service.id === 'vespers' || service.id === 'compline';
  // Η νηστεία αφορά την πολιτική ημέρα (την τροφή σήμερα), όχι τη λειτουργική.
  const fastToday = fastFor(startOfDay(now), nativityFast);
  return (
    <header data-part="header" className="px-4 pb-4 pt-safe">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-base font-bold tracking-tight">
          <Logo className="size-8" />
          Ακόλουθος
        </p>
        <div className="flex gap-2">
          <IconButton onClick={onSettings} aria-label="Ρυθμίσεις">
            <IconSliders />
          </IconButton>
        </div>
      </div>

      <p className="mt-6 text-sm font-semibold text-brand">
        Σήμερα · {formatTime(now)}
        {testMode && <span className="ml-2 rounded-full bg-gold-bg px-2 py-0.5 text-xs">δοκιμή</span>}
      </p>
      <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight">{formatLong(now)}</h1>
      <p className="mt-2 text-base leading-snug text-ink-soft">{ctx.commemorations.join(' · ')}</p>

      {/* Με μια ματιά: ήχος και νηστεία (το ανάγνωσμα φαίνεται στη Λειτουργία, ο ναός στις Ρυθμίσεις). */}
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        <span className="font-semibold text-ink">
          {ctx.tone ? toneName(ctx.tone) : 'Χωρίς ήχο της Οκτωήχου'}
          {ctx.eothinon && ` · ${eothinonName(ctx.eothinon)}`}
        </span>
        <span className="mx-2 text-line">|</span>
        <span data-part="fast">
          {testMode ? `Νηστεία ${WEEKDAYS_SHORT[now.getDay()]} ${now.getDate()}/${now.getMonth() + 1}` : 'Σήμερα'}: {fastToday.label}
        </span>
      </p>

      <p className="mb-2 mt-6 text-sm font-bold">Ακολουθίες</p>
      {tiles}
      {evening && <p className="mt-3 text-sm font-semibold text-brand">Λειτουργική ημέρα: {formatLong(ctx.date)}</p>}
    </header>
  );
}
