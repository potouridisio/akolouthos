import { type ReactNode, useRef, useState } from 'react';
import { Tabs } from 'radix-ui';
import { Modal } from './modal';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Choice, FieldLabel, Hint, LABEL, SEGMENT, SEGMENTS } from './kit';
import { ChurchFeastField, ChurchSelect, isFeastChurch, PatronSelect } from './church-picker';
import type { LineHeight, Settings as S, TextSize, Theme } from '../hooks/use-settings';
import { showElement, useFadeSwap } from '../hooks/use-fade-swap';
import { canNotify, GOSPEL_HOUR, NOTIFY_HOURS, requestNotifyPermission, type NotifyMode } from '../lib/notifications';
import { isNative } from '../lib/native';

/** Οι καρτέλες των Ρυθμίσεων: το περιεχόμενο αλλάζει με το ίδιο σβήσιμο όπως οι ακολουθίες. */
function FadeTabs({ initial, list, children }: { initial: string; list: ReactNode; children: (panel: (value: string) => { value: string; forceMount: true; className: string }) => ReactNode }) {
  /** Η επιλεγμένη καρτέλα (αμέσως), και αυτή που φαίνεται το περιεχόμενό της (αφού σβήσει η προηγούμενη). */
  const [picked, setPicked] = useState(initial);
  const [shown, setShown] = useState(initial);
  const panels = useRef<HTMLDivElement>(null);
  const { swap } = useFadeSwap();
  // Περιεχόμενο καρτέλας: με το δικό του ύψος (η σύντομη «Ανάγνωση» δεν κρατά το ύψος του «Περιεχομένου» ούτε κυλά).
  // Μένει στη σελίδα (forceMount) και κρύβεται όταν δε φαίνεται.
  const panel = (value: string) => ({ value, forceMount: true as const, className: `flex-col gap-6 outline-none ${value === shown ? 'flex' : 'hidden'}` });
  return (
    <Tabs.Root
      value={picked}
      onValueChange={(value) =>
        swap({
          show: showElement(panels.current),
          pick: () => setPicked(value),
          change: () => {
            setPicked(value);
            setShown(value);
          },
        })
      }
    >
      {list}
      {/* Η στήλη μικραίνει ως το πλάτος του παραθύρου (minmax(0,1fr)): αλλιώς παίρνει το πλάτος του πλατύτερου
          περιεχομένου και βγαίνει από την οθόνη. */}
      <div ref={panels} className="grid grid-cols-[minmax(0,1fr)]">
        {children(panel)}
      </div>
    </Tabs.Root>
  );
}

interface Props {
  open?: boolean;
  settings: S;
  update: (patch: Partial<S>) => void;
  onClose: () => void;
}

