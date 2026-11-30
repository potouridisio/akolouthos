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

/** Κεφαλίδα: λουλακί «εξώφυλλο» με το λογότυπο, την ακολουθία, τη μνήμη και τα στοιχεία της ημέρας. */
export function Header({ service, ctx, now, testMode, onSettings, onChurch, nativityFast }: Props) {
  const evening = service.id === 'vespers' || service.id === 'compline';
  // Η νηστεία αφορά την πολιτική ημέρα (την τροφή σήμερα), όχι τη λειτουργική.
  const fastToday = fastFor(startOfDay(now), nativityFast);
  return (
    <header data-part="header" className="rounded-b-3xl bg-byz px-4 pb-5 pt-safe text-byz-ink shadow-lg">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2.5 text-base font-semibold tracking-wide">
          <Logo className="size-8 rounded-lg ring-1 ring-white/15" />
          Ακόλουθος
        </p>
        <div className="flex gap-2">
          <IconButton tone="onDark" onClick={onChurch} aria-label="Ναός">
            <IconChurch />
          </IconButton>
          <IconButton tone="onDark" onClick={onSettings} aria-label="Ρυθμίσεις">
            <IconSliders />
          </IconButton>
        </div>
      </div>

      <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-flame">
        {formatLong(now)} · {formatTime(now)}
        {testMode && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 normal-case tracking-normal">δοκιμή</span>}
      </p>
      <h1 className="mt-1.5 font-serif text-3xl font-semibold leading-tight sm:text-4xl">{service.title}</h1>
      {evening && <p className="mt-1 text-sm font-medium text-flame">Λειτουργική ημέρα: {formatLong(ctx.date)}</p>}
      <p className="mt-2 font-serif text-base leading-snug opacity-90 sm:text-lg">{ctx.commemorations.join(' · ')}</p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        <Pill tone="onDark">{ctx.tone ? toneName(ctx.tone) : 'Χωρίς ήχο της Οκτωήχου'}</Pill>
        {ctx.eothinon && <Pill tone="onDark">{eothinonName(ctx.eothinon)}</Pill>}
        <Pill tone="onDark" data-part="fast">
          {testMode ? `Νηστεία ${WEEKDAYS_SHORT[now.getDay()]} ${now.getDate()}/${now.getMonth() + 1}` : 'Σήμερα'}: {fastToday.label}
        </Pill>
        <Pill tone="onDark">{ctx.lection}</Pill>
        {ctx.church && <Pill tone="onDark">{ctx.church.name}</Pill>}
      </div>
    </header>
  );
}
