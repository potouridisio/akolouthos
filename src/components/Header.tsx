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

/** Κεφαλίδα (όπως ο «μεγάλος τίτλος» του iPhone): ημερομηνία, ακολουθία, μνήμη και στοιχεία της ημέρας. */
export function Header({ service, ctx, now, testMode, onSettings, onChurch, nativityFast }: Props) {
  const evening = service.id === 'vespers' || service.id === 'compline';
  // Η νηστεία αφορά την πολιτική ημέρα (την τροφή σήμερα), όχι τη λειτουργική.
  const fastToday = fastFor(startOfDay(now), nativityFast);
  return (
    <header data-part="header" className="px-4 pb-2 pt-safe text-ink">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-base font-bold tracking-tight">
          <Logo className="size-8 rounded-xl" />
          Ακόλουθος
        </p>
        <div className="flex gap-2">
          <IconButton onClick={onChurch} aria-label="Ναός">
            <IconChurch />
          </IconButton>
          <IconButton onClick={onSettings} aria-label="Ρυθμίσεις">
            <IconSliders />
          </IconButton>
        </div>
      </div>

      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-ink-soft">
        {formatLong(now)} · {formatTime(now)}
        {testMode && <span className="ml-2 rounded-full bg-gold-bg px-2 py-0.5 normal-case tracking-normal text-gold ring-1 ring-gold-line/50">δοκιμή</span>}
      </p>
      <h1 className="mt-1 text-4xl font-bold leading-tight tracking-tight">{service.title}</h1>
      {evening && <p className="mt-1 text-sm font-semibold text-brand">Λειτουργική ημέρα: {formatLong(ctx.date)}</p>}
      <p className="mt-1.5 font-serif text-lg leading-snug text-ink-soft">{ctx.commemorations.join(' · ')}</p>

      <div className="no-scrollbar -mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4">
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
