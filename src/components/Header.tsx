import { eothinonName, fastFor, formatLong, startOfDay, toneName } from '../calendar';
import type { DayContext } from '../typikon';
import type { Service } from '../data/types';
import { formatTime } from '../lib/format';
import { IconButton, IconChurch, IconSliders, Pill } from './ui';

const WEEKDAYS_SHORT = ['Κυρ', 'Δευ', 'Τρ', 'Τετ', 'Πεμ', 'Παρ', 'Σαβ'];

interface Props {
  service: Service;
  ctx: DayContext;
  now: Date;
  testMode: boolean;
  onSettings: () => void;
  onChurch: () => void;
}

export function Header({ service, ctx, now, testMode, onSettings, onChurch }: Props) {
  const evening = service.id === 'vespers' || service.id === 'compline';
  // Η νηστεία αφορά την πολιτική ημέρα (την τροφή σήμερα), όχι τη λειτουργική.
  const fastToday = fastFor(startOfDay(now));
  return (
    <header
      data-part="header"
      className="border-b border-line/70 bg-paper px-4 pb-4 pt-safe text-ink"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">
            {formatLong(now)} · {formatTime(now)}
            {testMode && <span className="ml-2 rounded-full bg-gold-bg px-2 py-0.5 normal-case text-gold ring-1 ring-gold-line/50">δοκιμή</span>}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold leading-tight tracking-tight text-rubric">{service.title}</h1>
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
      <p className="mt-2 font-serif text-lg leading-snug text-ink">{ctx.commemorations.join(' · ')}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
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
