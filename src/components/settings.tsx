import { useState } from 'react';
import { Tabs } from 'radix-ui';
import { el } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button as UIButton } from '@/components/ui/button';
import { Modal } from './modal';
import { Button, Card, Check, Choice, FieldLabel, FOCUS, Hint, IconCalendar, IconClose } from './kit';
import { ChurchSelect, PatronSelect, SaintsSelect } from './church-picker';
import { monasteriesNear } from '../data/local-saints';
import { formatLong, startOfDay } from '../calendar';
import { PLACE, type Place } from '../lib/format';
import { COVERAGE_FROM, COVERAGE_TO } from '../lib/coverage';
import type { BishopTitle, Nation, Settings as S, Theme } from '../hooks/use-settings';
import { bishopText, armedForcesText } from '../hooks/use-settings';

/** Καρτέλα: ενεργή με το ίδιο ήπιο στυλ επιλογής της εφαρμογής (petrol απόχρωση). */
const TAB =
  'h-8 cursor-pointer rounded-md text-sm font-medium text-muted-foreground hover:text-ink data-[state=active]:bg-gold-bg data-[state=active]:text-brand';
/** Περιεχόμενο καρτέλας: με το δικό του ύψος (η σύντομη «Ανάγνωση» δεν κρατά το ύψος του «Περιεχομένου» ούτε κυλά).
    Μένει στη σελίδα (forceMount) και κρύβεται όταν δεν είναι ενεργό. */