export function Settings({ open = true, settings, update, onClose }: Props) {
  /** Άρνηση της άδειας, και ποιο πεδίο τη ζήτησε: εκεί φαίνεται το μήνυμα. */
  const [denied, setDenied] = useState<{ field: 'eve' | 'gospel'; state: NotificationPermission } | null>(null);
  /** Με άνοιγμα ειδοποίησης ζητείται η άδεια· αν δε δοθεί, μένει κλειστή. */
  const allow = (field: 'eve' | 'gospel', patch: Partial<S>) => {
    setDenied(null);
    void requestNotifyPermission().then((p) => (p === 'granted' ? update(patch) : setDenied({ field, state: p })));
  };
  const deniedText = (field: 'eve' | 'gospel'): string | null =>
    denied?.field !== field
      ? null
      : denied.state === 'default'
        ? 'Δεν επιτράπηκαν. Δοκιμάστε ξανά και πατήστε «Να επιτρέπεται» στο παράθυρο που ανοίγει.'
        : isNative
          ? 'Οι ειδοποιήσεις είναι κλειστές για τον Ακόλουθο. Ανοίξτε τις από τις ρυθμίσεις της συσκευής (Εφαρμογές → Ακόλουθος → Ειδοποιήσεις) και δοκιμάστε ξανά.'
          : 'Ο browser έχει αποκλείσει τις ειδοποιήσεις για τον ιστότοπο και δεν ξαναρωτά. Πατήστε το εικονίδιο αριστερά από τη διεύθυνση → Άδειες (ή Ρυθμίσεις ιστότοπου) → Ειδοποιήσεις → Να επιτρέπονται, και δοκιμάστε ξανά. Αν είναι ήδη ανοιχτές, δείτε ότι ο browser έχει άδεια για ειδοποιήσεις στις ρυθμίσεις του κινητού.';
  return (
    <Modal open={open} title="Ρυθμίσεις" onClose={onClose} size="narrow">
      {/* Καρτέλες: «Περιεχόμενο» (ναός), «Ανάγνωση» (εμφάνιση) και, όπου υποστηρίζονται, «Ειδοποιήσεις». Η καθεμιά με
          το ύψος της. */}
      <FadeTabs
      initial="general"
      list={
      <Tabs.List aria-label="Ρυθμίσεις" className={`mb-4 ${SEGMENTS} ${canNotify ? 'grid-cols-3' : 'grid-cols-2'}`}>
        <Tabs.Trigger value="general" className={SEGMENT}>
          Περιεχόμενο
        </Tabs.Trigger>
        <Tabs.Trigger value="reading" className={SEGMENT}>
          Ανάγνωση
        </Tabs.Trigger>
        {canNotify && (
          <Tabs.Trigger value="notifications" className={SEGMENT}>
            Ειδοποιήσεις
          </Tabs.Trigger>
        )}
      </Tabs.List>
      }
      >
      {(panel) => (
      <>
      <Tabs.Content {...panel('general')}>
      <FieldLabel label="Ναός">
        {(fieldId) => (
        <>
        {/* Αναζήτηση με όνομα ή κοντινοί ναοί: το ίδιο στοιχείο με το παράθυρο «Ναός». Επιλογή με το χέρι: ο ναός δεν
            αλλάζει πια αυτόματα. */}
        <ChurchSelect id={fieldId} current={isFeastChurch(settings.church) ? null : settings.church} onSelect={(c) => update({ church: c, churchAuto: false })} />
        <Hint>Ορίζει το απολυτίκιο, το κοντάκιο και την εορτή του Ναού.</Hint>
        </>
        )}
      </FieldLabel>
        <ChurchFeastField current={settings.church} onSelect={(church) => update({ church, churchAuto: false })} />
        {/* Ναός με περισσότερους Αγίους (π.χ. Αγίου Παντελεήμονος και Αγίου Χαραλάμπους): οι άλλοι, από τις εορτές του Μηναίου. */}
        {settings.church && (
          <FieldLabel label="Άλλοι Άγιοι του Ναού">
            {(id) => (
              <>
                <PatronSelect
                  id={id}
                  multiple
                  value={settings.church?.otherFeastIds ?? []}
                  exclude={settings.church?.feastId}
                  onChange={(otherFeastIds) => update({ church: { ...settings.church!, otherFeastIds }, churchAuto: false })}
                />
                <Hint>Για ναούς με περισσότερους Αγίους: τα απολυτίκιά τους μετά του Ναού, και μνημόνευση στην απόλυση.</Hint>
              </>
            )}
          </FieldLabel>
        )}
      </Tabs.Content>

      <Tabs.Content {...panel('reading')}>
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
        <FieldLabel label="Μέγεθος κειμένου">
          {(id) => (
            <Choice<TextSize>
              id={id}
              value={settings.textSize}
              onChange={(textSize) => update({ textSize })}
              options={[
                { value: 'small', label: 'Μικρό' },
                { value: 'medium', label: 'Μεσαίο' },
                { value: 'large', label: 'Μεγάλο' },
                { value: 'xlarge', label: 'Πολύ μεγάλο' },
              ]}
            />
          )}
        </FieldLabel>
        <FieldLabel label="Απόσταση γραμμών">
          {(id) => (
            <Choice<LineHeight>
              id={id}
              value={settings.lineHeight}
              onChange={(lineHeight) => update({ lineHeight })}
              options={[
                { value: 'small', label: 'Μικρή' },
                { value: 'medium', label: 'Μεσαία' },
                { value: 'large', label: 'Μεγάλη' },
              ]}
            />
          )}
        </FieldLabel>
      </Tabs.Content>

      {/* Ειδοποιήσεις: στην εφαρμογή κινητού (τοπικές) και στον browser (Web Push). Με την επιλογή ζητείται η άδεια· αν δε
          δοθεί, μένουν κλειστές. */}
      {canNotify && (
      <Tabs.Content {...panel('notifications')}>
        <FieldLabel label="Ειδοποιήσεις">
          {(id) => (
            <>
              <Choice<NotifyMode>
                id={id}
                value={settings.notify}
                onChange={(notify) => {
                  if (notify !== 'off') return allow('eve', { notify });
                  setDenied(null);
                  update({ notify });
                }}
                options={[
                  { value: 'off', label: 'Καμία' },
                  { value: 'both', label: 'Εορτές και νηστεία' },
                  { value: 'feasts', label: 'Μόνο εορτές' },
                  { value: 'fasts', label: 'Μόνο νηστεία' },
                ]}
              />
              <Hint>{deniedText('eve') ?? 'Την προηγούμενη ημέρα: οι μεγάλες εορτές και οι Άγιοι με πολυέλεο ή αγρυπνία, και η αρχή κάθε νηστείας.'}</Hint>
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
        {/* Χωριστά από τις άλλες: κάθε πρωί, όχι την παραμονή. */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="notify-gospel" className={LABEL}>Ευαγγέλιο της ημέρας</Label>
            <Switch
              id="notify-gospel"
              checked={settings.notifyGospel}
              onCheckedChange={(on) => {
                if (on) return allow('gospel', { notifyGospel: true });
                setDenied(null);
                update({ notifyGospel: false });
              }}
            />
          </div>
          <Hint>{deniedText('gospel') ?? `Στις ${GOSPEL_HOUR}:00 το πρωί της ίδιας ημέρας${isNative ? '' : ', ώρα Ελλάδας'}.`}</Hint>
        </div>
      </Tabs.Content>
      )}
      </>
      )}
      </FadeTabs>
    </Modal>
  );
}
