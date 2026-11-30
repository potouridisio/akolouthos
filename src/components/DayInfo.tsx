import type { ReactNode } from 'react';
import { eothinonName, fastFor, formatLong, startOfDay, toneName } from '../calendar';
import type { NativityFastPractice } from '../calendar/fasting';
import type { DayContext } from '../typikon';
import { Modal } from './Modal';

interface Props {
  ctx: DayContext;
  now: Date;
  nativityFast?: NativityFastPractice;
  onClose: () => void;
  onChurch: () => void;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="border-b border-line py-4 last:border-b-0">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft">{label}</p>
      <div className="mt-1 text-sm font-semibold leading-snug">{children}</div>
    </div>
  );
}

/** Καρτέλα «Σήμερα»: όλες οι πληροφορίες της ημέρας, διαθέσιμες από τη σταθερή μπάρα σε κάθε σημείο της ανάγνωσης. */
export function DayInfo({ ctx, now, nativityFast, onClose, onChurch }: Props) {
  const fast = fastFor(startOfDay(now), nativityFast);
  return (
    <Modal title="Σήμερα" onClose={onClose}>
      <div className="rounded-2xl bg-card px-4 py-1 ring-1 ring-line">
        <Row label="Ημερομηνία">{formatLong(now)}</Row>
        <Row label="Μνήμη">{ctx.commemorations.join(' · ')}</Row>
        <Row label="Οκτώηχος">
          {ctx.tone ? toneName(ctx.tone) : 'Χωρίς ήχο της Οκτωήχου'}
          {ctx.eothinon && ` · ${eothinonName(ctx.eothinon)}`}
        </Row>
        <Row label="Ανάγνωσμα">{ctx.lection}</Row>
        <Row label="Νηστεία">{fast.label}</Row>
        <Row label="Ναός">
          <div className="flex items-center justify-between gap-4">
            <span className="min-w-0 truncate">{ctx.church?.name ?? 'Δεν έχει επιλεγεί ναός'}</span>
            <button type="button" onClick={onChurch} className="flex-none text-sm font-semibold text-brand">
              {ctx.church ? 'Αλλαγή' : 'Επιλογή'}
            </button>
          </div>
        </Row>
      </div>
    </Modal>
  );
}
