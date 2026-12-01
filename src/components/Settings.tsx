import { useState } from 'react';
import { el } from 'date-fns/locale';
import { CalendarDays, RotateCcw } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { Modal } from './Modal';
import { Button, Card, Choice, FieldLabel, Hint, IconChurch } from './kit';
import { formatLong } from '../calendar';
import type { EpiskoposTitle, Settings as S, Theme } from '../hooks/useSettings';
import { episkoposText } from '../hooks/useSettings';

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
    <Modal title="Ρυθμίσεις" onClose={onClose}>
      <Card title="Ναός">
        <div className="flex gap-2">
          <Button variant="outline" onClick={onChurch} className="min-w-0 flex-1 justify-start bg-card font-normal">
            <IconChurch className="text-muted-foreground" />
            <span className="truncate">{settings.church?.name ?? 'Δεν έχει επιλεγεί ναός'}</span>
          </Button>
          <Button onClick={onChurch} className="flex-none">
            {settings.church ? 'Αλλαγή' : 'Επιλογή'}
          </Button>
        </div>
        <Hint>Ο ναός ορίζει το απολυτίκιο και το κοντάκιο του Ναού και την εορτή του.</Hint>
      </Card>

      <Card title="Ημερομηνία">
        {/* Μόνο ημέρα: η ακολουθία (Όρθρος, Εσπερινός…) διαλέγεται μετά από τα πλακίδια. */}
        <Popover open={pickDate} onOpenChange={setPickDate}>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-full justify-start bg-card font-normal">
              <CalendarDays className="size-4 text-muted-foreground" strokeWidth={1.75} />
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
        {/* Επιστροφή στη σημερινή ημέρα: μόνο όταν έχει επιλεγεί άλλη, στην ίδια γραμμή με την εξήγηση. */}
        {pinned ? (
          <div className="flex items-center justify-between gap-4">
            <Hint>Δείχνει άλλη ημέρα από τη σημερινή.</Hint>
            <Button variant="ghost" className="-my-2 flex-none text-primary" onClick={onToday}>
              <RotateCcw className="size-4" strokeWidth={1.75} />
              Σήμερα
            </Button>
          </div>
        ) : (
          <Hint>Ακολουθεί την τρέχουσα ημέρα και ώρα· διαλέξτε άλλη ημέρα για να δείτε τις ακολουθίες της.</Hint>
        )}
      </Card>

      <Card title="Ανάγνωση">
        <FieldLabel label={`Μέγεθος γραμμάτων · ${Math.round(settings.fontScale * 100)}%`}>
          <Slider
            aria-label="Μέγεθος γραμμάτων"
            min={0.85}
            max={1.5}
            step={0.05}
            value={[settings.fontScale]}
            onValueChange={([v]) => v !== undefined && update({ fontScale: v })}
            className="py-2"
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
      </Card>

      <Card title="Επίσκοπος (στις δεήσεις)">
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
    </Modal>
  );
}
