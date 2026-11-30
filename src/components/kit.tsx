import { useId, type ComponentProps, type ReactNode, type SVGProps } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Church, MapPin, SlidersHorizontal, X, type LucideProps } from 'lucide-react';
import { Button as UIButton } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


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
export function IconButton({ className, tooltip, ...props }: ComponentProps<'button'> & { tooltip?: string }) {
  const tip = tooltip ?? props['aria-label'];
  const button = (
    <UIButton type="button" variant="outline" size="icon" className={cn('flex-none bg-card disabled:opacity-100 disabled:text-muted-foreground/40', className)} {...props} />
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
      variant={active ? 'default' : 'outline'}
      onClick={onClick}
      aria-current={active ? 'location' : undefined}
      data-active={active ? 'true' : undefined}
      className={cn('flex-none border text-xs font-medium', active ? 'border-primary' : 'bg-card', !active && (gold ? 'text-primary' : 'text-muted-foreground'))}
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

/** Κάρτα ομάδας ρυθμίσεων. */
export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4 rounded-2xl border bg-card p-4 shadow-xs">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

/** Πεδίο με ετικέτα από πάνω. */
export function FieldLabel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

/** Λογότυπο: Α σαν λόφος (το άνοιγμα με την ίδια καμπύλη), με σκαμμένο σταυρό, σε χρυσό/καφέ (όπως το public/icon.svg). */
export function Logo({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b98326" />
          <stop offset="1" stopColor="#6b4212" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="20" fill="url(#logo-bg)" />
      <path
        fill="#fff8ea"
        fillRule="evenodd"
        d="M20 78L20.94 77.25L21.88 75.97L22.81 74.39L23.75 72.58L24.69 70.58L25.63 68.43L26.56 66.16L27.5 63.8L28.44 61.36L29.38 58.88L30.31 56.35L31.25 53.82L32.19 51.28L33.13 48.77L34.06 46.29L35 43.87L35.94 41.51L36.88 39.23L37.81 37.05L38.75 34.98L39.69 33.02L40.63 31.2L41.56 29.52L42.5 27.99L43.44 26.62L44.38 25.41L45.31 24.38L46.25 23.53L47.19 22.86L48.13 22.38L49.06 22.1L50 22L50.94 22.1L51.88 22.38L52.81 22.86L53.75 23.53L54.69 24.38L55.63 25.41L56.56 26.62L57.5 27.99L58.44 29.52L59.38 31.2L60.31 33.02L61.25 34.98L62.19 37.05L63.13 39.23L64.06 41.51L65 43.87L65.94 46.29L66.88 48.77L67.81 51.28L68.75 53.82L69.69 56.35L70.63 58.88L71.56 61.36L72.5 63.8L73.44 66.16L74.38 68.43L75.31 70.58L76.25 72.58L77.19 74.39L78.13 75.97L79.06 77.25L80 78L63 78L62.59 77.8L62.19 77.46L61.78 77.03L61.38 76.55L60.97 76.01L60.56 75.44L60.16 74.83L59.75 74.2L59.34 73.54L58.94 72.88L58.53 72.2L58.13 71.52L57.72 70.84L57.31 70.17L56.91 69.51L56.5 68.86L56.09 68.23L55.69 67.62L55.28 67.03L54.88 66.48L54.47 65.95L54.06 65.46L53.66 65.01L53.25 64.6L52.84 64.24L52.44 63.91L52.03 63.64L51.63 63.41L51.22 63.23L50.81 63.1L50.41 63.03L50 63L49.59 63.03L49.19 63.1L48.78 63.23L48.38 63.41L47.97 63.64L47.56 63.91L47.16 64.24L46.75 64.6L46.34 65.01L45.94 65.46L45.53 65.95L45.13 66.48L44.72 67.03L44.31 67.62L43.91 68.23L43.5 68.86L43.09 69.51L42.69 70.17L42.28 70.84L41.88 71.52L41.47 72.2L41.06 72.88L40.66 73.54L40.25 74.2L39.84 74.83L39.44 75.44L39.03 76.01L38.63 76.55L38.22 77.03L37.81 77.46L37.41 77.8L37 78ZM48.2 37H51.8Q53.2 37 53.2 38.4V43.5H57.6Q59 43.5 59 44.9V48.5Q59 49.9 57.6 49.9H53.2V57.6Q53.2 59 51.8 59H48.2Q46.8 59 46.8 57.6V49.9H42.4Q41 49.9 41 48.5V44.9Q41 43.5 42.4 43.5H46.8V38.4Q46.8 37 48.2 37Z"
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
