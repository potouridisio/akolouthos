import { useId, useState, type ComponentProps, type ReactNode, type SVGProps } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Church, MapPin, SlidersHorizontal, X, type LucideProps } from 'lucide-react';
import { Button as UIButton } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useIconHover, type AnimatedIcon } from '@/components/ui/animated/make';


/**
 * Κοινά δομικά στοιχεία UI πάνω στο shadcn/ui (Radix), ώστε όλα να έχουν ίδια ύψη, γωνίες και αποστάσεις:
 * χειριστήρια h-10 (ή h-8) με rounded-lg · κάρτες rounded-2xl · κενά πολλαπλάσια του 8px · εικονίδια lucide, πάχος 1.75.
 */

/** Ενιαία κίνηση για κάθε αλλαγή κατάστασης (χρώμα, σκιά, μετακίνηση). */
export const MOTION = 'transition duration-200 ease-out';

// ───────────── Εικονίδια (lucide, stroke 1.75) ─────────────

type IconProps = SVGProps<SVGSVGElement>;

const lucide = (Icon: (p: LucideProps) => ReactNode) =>
  function LucideIcon({ className, ...p }: LucideProps) {
    return <Icon strokeWidth={1.75} aria-hidden="true" className={cn('size-4', className)} {...p} />;
  };

export const IconChurch = lucide(Church);
export const IconSliders = lucide(SlidersHorizontal);
export const IconClose = lucide(X);
export const IconChevron = lucide(ChevronRight);
export const IconChevronLeft = lucide(ChevronLeft);
export const IconPin = lucide(MapPin);
export const IconBook = lucide(BookOpen);

/** Ίδιο πλέγμα με τα lucide (24×24, stroke 1.75) για τα εικονίδια των ακολουθιών. */
function Svg({ children, className, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-4', className)}
      {...props}
    >
      {children}
    </svg>
  );
}

// ───────────── Κουμπιά ─────────────

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost';
const VARIANT = { primary: 'default', secondary: 'secondary', outline: 'outline', ghost: 'ghost' } as const;

export function Button({ variant = 'secondary', ...props }: Omit<ComponentProps<typeof UIButton>, 'variant'> & { variant?: Variant }) {
  return <UIButton type="button" variant={VARIANT[variant]} {...props} />;
}

/**
 * Κουμπί εικονιδίου 40×40, με tooltip (από το `tooltip` ή το `aria-label`) αντί για `title`.
 * (Δικός του Provider: δουλεύει και σε παράθυρα και σε tests χωρίς εξωτερικό.)
 */
export function IconButton({
  className,
  tooltip,
  icon: Icon,
  children,
  ...props
}: ComponentProps<'button'> & { tooltip?: string; /** Animated εικονίδιο: κινείται στο hover/εστίαση του κουμπιού. */ icon?: AnimatedIcon }) {
  const tip = tooltip ?? props['aria-label'];
  const hover = useIconHover();
  const button = (
    <UIButton
      type="button"
      variant="outline"
      size="icon"
      className={cn('flex-none bg-card disabled:opacity-100 disabled:text-muted-foreground/40', className)}
      {...props}
      {...(Icon ? hover.handlers : {})}
    >
      {Icon ? <Icon ref={hover.ref()} size={20} /> : children}
    </UIButton>
  );
  if (!tip) return button;
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent side="top" sideOffset={8} collisionPadding={16} className="px-3 py-2 text-left">
          {tip}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// ───────────── Ετικέτες ─────────────

/** Ετικέτα πληροφορίας (κεφαλίδα). */
export function Pill({ children, ...rest }: { children: ReactNode; 'data-part'?: string }) {
  return (
    <span {...rest} className="inline-flex h-8 flex-none items-center whitespace-nowrap rounded-lg border bg-card px-4 text-xs font-medium text-muted-foreground">
      {children}
    </span>
  );
}

/** Επιλέξιμο chip (ενότητες). `active` = η ενότητα όπου βρίσκεται τώρα η ανάγνωση. */
export function Chip({ gold, active, children, onClick }: { gold?: boolean; active?: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <UIButton
      type="button"
      size="sm"
      variant="outline"
      onClick={onClick}
      aria-current={active ? 'location' : undefined}
      data-active={active ? 'true' : undefined}
      className={cn('flex-none border text-xs font-medium', active ? 'border-brand bg-gold-bg text-brand hover:bg-gold-bg hover:text-brand' : 'bg-card', !active && (gold ? 'border-gold-line text-gold' : 'text-muted-foreground'))}
    >
      {children}
    </UIButton>
  );
}

// ───────────── Φόρμες ─────────────

/** Επιλογή ναι/όχι: checkbox (shadcn/ui) με ετικέτα και προαιρετική επεξήγηση. */
export function Check({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3 py-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} className="mt-0.5" />
      <Label htmlFor={id} className="flex-col items-start gap-1 font-normal leading-snug">
        <span>{label}</span>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </Label>
    </div>
  );
}

