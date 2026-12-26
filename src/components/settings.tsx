import { useState } from 'react';
import { Tabs } from 'radix-ui';
import { el } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button as UIButton } from '@/components/ui/button';
import { Modal } from './modal';
import { Button, Choice, FieldLabel, FOCUS, Hint, IconCalendar, IconClose } from './kit';
import { ChurchSelect, PatronSelect } from './church-picker';
import { formatLong, startOfDay } from '../calendar';
import { COVERAGE_FROM, COVERAGE_TO } from '../lib/coverage';
import { feastById } from '../typikon/church';
import type { Settings as S, Theme } from '../hooks/use-settings';
import { canNotify, NOTIFY_HOURS, requestNotifyPermission, type NotifyMode } from '../lib/notifications';
import { isNative } from '../lib/native';

/** Αναγνωριστικό του «ναού» που ορίζεται μόνο από την εορτή του. */
const FEAST_CHURCH = 'feast:';

/** Καρτέλα: ενεργή με το ίδιο ήπιο στυλ επιλογής της εφαρμογής (petrol απόχρωση). */
const TAB =
  'h-8 cursor-pointer rounded-lg text-sm font-medium text-muted-foreground hover:text-ink data-[state=active]:bg-gold-bg data-[state=active]:text-brand';
/** Περιεχόμενο καρτέλας: με το δικό του ύψος (η σύντομη «Ανάγνωση» δεν κρατά το ύψος του «Περιεχομένου» ούτε κυλά).
    Μένει στη σελίδα (forceMount) και κρύβεται όταν δεν είναι ενεργό. */
const PANEL = 'flex flex-col gap-6 outline-none data-[state=inactive]:hidden';

/** Μεγέθη γραμμάτων (%): όσα επιτρέπει η εφαρμογή (85–150). */
const FONT_SIZES = [85, 90, 95, 100, 105, 110, 120, 130, 140, 150];

interface Props {
  open?: boolean;
  settings: S;
  update: (patch: Partial<S>) => void;
  /** Η ημέρα που φαίνεται (λειτουργική). */
  day: Date;
  /** Φαίνεται άλλη ημέρα από τη σημερινή. */
  pinned: boolean;
  /** Η πραγματική σημερινή ημέρα (στο ημερολόγιο ανενεργή: ισχύει από προεπιλογή). */
  today: Date;
  onPickDate: (date: Date) => void;
  onToday: () => void;
  onClose: () => void;
  /** Ανοίγει την επιλογή ναού. */
}

