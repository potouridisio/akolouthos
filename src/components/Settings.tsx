import { useState } from 'react';
import { el } from 'date-fns/locale';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Modal } from './Modal';
import { Button, Card, Choice, FieldLabel, Hint } from './kit';
import { AnimCalendar, AnimChurch, useIconHover } from './ui/animated';
import { formatLong } from '../calendar';
import type { EpiskoposTitle, Settings as S, Theme } from '../hooks/useSettings';
import { episkoposText } from '../hooks/useSettings';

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
  const dateHover = useIconHover();
  const churchHover = useIconHover();
  return (
    <Modal title="Ρυθμίσεις" onClose={onClose} size="narrow">
      {/* Μία στήλη, πυκνή: χωρά χωρίς κύλιση. */}
      <div className="flex flex-col gap-4">
      <Card title="Ημερομηνία" className="">
        {/* Μόνο ημέρα: η ακολουθία (Όρθρος, Εσπερινός…) διαλέγεται μετά από τα πλακίδια. */}
        <div className="flex gap-2">
          <Popover open={pickDate} onOpenChange={setPickDate}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="min-w-0 flex-1 justify-start bg-card font-normal" {...dateHover.handlers}>
                <AnimCalendar ref={dateHover.ref()} size={16} className="text-muted-foreground" />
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
          <Button variant="outline" onClick={onChurch} className="min-w-0 flex-1 justify-start bg-card font-normal" {...churchHover.handlers}>
            <AnimChurch ref={churchHover.ref()} size={16} className="text-muted-foreground" />
            <span className="truncate">{settings.church?.name ?? 'Δεν έχει επιλεγεί ναός'}</span>
          </Button>
          <Button onClick={onChurch} className="flex-none">
            {settings.church ? 'Αλλαγή' : 'Επιλογή'}
          </Button>
        </div>
        <Hint>Ορίζει το απολυτίκιο, το κοντάκιο και την εορτή του Ναού.</Hint>
      </Card>

      <Card title="Επίσκοπος (στις δεήσεις)" className="">
        <div className="grid grid-cols-2 gap-2">
          <FieldLabel label="Τίτλος">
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
      </Card>

      <Card title="Ανάγνωση" className="">
        <div className="grid grid-cols-2 items-start gap-4">
        <FieldLabel label="Μέγεθος γραμμάτων">
          <Choice
            // (Παλιές τιμές του slider: στο πλησιέστερο μέγεθος της λίστας.)
            value={String(FONT_SIZES.reduce((a, b) => (Math.abs(b - settings.fontScale * 100) < Math.abs(a - settings.fontScale * 100) ? b : a)))}
            onChange={(v) => update({ fontScale: Number(v) / 100 })}
            options={FONT_SIZES.map((p) => ({ value: String(p), label: `${p}%` }))}
          />
        </FieldLabel>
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
        </div>
      </Card>
      </div>
    </Modal>
  );
}
