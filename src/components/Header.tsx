import { eothinonName, fastFor, formatLong, startOfDay, toneName } from '../calendar';
import type { DayContext } from '../typikon';
import type { NativityFastPractice } from '../calendar/fasting';
import type { Service } from '../data/types';
import { formatTime } from '../lib/format';
import { IconButton, IconChurch, IconSliders, Logo, Pill } from './ui';

const WEEKDAYS_SHORT = ['Κυρ', 'Δευ', 'Τρ', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ'];

interface Props {
  service: Service;
  ctx: DayContext;
  now: Date;
  testMode: boolean;
  onSettings: () => void;
  onChurch: () => void;
  nativityFast?: NativityFastPractice;
}

export function Header({ service, ctx, now, testMode, onSettings, onChurch, nativityFast }: Props) {
  const evening = service.id === 'vespers' || service.id === 'compline';
  // Η νηστεία αφορά την πολιτική ημέρα (την τροφή σήμερα), όχι τη λειτουργική.
  const fastToday = fastFor(startOfDay(now), nativityFast);
  return (
    <header
      data-part="header"
      className="bg-paper px-4 pb-3 pt-safe text-ink"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="mb-1.5 flex items-center gap-2 text-sm font-semibold tracking-wide text-brand">
            <Logo className="size-6" />
            Ακόλουθος
          </p>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">
            {formatLong(now)} · {formatTime(now)}
            {testMode && <span className="ml-2 rounded-full bg-gold-bg px-2 py-0.5 normal-case text-gold ring-1 ring-gold-line/50">δοκιμή</span>}
          </p>
          <h1 className="mt-0.5 font-serif text-2xl font-semibold leading-tight tracking-tight text-brand sm:text-3xl">{service.title}</h1>
        </div>
        <div className="flex gap-2 pt-1">
          <IconButton onClick={onChurch} aria-label="Ναός">
            <IconChurch />
          </IconButton>
          <IconButton onClick={onSettings} aria-label="Ρυθμίσεις">
            <IconSliders />
          </IconButton>
        </div>
      </div>
      {evening && <p className="mt-1 text-sm font-medium text-gold">Λειτουργική ημέρα: {formatLong(ctx.date)}</p>}
      <p className="mt-1.5 font-serif text-base leading-snug text-ink sm:text-lg">{ctx.commemorations.join(' · ')}</p>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <Pill>{ctx.tone ? toneName(ctx.tone) : 'Χωρίς ήχο της Οκτωήχου'}</Pill>
        {ctx.eothinon && <Pill>{eothinonName(ctx.eothinon)}</Pill>}
        <Pill data-part="fast">
          {testMode ? `Νηστεία ${WEEKDAYS_SHORT[now.getDay()]} ${now.getDate()}/${now.getMonth() + 1}` : 'Σήμερα'}: {fastToday.label}
        </Pill>
        <Pill>{ctx.lection}</Pill>
        {ctx.church && <Pill>{ctx.church.name}</Pill>}
      </div>
    </header>
  );
}
