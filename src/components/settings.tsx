import { useState } from 'react';
import { Tabs } from 'radix-ui';
import { el } from 'date-fns/locale';
import type { ComponentProps } from 'react';
import { Calendar, CalendarDayButton } from '@/components/ui/calendar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button as UIButton } from '@/components/ui/button';
import { Modal } from './modal';
import { Button, Card, Check, Choice, COARSE, FieldLabel, FOCUS, Hint, IconCalendar, IconClose, useTapTip } from './kit';
import { ChurchSelect } from './church-picker';
import { monasteriesNear } from '../data/local-saints';
import { formatDistance } from '../lib/format';
import { formatLong } from '../calendar';
import type { EpiskoposTitle, Ethnos, Settings as S, Theme } from '../hooks/use-settings';
import { episkoposText, stratosText } from '../hooks/use-settings';

/** Καρτέλα: ενεργή με το ίδιο ήπιο στυλ επιλογής της εφαρμογής (petrol απόχρωση). */
const TAB =
  'h-8 cursor-pointer rounded-md text-sm font-medium text-muted-foreground hover:text-ink data-[state=active]:bg-gold-bg data-[state=active]:text-brand';
/** Περιεχόμενο καρτέλας: στο ίδιο κελί με την άλλη, αόρατο όταν δεν είναι ενεργό (σταθερό ύψος).
    Χωρίς transitions στην ανενεργή: το transition-all των κουμπιών θα καθυστερούσε το κρύψιμο (visibility). */
const PANEL =
  'col-start-1 row-start-1 flex flex-col gap-4 outline-none data-[state=inactive]:invisible data-[state=inactive]:[&_*]:transition-none';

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

/**
 * Η σημερινή ημέρα στο ημερολόγιο: ανενεργή (ισχύει χωρίς επιλογή), με tooltip που το εξηγεί. (Το κουμπί είναι ανενεργό,
 * οπότε το tooltip πιάνεται από το περίβλημά του. Στην αφή ανοίγει με πάτημα, όπως οι ημέρες της Νηστείας.)
 */
function TodayDayButton(props: ComponentProps<typeof CalendarDayButton>) {
  const { open, setOpen, toggle } = useTapTip();
  const [hover, setHover] = useState(false);
  if (!props.modifiers.disabled) return <CalendarDayButton {...props} />;
  return (
    <Tooltip open={hover || open} onOpenChange={setHover}>
      <TooltipTrigger asChild>
        <span className="block w-full" tabIndex={0} onClick={() => COARSE && toggle()} onBlur={() => setOpen(false)}>
          {/* (Πλήρης αντίθεση αντί για το μισοσβησμένο «ανενεργό»: φαίνεται καθαρά, απλώς δεν επιλέγεται.) */}
          <CalendarDayButton {...props} className={`${props.className ?? ''} text-foreground disabled:opacity-100`} />
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={8} collisionPadding={16}>
        Η σημερινή ημέρα ισχύει από προεπιλογή.
      </TooltipContent>
    </Tooltip>
  );
}