const PANEL = 'flex flex-col gap-4 outline-none data-[state=inactive]:hidden';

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
  const nearMonasteries = monasteriesNear(settings.church);
  const [pickDate, setPickDate] = useState(false);
  return (
    <Modal open={open} title="Ρυθμίσεις" onClose={onClose} size="narrow">
      {/* Δύο καρτέλες: «Περιεχόμενο» (ημέρα, ναός, επίσκοπος) και «Ανάγνωση» (εμφάνιση), η καθεμιά με το ύψος της. */}
      <Tabs.Root defaultValue="general">
      <Tabs.List aria-label="Ρυθμίσεις" className="mb-4 grid grid-cols-2 gap-1 rounded-lg border bg-card p-1">
        <Tabs.Trigger value="general" className={`${TAB} ${FOCUS}`}>
          Περιεχόμενο
        </Tabs.Trigger>
        <Tabs.Trigger value="reading" className={`${TAB} ${FOCUS}`}>
          Ανάγνωση
        </Tabs.Trigger>
      </Tabs.List>
      {/* Η στήλη μικραίνει ως το πλάτος του παραθύρου (minmax(0,1fr)): αλλιώς παίρνει το πλάτος του πλατύτερου
          περιεχομένου και βγαίνει από την οθόνη. */}
      <div className="grid grid-cols-[minmax(0,1fr)]">
      <Tabs.Content value="general" forceMount className={PANEL}>
      <Card title="Ημερομηνία" className="">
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
            ? 'Δείχνει την επιλεγμένη ημέρα. Αν την καθαρίσεις, ακολουθεί τη σημερινή.'
            : 'Ακολουθεί τη σημερινή ημέρα και ώρα.'}
        </Hint>
        </>
        )}
      </Card>

      <Card title="Ναός" className="">
        {(fieldId) => (
        <>
        {/* Αναζήτηση με όνομα ή κοντινοί ναοί: το ίδιο στοιχείο με το παράθυρο «Ναός». Επιλογή με το χέρι: ο ναός δεν
            αλλάζει πια αυτόματα. */}
        <ChurchSelect id={fieldId} current={settings.church} onSelect={(c) => update({ church: c, churchAuto: false })} />
        <Hint>Ορίζει το απολυτίκιο, το κοντάκιο και την εορτή του Ναού.</Hint>
        {/* Ναός με δύο Αγίους (π.χ. Αγίου Γεωργίου και Αγίου Χαραλάμπους): ο δεύτερος, από τις εορτές του Μηναίου. */}
        {settings.church && (
          <FieldLabel label="Δεύτερος Άγιος του ναού" className="mt-2">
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
        {/* Άγιοι των μονών κοντά στον ναό: ανήκουν στον επιλεγμένο ναό (με άλλον ναό, άλλες μονές και νέα επιλογή). */}
        {settings.church && nearMonasteries.length > 0 && (
          <FieldLabel label="Μνημόνευση στην απόλυση" className="mt-2">
            {(id) => (
              <>
            {/* Dropdown με πολλαπλή επιλογή: οι Άγιοι ανά μονή, και «Επιλογή όλων». */}
            <SaintsSelect
              id={id}
              monasteries={nearMonasteries}
              selected={settings.church?.saints ?? []}
              onChange={(saints) => update({ church: { ...settings.church!, saints }, churchAuto: false })}
            />
            <Hint>Άγιοι των κοντινών μονών. Μνημονεύονται μετά τον Άγιο του ναού, όπου συνηθίζεται.</Hint>
              </>
            )}
          </FieldLabel>
        )}
        </>
        )}
      </Card>

      {/* Ό,τι αλλάζει στις δεήσεις: ο επίσκοπος και η δέηση για το έθνος (με 16px ανάμεσα στα δύο). */}
      <Card title="Δεήσεις" className="">
        <div className="grid grid-cols-1 gap-2 *:min-w-0 sm:grid-cols-2">
          <FieldLabel label="Επίσκοπος">
            {(id) => (
              <>
            <Choice<BishopTitle>
              id={id}
              value={settings.bishopTitle}
              onChange={(bishopTitle) => update({ bishopTitle })}
              options={(['Αρχιεπισκόπου', 'Μητροπολίτου', 'Επισκόπου'] as const).map((t) => ({ value: t, label: t }))}
            />
              </>
            )}
          </FieldLabel>
          <FieldLabel label="Όνομα (γενική)">
            {(id) => (
              <>
            <Input
              id={id}
              type="text"
              className="bg-card"
              placeholder="π.χ. Ιερωνύμου"
              value={settings.bishopName}
              onChange={(e) => update({ bishopName: e.target.value })}
            />
              </>
            )}
          </FieldLabel>
        </div>
        <Hint>Θα ακούγεται: «Υπέρ του {bishopText(settings)}…»</Hint>
        <FieldLabel label="Έθνος" className="mt-2">
            {(id) => (
              <>
          <Choice<Nation>
              id={id}
            value={settings.nation}
            onChange={(nation) => update({ nation })}
            options={[
              { value: 'short', label: 'Σύντομη (όπως στο Ιερατικό)' },
              { value: 'army', label: 'Με τον στρατό' },
              { value: 'security', label: 'Με τον στρατό και τα σώματα ασφαλείας' },
            ]}
          />
              </>
            )}
          </FieldLabel>
        <Hint>Θα ακούγεται: «…πάσης αρχής και εξουσίας εν αυτώ{armedForcesText(settings)}, του Κυρίου δεηθώμεν.»</Hint>
        <FieldLabel label="Τόπος" className="mt-2">
            {(id) => (
              <>
          <Choice<Place>
              id={id}
            value={settings.place}
            onChange={(place) => update({ place })}
            options={(Object.keys(PLACE) as Place[]).map((p) => ({ value: p, label: PLACE[p].label }))}
          />
              </>
            )}
          </FieldLabel>
        <Hint>Θα ακούγεται: «Υπέρ {PLACE[settings.place].gen}…», «…και {PLACE[settings.place].dat}, εις αιώνας αιώνων.»</Hint>
      </Card>

      {/* Τι περιλαμβάνει η ακολουθία: τελευταίο, μετά τα «τοπικά» (ναός, μνημονεύσεις, δεήσεις). */}
      <Card title="Όρθρος" className="">
        <Check
          label="Βασιλικοί ψαλμοί (19, 20)"
          hint="Στην αρχή του Όρθρου. Συχνά παραλείπονται στις ενορίες."
          checked={settings.royalPsalms}
          onChange={(royalPsalms) => update({ royalPsalms })}
        />
      </Card>

      <Card title="Μυστικές ευχές" className="">
        <Check
          label="Εμφάνιση των μυστικών ευχών"
          hint="Ό,τι λέει ο ιερέας ή ο διάκονος μυστικώς (χαμηλοφώνως), με την ένδειξη «Μυστικώς»."
          checked={settings.secretPrayers}
          onChange={(secretPrayers) => update({ secretPrayers })}
        />
      </Card>
      </Tabs.Content>

      <Tabs.Content value="reading" forceMount className={PANEL}>
      <Card title="Εμφάνιση" className="">
        <div className="flex flex-col gap-4">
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
        </div>
      </Card>
      </Tabs.Content>
      </div>
      </Tabs.Root>
    </Modal>
  );
}
