import { Modal } from './modal';
import { Card, Hint } from './kit';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { isNative } from '../lib/native';

/** Το εορτολόγιο ως αρχείο ημερολογίου (φτιάχνεται σε κάθε build: scripts/prerender.mjs). */
const HOST = 'akolouthos.gr';
const FILE = '/eortologio.ics';
const WEBCAL = `webcal://${HOST}${FILE}`;
const GOOGLE = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(WEBCAL)}`;

/** Σύνδεσμος με την όψη του κουμπιού της εφαρμογής (Button: outline, σε κάρτα). */
const LINK = cn(buttonVariants({ variant: 'outline' }), 'w-full justify-start bg-card');

/**
 * «Προσθήκη στο ημερολόγιο»: συνδρομή στο εορτολόγιο από το ημερολόγιο του κινητού ή του υπολογιστή (ενημερώνεται μόνο
 * του), ή λήψη του αρχείου.
 */
export function CalendarExport({ open = true, onClose }: { open?: boolean; onClose: () => void }) {
  return (
    <Modal open={open} title="Προσθήκη στο ημερολόγιο" onClose={onClose} size="narrow">
      <Card title="Εορτολόγιο">
        <Hint>Οι μνήμες κάθε ημέρας και η νηστεία, στο ημερολόγιό σας. Ενημερώνεται μόνο του.</Hint>
        <a href={GOOGLE} target="_blank" rel="noopener noreferrer" className={LINK}>
          Google Calendar (Android)
        </a>
        <a href={WEBCAL} className={LINK}>
          Apple, Outlook (iPhone, Mac, Windows)
        </a>
        {/* (Μέσα στην εφαρμογή κινητού το WebView δεν κατεβάζει αρχεία.) */}
        {!isNative && (
          <a href={FILE} download="eortologio.ics" className={LINK}>
            Λήψη αρχείου (.ics)
          </a>
        )}
      </Card>
    </Modal>
  );
}