export function Settings({ open = true, settings, update, day, pinned, today, onPickDate, onToday, onClose }: Props) {
  const nearMonasteries = monasteriesNear(settings.church);
  const nearSaintIds = nearMonasteries.flatMap((m) => m.saints.map((x) => x.id));
  const [pickDate, setPickDate] = useState(false);
  return (
    <Modal open={open} title="Ρυθμίσεις" onClose={onClose} size="narrow">
      {/* Δύο καρτέλες: «Περιεχόμενο» (ημέρα, ναός, επίσκοπος) και «Ανάγνωση» (εμφάνιση).
          Και οι δύο μένουν στη σελίδα (η ανενεργή αόρατη, στο ίδιο κελί): το παράθυρο δεν αλλάζει ύψος. */}
      <Tabs.Root defaultValue="general">
      <Tabs.List aria-label="Ρυθμίσεις" className="mb-4 grid grid-cols-2 gap-1 rounded-lg border bg-card p-1">
        <Tabs.Trigger value="general" className={`${TAB} ${FOCUS}`}>
          Περιεχόμενο
        </Tabs.Trigger>
        <Tabs.Trigger value="reading" className={`${TAB} ${FOCUS}`}>
          Ανάγνωση
        </Tabs.Trigger>
      </Tabs.List>
      {/* Οι δύο καρτέλες στο ίδιο κελί (σταθερό ύψος όταν αλλάζει καρτέλα). Η στήλη μικραίνει ως το πλάτος του παραθύρου
          (minmax(0,1fr)): αλλιώς παίρνει το πλάτος του πλατύτερου περιεχομένου και βγαίνει από την οθόνη. */}
      <div className="grid grid-cols-[minmax(0,1fr)]">
      <Tabs.Content value="general" forceMount className={PANEL}>
      <Card title="Ημερομηνία" className="">
        {/* Μόνο ημέρα: η ακολουθία (Όρθρος, Εσπερινός…) διαλέγεται μετά από τα πλακίδια. */}
        {/* Ίδιο πεδίο με τον Ναό. Κενό (χωρίς επιλογή) = ακολουθεί τη σημερινή ημέρα. Με επιλεγμένη ημέρα, το Χ την
            καθαρίζει (και η εφαρμογή επιστρέφει στη σημερινή). */}
        <Popover open={pickDate} onOpenChange={setPickDate}>
          <PopoverAnchor asChild>
            <div className="relative">
              <PopoverTrigger asChild>
                <Button className={`w-full justify-start font-normal ${pinned ? 'pr-12' : ''}`}>
                  <IconCalendar className="text-muted-foreground" />
                  {pinned ? (
                    <span className="truncate">{formatLong(day)}</span>
                  ) : (
                    <span className="truncate text-muted-foreground">Επιλογή ημέρας</span>
                  )}
                </Button>
              </PopoverTrigger>
              {pinned && (
                <UIButton
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Καθαρισμός ημέρας"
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
              selected={pinned ? day : undefined}
              defaultMonth={day}
              // Η σημερινή δεν επιλέγεται: ισχύει όταν δεν έχει επιλεγεί ημέρα (το Χ καθαρίζει την επιλογή).
              disabled={today}
              // (Χωρίς το μισοσβησμένο «ανενεργό» του shadcn: η σημερινή φαίνεται καθαρά, απλώς δεν επιλέγεται.)
              classNames={{ disabled: 'text-foreground' }}
              components={{ DayButton: TodayDayButton }}
              onSelect={(date) => {
                if (date) onPickDate(date);
                setPickDate(false);
              }}
            />
          </PopoverContent>
        </Popover>
        <Hint>
          {pinned
            ? 'Δείχνει την επιλεγμένη ημέρα. Αν την καθαρίσεις, ακολουθεί τη σημερινή.'
            : 'Χωρίς επιλογή ακολουθεί τη σημερινή ημέρα και ώρα.'}
        </Hint>
      </Card>

      <Card title="Ναός" className="">
        {/* Αναζήτηση με όνομα ή κοντινοί ναοί: το ίδιο στοιχείο με το παράθυρο «Ναός». Επιλογή με το χέρι: ο ναός δεν
            αλλάζει πια αυτόματα. */}
        <ChurchSelect current={settings.church} onSelect={(c) => update({ church: c, churchAuto: false })} />
        <Hint>Ορίζει το απολυτίκιο, το κοντάκιο και την εορτή του Ναού.</Hint>
        {/* Άγιοι των μονών κοντά στον ναό: ανήκουν στον επιλεγμένο ναό (με άλλον ναό, άλλες μονές και νέα επιλογή). */}
        {settings.church && nearMonasteries.length > 0 && (
          <FieldLabel label="Μνημόνευση στην απόλυση" className="mt-2">
            {/* Όλοι μαζί (όπως στα Βασιλικά, όπου μνημονεύονται όλοι οι Άγιοι των κοντινών μονών). */}
            {nearSaintIds.length > 1 && (
              <Check
                label="Επιλογή όλων"
                checked={nearSaintIds.every((x) => settings.church?.saints?.includes(x))}
                onChange={(on) => update({ church: { ...settings.church!, saints: on ? nearSaintIds : [] }, churchAuto: false })}
              />
            )}
            {nearMonasteries.flatMap((m) =>
              m.saints.map((saint) => (
                <Check
                  key={saint.id}
                  label={saint.name}
                  hint={`${m.name}, ${m.place} · ${formatDistance(m.distance)}`}
                  checked={settings.church?.saints?.includes(saint.id) ?? false}
                  onChange={(on) => {
                    const c = settings.church!;
                    const saints = (c.saints ?? []).filter((x) => x !== saint.id).concat(on ? [saint.id] : []);
                    update({ church: { ...c, saints }, churchAuto: false });
                  }}
                />
              )),
            )}
            <Hint>Άγιοι των μονών σε ακτίνα 15 χλμ. από τον ναό. Μνημονεύονται μετά τον Άγιο του ναού, όπου συνηθίζεται.</Hint>
          </FieldLabel>
        )}
      </Card>

      {/* Τι περιλαμβάνει η ακολουθία (πριν από τη διατύπωση των δεήσεων). */}
      <Card title="Όρθρος" className="">
        <Check
          label="Βασιλικοί ψαλμοί (19, 20)"
          hint="Στην αρχή του Όρθρου. Συχνά παραλείπονται στις ενορίες."
          checked={settings.royalPsalms}
          onChange={(royalPsalms) => update({ royalPsalms })}
        />
      </Card>

      {/* Ό,τι αλλάζει στις δεήσεις: ο επίσκοπος και η δέηση για το έθνος (με 16px ανάμεσα στα δύο). */}
      <Card title="Δεήσεις" className="">
        <div className="grid grid-cols-2 gap-2 *:min-w-0">
          <FieldLabel label="Επίσκοπος">
            <Choice<EpiskoposTitle>
              value={settings.episkoposTitle}
              onChange={(episkoposTitle) => update({ episkoposTitle })}
              options={(['Αρχιεπισκόπου', 'Μητροπολίτου', 'Επισκόπου'] as const).map((t) => ({ value: t, label: t }))}
            />
          </FieldLabel>
          <FieldLabel label="Όνομα (γενική)">
            <Input
              type="text"
              className="bg-card"
              placeholder="π.χ. Ιερωνύμου"
              value={settings.episkoposName}
              onChange={(e) => update({ episkoposName: e.target.value })}
            />
          </FieldLabel>
        </div>
        <Hint>Θα ακούγεται: «Υπέρ του {episkoposText(settings)}…»</Hint>
        <FieldLabel label="Έθνος" className="mt-2">
          <Choice<Ethnos>
            value={settings.ethnos}
            onChange={(ethnos) => update({ ethnos })}
            options={[
              { value: 'short', label: 'Σύντομη (όπως στο Ιερατικό)' },
              { value: 'army', label: 'Με τον στρατό' },
              { value: 'security', label: 'Με τον στρατό και τα σώματα ασφαλείας' },
            ]}
          />
        </FieldLabel>
        <Hint>Θα ακούγεται: «…πάσης αρχής και εξουσίας εν αυτώ{stratosText(settings)}, του Κυρίου δεηθώμεν.»</Hint>
      </Card>
      </Tabs.Content>

      <Tabs.Content value="reading" forceMount className={PANEL}>
      <Card title="Εμφάνιση" className="">
        <div className="flex flex-col gap-4">
        <FieldLabel label="Θέμα">
          <Choice<Theme>
            value={settings.theme}
            onChange={(theme) => update({ theme })}
            options={[
              { value: 'auto', label: 'Αυτόματο' },
              { value: 'light', label: 'Φωτεινό' },
              { value: 'dark', label: 'Σκοτεινό' },
            ]}
          />
        </FieldLabel>
        <FieldLabel label="Μέγεθος γραμμάτων">
          <Choice
            // (Παλιές τιμές του slider: στο πλησιέστερο μέγεθος της λίστας.)
            value={String(FONT_SIZES.reduce((a, b) => (Math.abs(b - settings.fontScale * 100) < Math.abs(a - settings.fontScale * 100) ? b : a)))}
            onChange={(v) => update({ fontScale: Number(v) / 100 })}
            options={FONT_SIZES.map((p) => ({ value: String(p), label: `${p}%` }))}
          />
        </FieldLabel>
        </div>
      </Card>
      </Tabs.Content>
      </div>
      </Tabs.Root>
    </Modal>
  );
}
