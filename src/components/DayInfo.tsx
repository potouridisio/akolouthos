import type { ReactNode } from 'react';
import { eothinonName, fastFor, formatLong, startOfDay, toneName } from '../calendar';
import type { NativityFastPractice } from '../calendar/fasting';
import type { DayContext } from '../typikon';
import { Modal } from './Modal';
import { Button } from './kit';

interface Props {
  ctx: DayContext;
  now: Date;
  nativityFast?: NativityFastPractice;
  onClose: () => void;
  onChurch: () => void;
  /** Ανοίγει το ημερολόγιο νηστείας. */
  onFast: () => void;
}

function Row({ label, children, action }: { label: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center gap-4 border-b border-line py-4 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="font-serif text-base font-semibold text-ink-soft">{label}</p>
        <div className="mt-1 text-sm font-semibold leading-snug">{children}</div>
      </div>
      {action}
    </div>
  );
}

/** Καρτέλα «Σήμερα»: όλες οι πληροφορίες της ημέρας, διαθέσιμες από τη σταθερή μπάρα σε κάθε σημείο της ανάγνωσης. */
export function DayInfo({ ctx, now, nativityFast, onClose, onChurch, onFast }: Props) {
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
        <Row
          label="Νηστεία"
          action={
            <Button variant="secondary" onClick={onFast} className="flex-none">
              Ημερολόγιο
            </Button>
          }
        >
          {fast.label}
        </Row>
        <Row
          label="Ναός"
          action={
            <Button onClick={onChurch} className="flex-none">
              {ctx.church ? 'Αλλαγή' : 'Επιλογή'}
            </Button>
          }
        >
          <span className="block truncate">{ctx.church?.name ?? 'Δεν έχει επιλεγεί ναός'}</span>
        </Row>
      </div>
    </Modal>
  );
}
