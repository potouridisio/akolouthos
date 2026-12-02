import { useState } from 'react';
import { Tabs } from 'radix-ui';
import { el } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Modal } from './Modal';
import { Button, Card, Check, Choice, FieldLabel, FOCUS, Hint, IconCalendar, IconChurch } from './kit';
import { formatLong } from '../calendar';
import type { EpiskoposTitle, Ethnos, ScrollSpeed, Settings as S, Theme } from '../hooks/useSettings';
import { episkoposText, stratosText } from '../hooks/useSettings';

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
  settings: S;
  update: (patch: Partial<S>) => void;
  /** Η ημέρα που φαίνεται (λειτουργική). */
  day: Date;
  /** Φαίνεται άλλη ημέρα από τη σημερινή. */
  pinned: boolean;
  onPickDate: (date: Date) => void;
  onToday: () => void;
  onClose: () => void;
  /** Ανοίγει την επιλογή ναού. */
  onChurch: () => void;
}

export function Settings({ settings, update, day, pinned, onPickDate, onToday, onClose, onChurch }: Props) {
  const [pickDate, setPickDate] = useState(false);
  return (
    <Modal title="Ρυθμίσεις" onClose={onClose} size="narrow">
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
        <div className="flex gap-2">
          <Popover open={pickDate} onOpenChange={setPickDate}>
            <PopoverTrigger asChild>
              <Button className="min-w-0 flex-1 justify-start font-normal">
                <IconCalendar className="text-muted-foreground" />
                <span className="truncate">{formatLong(day)}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                locale={el}
                selected={day}
                defaultMonth={day}
                onSelect={(date) => {
                  if (date) onPickDate(date);
                  setPickDate(false);
                }}
              />
            </PopoverContent>
          </Popover>
          {/* Επιστροφή στη σημερινή ημέρα (ανενεργό όταν φαίνεται ήδη η σημερινή), όπως η «Αλλαγή» του ναού. */}
          <Button onClick={onToday} disabled={!pinned} className="flex-none">
            Σήμερα
          </Button>
        </div>
        <Hint>
          {pinned
            ? 'Δείχνει άλλη ημέρα από τη σημερινή.'
            : 'Ακολουθεί την τρέχουσα ημέρα και ώρα.'}
        </Hint>
      </Card>

      <Card title="Ναός" className="">
        <div className="flex gap-2">
          <Button onClick={onChurch} className="min-w-0 flex-1 justify-start font-normal">
            <IconChurch className="text-muted-foreground" />
            <span className="truncate">{settings.church?.name ?? 'Δεν έχει επιλεγεί ναός'}</span>
          </Button>
          <Button onClick={onChurch} className="flex-none">
            {settings.church ? 'Αλλαγή' : 'Επιλογή'}
          </Button>
        </div>
        <Hint>Ορίζει το απολυτίκιο, το κοντάκιο και την εορτή του Ναού.</Hint>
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

      <Card title="Αυτόματη κύλιση" className="">
        <FieldLabel label="Ταχύτητα">
          <Choice<ScrollSpeed>
            value={settings.scrollSpeed}
            onChange={(scrollSpeed) => update({ scrollSpeed })}
            options={[
              { value: 'slow', label: 'Αργή' },
              { value: 'medium', label: 'Μέτρια' },
              { value: 'fast', label: 'Γρήγορη' },
            ]}
          />
        </FieldLabel>
        <Hint>Ξεκινά από το κουμπί κάτω, στην ανάγνωση. Σταματά με ένα άγγιγμα ή με κύλιση.</Hint>
      </Card>
      </Tabs.Content>
      </div>
      </Tabs.Root>
    </Modal>
  );
}
