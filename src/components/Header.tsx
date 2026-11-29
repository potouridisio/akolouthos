import { eothinonName, formatLong, toneName } from '../calendar';
import type { DayContext } from '../typikon';
import type { Service } from '../data/types';
import { formatTime } from '../lib/format';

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
  return (
    <header className="header">
      <div className="header-top">
        <h1 className="header-title">{service.title}</h1>
        <div className="header-actions">
          <button type="button" className="icon-btn" onClick={onChurch} aria-label="Ναός">
            ⛪
          </button>
          <button type="button" className="icon-btn" onClick={onSettings} aria-label="Ρυθμίσεις">
            ⚙
          </button>
        </div>
      </div>
      <div className="header-date">
        {formatLong(now)} · {formatTime(now)}
        {testMode && <span className="badge">δοκιμή</span>}
      </div>
      {evening && <div className="header-liturgical">Λειτουργική ημέρα: {formatLong(ctx.date)}</div>}
      <div className="header-feast">{ctx.commemorations.join(' · ')}</div>
      <div className="header-meta">
        {ctx.tone ? <span>{toneName(ctx.tone)}</span> : <span>Χωρίς ήχο της Οκτωήχου</span>}
        {ctx.eothinon && <span>{eothinonName(ctx.eothinon)}</span>}
        <span>{ctx.fast.label}</span>
        <span>{ctx.lection}</span>
        {ctx.church && <span>Ναός: {ctx.church.name}</span>}
      </div>
    </header>
  );
}