/** Επιλογή από λίστα (αντί για το εγγενές select). */
export function Choice<T extends string>({
  value,
  options,
  onChange,
  placeholder,
  className,
  'aria-label': ariaLabel,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  placeholder?: string;
  className?: string;
  'aria-label'?: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger aria-label={ariaLabel} className={cn('w-full bg-card', className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-72">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Ενιαία τυπογραφική κλίμακα (όλη η εφαρμογή):
 *  · τίτλος σελίδας: η ημερομηνία στην κεφαλίδα (μοναδικός)
 *  · DIALOG_TITLE: τίτλος παραθύρου
 *  · HEADING: ακολουθίες, ενότητες, πλακίδια, σταθερή μπάρα
 *  · SUBHEADING: υπότιτλοι μέσα στο κείμενο (π.χ. «Ψαλμός 46»)
 *  · SECTION_TITLE: τίτλος ομάδας (κάρτες, «Ακολουθίες»)
 *  · LABEL: ετικέτα πεδίου (Ήχος, Νηστεία, Τίτλος…)
 *  · VALUE: τιμή πεδίου
 *  · NOTE: δευτερεύον κείμενο (εξηγήσεις, μνήμες στη μπάρα)
 *  · BADGE: μικρή ετικέτα σε πλαίσιο (αρίθμηση, «Απολυτίκιο», «δοκιμή»)
 */
export const DIALOG_TITLE = 'font-display text-xl font-bold';
export const HEADING = 'font-display text-lg font-bold';
/** Υπότιτλος μέσα στο κείμενο μιας ενότητας (π.χ. «Ψαλμός 46»): μικρότερος από τον τίτλο της ενότητας. */
export const SUBHEADING = 'font-display text-base font-semibold';
export const SECTION_TITLE = 'font-display text-sm font-semibold text-ink';
export const LABEL = 'font-display text-sm font-medium text-ink-soft';
export const VALUE = 'text-sm font-semibold text-ink';
export const NOTE = 'text-xs text-ink-soft';
/** Επιλεγμένο στοιχείο (ακολουθία, chip, ναός): ανοιχτό πετρόλ με λεπτό περίγραμμα, ίδιο παντού. */
export const SELECTED = 'bg-gold-bg text-brand ring-1 ring-brand';
export const BADGE = 'rounded-lg bg-paper-2 px-2 py-0.5 text-xs font-semibold text-ink-soft';
/** Ετικέτα μεταβλητού κειμένου («Απολυτίκιο», «Κοντάκιο»): το χρυσό σημαίνει πάντα «μεταβλητό». */
export const VAR_BADGE = 'rounded-lg bg-gold-bg px-2 py-0.5 text-xs font-semibold text-gold';

/** Κάρτα ομάδας (ρυθμίσεις, ναός): ίδιο padding και κενά παντού. */

export function Card({ title, children, className = 'mb-4 last:mb-0' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border bg-card p-4 ${className}`}>
      <h3 className={`mb-2 ${SECTION_TITLE}`}>{title}</h3>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className={NOTE}>{children}</p>;
}

/** Πεδίο με ετικέτα από πάνω. */
export function FieldLabel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className={LABEL}>{label}</span>
      {children}
    </div>
  );
}

/** Γραμμή του λογότυπου: μικρό ελληνικό «α», καλλιγραφικό (ίδιο πάχος και στρογγυλά άκρα με τα εικονίδια). */
export const LOGO_ALPHA = 'M17.5 7.2C16.3 13.6 13.6 18.6 9.9 18.6a4.9 5.7 0 0 1 0-11.4c3.7 0 5.6 4.6 6.9 8.2.8 2.2 1.6 3.2 2.9 3.2';

/** Λογότυπο: το «α» σε πλακίδιο χρυσού/καφέ (όπως το public/icon.svg). */
export function Logo({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2d6b78" />
          <stop offset="1" stopColor="#163a43" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="5.5" fill="url(#logo-bg)" />
      <path
        d={LOGO_ALPHA}
        fill="none"
        stroke="#fff8ea"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(12 12.4) scale(.78) translate(-12.5 -12.9)"
      />
    </svg>
  );
}

// ───────────── Εικονίδια ακολουθιών (κάτω μπάρα) ─────────────

/** Όρθρος: ήλιος που ανατέλλει. */
export const IconSunrise = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3v3M4.9 8.9l1.4 1.4M19.1 8.9l-1.4 1.4M2 17h20M5 21h14" />
    <path d="M7 17a5 5 0 0 1 10 0" />
  </Svg>
);

/** Θεία Λειτουργία: δισκοπότηρο. */
export const IconChalice = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 3h12c0 5-2.7 8-6 8S6 8 6 3Z" />
    <path d="M12 11v7M8 21h8M10 18h4" />
  </Svg>
);

/** Εσπερινός: δύση και φως του λύχνου. */
export const IconSunset = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2 17h20M5 21h14M7 17a5 5 0 0 1 10 0" />
    <path d="M12 4v5m-2.5-2.5L12 9l2.5-2.5" />
  </Svg>
);

/** Απόδειπνο: σελήνη. */
export const IconMoon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </Svg>
);

/** Παράκληση: κερί. */
export const IconCandle = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 2c1.8 2 2.2 3.4 1.4 4.6a1.7 1.7 0 0 1-2.8 0C9.8 5.4 10.2 4 12 2Z" />
    <path d="M9.5 10h5v10h-5zM7 22h10" />
  </Svg>
);

/**
 * Ελαφρύ tooltip με τίτλο και εξήγηση (όπως στους ρόλους): με hover στον υπολογιστή, με πάτημα στο κινητό
 * (όπου τα tooltip του Radix δεν ανοίγουν), κλείνει με πάτημα αλλού. Ανοίγει από κάτω (για τη σταθερή μπάρα).
 */
export function TapTip({
  title,
  text,
  children,
  align = 'left',
  inline = false,
  className,
}: {
  title: string;
  text: ReactNode;
  children: ReactNode;
  align?: 'left' | 'right';
  /** Μέσα σε κείμενο (π.χ. εικονίδιο πληροφορίας δίπλα σε συντομογραφία). */
  inline?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span className={cn('group/tip relative min-w-0', inline ? 'mx-0.5 inline-flex align-middle' : 'flex', className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        onBlur={() => setOpen(false)}
        className="flex w-full min-w-0 cursor-default items-center gap-1.5 text-left"
      >
        {children}
      </button>
      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute top-full z-30 mt-2 w-max max-w-64 flex-col gap-0.5 rounded-md bg-foreground px-3 py-2 text-left text-xs text-background shadow-md group-hover/tip:flex',
          open ? 'flex' : 'hidden',
          align === 'right' ? 'right-0' : 'left-0',
        )}
      >
        <span className="font-semibold">{title}</span>
        <span className="opacity-80">{text}</span>
        <span aria-hidden="true" className={cn('absolute bottom-full size-2.5 translate-y-1/2 rotate-45 rounded-xs bg-foreground', align === 'right' ? 'right-2' : 'left-2')} />
      </span>
    </span>
  );
}