export function Settings({ open = true, settings, update, day, pinned, today, onPickDate, onToday, onClose }: Props) {
  const [pickDate, setPickDate] = useState(false);
  const [notifyDenied, setNotifyDenied] = useState<NotificationPermission | null>(null);
  /** Ο «ναός» είναι μόνο η εορτή του (από το πεδίο «Εορτή του Ναού»). */
  const feastOnly = !!settings.church?.id.startsWith(FEAST_CHURCH);
  return (
    <Modal open={open} title="Ρυθμίσεις" onClose={onClose} size="narrow">
      {/* Καρτέλες: «Περιεχόμενο» (ημέρα, ναός), «Ανάγνωση» (εμφάνιση) και, όπου υποστηρίζονται, «Ειδοποιήσεις». Η καθεμιά με
          το ύψος της. */}
      <Tabs.Root defaultValue="general">
      <Tabs.List aria-label="Ρυθμίσεις" className={`mb-4 grid gap-1 rounded-lg border bg-card p-1 ${canNotify ? 'grid-cols-3' : 'grid-cols-2'}`}>
        <Tabs.Trigger value="general" className={`${TAB} ${FOCUS}`}>
          Περιεχόμενο
        </Tabs.Trigger>
        <Tabs.Trigger value="reading" className={`${TAB} ${FOCUS}`}>
          Ανάγνωση
        </Tabs.Trigger>
        {canNotify && (
          <Tabs.Trigger value="notifications" className={`${TAB} ${FOCUS}`}>
            Ειδοποιήσεις
          </Tabs.Trigger>
        )}
      </Tabs.List>
      {/* Η στήλη μικραίνει ως το πλάτος του παραθύρου (minmax(0,1fr)): αλλιώς παίρνει το πλάτος του πλατύτερου
          περιεχομένου και βγαίνει από την οθόνη. */}
      <div className="grid grid-cols-[minmax(0,1fr)]">
      <Tabs.Content value="general" forceMount className={PANEL}>
      <FieldLabel label="Ημερομηνία">
        {(fieldId) => (
        <>
        {/* Μόνο ημέρα: η ακολουθία (Όρθρος, Εσπερινός…) διαλέγεται μετά από τα πλακίδια. */}
        {/* Ίδιο πεδίο με τον Ναό. Κενό (χωρίς επιλογή) = ακολουθεί τη σημερινή ημέρα. Με επιλεγμένη ημέρα, το Χ την
            καθαρίζει (και η εφαρμογή επιστρέφει στη σημερινή). */}
        <Popover open={pickDate} onOpenChange={setPickDate}>
          <PopoverAnchor asChild>
            <div className="relative">
              <PopoverTrigger asChild>
                <Button id={fieldId} className={`w-full justify-start font-normal ${pinned ? 'pr-12 has-[>svg]:pr-12' : ''}`}>
                  <IconCalendar className="text-muted-foreground" />
                  {pinned ? (
                    <span className="min-w-0 truncate">{formatLong(day)}</span>
                  ) : (
                    <span className="min-w-0 truncate text-muted-foreground">Σήμερα</span>
                  )}
                </Button>
              </PopoverTrigger>
              {pinned && (
                <UIButton
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Καθαρισμός ημερομηνίας"
                  onClick={onToday}
                  className="absolute top-1 right-1 text-muted-foreground"
                >
                  <IconClose />
                </UIButton>
              )}
            </div>
          </PopoverAnchor>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              locale={el}
              // Χωρίς επιλογή, επιλεγμένη είναι η σημερινή (αυτήν ακολουθεί η εφαρμογή). Η σημερινή επιστρέφει στη σημερινή,
              // όπως το Χ. (Πάτημα στην ήδη επιλεγμένη ημέρα: καμία αλλαγή.)
              selected={pinned ? day : today}
              defaultMonth={pinned ? day : today}
              // Μόνο οι ημέρες για τις οποίες έχουμε πηγή (GOA Digital Chant Stand).
              startMonth={COVERAGE_FROM}
              endMonth={COVERAGE_TO}
              disabled={{ before: COVERAGE_FROM, after: COVERAGE_TO }}
              onSelect={(date) => {
                if (date) {
                  if (startOfDay(date).getTime() === startOfDay(today).getTime()) onToday();
                  else onPickDate(date);
                }
                setPickDate(false);
              }}
            />
          </PopoverContent>
        </Popover>
        <Hint>
          {pinned
            ? 'Δείχνει την επιλεγμένη ημέρα. Αν την καθαρίσετε, ακολουθεί τη σημερινή.'
            : 'Ακολουθεί τη σημερινή ημέρα και ώρα.'}
        </Hint>
        </>
        )}
      </FieldLabel>

      <FieldLabel label="Ναός">
        {(fieldId) => (
        <>
        {/* Αναζήτηση με όνομα ή κοντινοί ναοί: το ίδιο στοιχείο με το παράθυρο «Ναός». Επιλογή με το χέρι: ο ναός δεν
            αλλάζει πια αυτόματα. */}
        <ChurchSelect id={fieldId} current={feastOnly ? null : settings.church} onSelect={(c) => update({ church: c, churchAuto: false })} />
        <Hint>Ορίζει το απολυτίκιο, το κοντάκιο και την εορτή του Ναού.</Hint>
        </>
        )}
      </FieldLabel>
        {/* Ναός που δεν υπάρχει στη λίστα: μόνο η εορτή του (η ίδια λίστα Αγίων με τον «Δεύτερο Άγιο»). Γίνεται ναός με
            το όνομα της εορτής, για το απολυτίκιο, το κοντάκιο και τη μνημόνευση στην απόλυση. */}
        {(!settings.church || feastOnly) && (
          <FieldLabel label="Εορτή του Ναού">
            {(id) => (
              <>
                <PatronSelect
                  id={id}
                  value={feastOnly ? settings.church?.feastId : undefined}
                  onChange={(feastId) => {
                    const feast = feastById(feastId);
                    update({
                      church: feast ? { id: `${FEAST_CHURCH}${feast.id}`, name: feast.name, feastId: feast.id, custom: true } : null,
                      churchAuto: false,
                    });
                  }}
                />
                <Hint>Αν ο ναός σας δεν είναι στη λίστα, διαλέξτε τον Άγιο ή την εορτή του.</Hint>
              </>
            )}
          </FieldLabel>
        )}
        {/* Ναός με δύο Αγίους (π.χ. Αγίου Παντελεήμονος και Αγίου Χαραλάμπους): ο δεύτερος, από τις εορτές του Μηναίου. */}
        {settings.church && (
          <FieldLabel label="Δεύτερος Άγιος του Ναού">
            {(id) => (
              <>
                <PatronSelect
                  id={id}
                  value={settings.church?.feastId2}
                  exclude={settings.church?.feastId}
                  onChange={(feastId2) => update({ church: { ...settings.church!, feastId2 }, churchAuto: false })}
                />
                <Hint>Για ναούς με δύο Αγίους: το απολυτίκιό του μετά του Ναού, και μνημόνευση στην απόλυση.</Hint>
              </>
            )}
          </FieldLabel>
        )}
      </Tabs.Content>

      <Tabs.Content value="reading" forceMount className={PANEL}>
        <FieldLabel label="Θέμα">
            {(id) => (
              <>
          <Choice<Theme>
              id={id}
            value={settings.theme}
            onChange={(theme) => update({ theme })}
            options={[
              { value: 'auto', label: 'Αυτόματο' },
              { value: 'light', label: 'Φωτεινό' },
              { value: 'dark', label: 'Σκοτεινό' },
            ]}
          />
              </>
            )}
          </FieldLabel>
        <FieldLabel label="Μέγεθος γραμμάτων">
            {(id) => (
              <>
          <Choice
              id={id}
            // (Παλιές τιμές του slider: στο πλησιέστερο μέγεθος της λίστας.)
            value={String(FONT_SIZES.reduce((a, b) => (Math.abs(b - settings.fontScale * 100) < Math.abs(a - settings.fontScale * 100) ? b : a)))}
            onChange={(v) => update({ fontScale: Number(v) / 100 })}
            options={FONT_SIZES.map((p) => ({ value: String(p), label: `${p}%` }))}
          />
              </>
            )}
          </FieldLabel>
      </Tabs.Content>

      {/* Ειδοποιήσεις: στην εφαρμογή κινητού (τοπικές) και στον browser (Web Push). Με την επιλογή ζητείται η άδεια· αν δε
          δοθεί, μένουν κλειστές. */}
      {canNotify && (
      <Tabs.Content value="notifications" forceMount className={PANEL}>
        <FieldLabel label="Ειδοποιήσεις">
          {(id) => (
            <>
              <Choice<NotifyMode>
                id={id}
                value={settings.notify}
                onChange={(notify) => {
                  setNotifyDenied(null);
                  if (notify === 'off') return update({ notify });
                  void requestNotifyPermission().then((p) => (p === 'granted' ? update({ notify }) : setNotifyDenied(p)));
                }}
                options={[
                  { value: 'off', label: 'Καμία' },
                  { value: 'both', label: 'Εορτές και νηστεία' },
                  { value: 'feasts', label: 'Μόνο εορτές' },
                  { value: 'fasts', label: 'Μόνο νηστεία' },
                ]}
              />
              <Hint>
                {notifyDenied === 'default'
                  ? 'Δεν επιτράπηκαν. Διαλέξτε ξανά και πατήστε «Να επιτρέπεται» στο παράθυρο που ανοίγει.'
                  : notifyDenied === 'denied'
                    ? isNative
                      ? 'Οι ειδοποιήσεις είναι κλειστές για τον Ακόλουθο. Ανοίξτε τις από τις ρυθμίσεις της συσκευής (Εφαρμογές → Ακόλουθος → Ειδοποιήσεις) και διαλέξτε ξανά.'
                      : 'Ο browser έχει αποκλείσει τις ειδοποιήσεις για τον ιστότοπο και δεν ξαναρωτά. Πατήστε το εικονίδιο αριστερά από τη διεύθυνση → Άδειες (ή Ρυθμίσεις ιστότοπου) → Ειδοποιήσεις → Να επιτρέπονται, και διαλέξτε ξανά. Αν είναι ήδη ανοιχτές, δείτε ότι ο browser έχει άδεια για ειδοποιήσεις στις ρυθμίσεις του κινητού.'
                    : 'Την προηγούμενη ημέρα: οι μεγάλες εορτές και οι Άγιοι με πολυέλεο ή αγρυπνία, και η αρχή κάθε νηστείας.'}
              </Hint>
            </>
          )}
        </FieldLabel>
        {settings.notify !== 'off' && (
          <FieldLabel label="Ώρα ειδοποίησης">
            {(id) => (
              <>
                <Choice
                  id={id}
                  value={String(settings.notifyHour)}
                  onChange={(h) => update({ notifyHour: Number(h) })}
                  options={NOTIFY_HOURS.map((h) => ({ value: String(h), label: `${h}:00` }))}
                />
                {/* (Στον browser τις στέλνει ο server, με την ώρα Ελλάδας· στην εφαρμογή η ίδια η συσκευή.) */}
                <Hint>{isNative ? 'Της προηγούμενης ημέρας.' : 'Της προηγούμενης ημέρας, ώρα Ελλάδας.'}</Hint>
              </>
            )}
          </FieldLabel>
        )}
      </Tabs.Content>
      )}
      </div>
      </Tabs.Root>
    </Modal>
  );
}
