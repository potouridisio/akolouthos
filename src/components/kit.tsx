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
      <h3 className="mb-2 font-serif text-lg font-bold">{title}</h3>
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

/** Λογότυπο: Α σαν λόφος, με σχισμή και σταυρό στο ίδιο πάχος, σε χρυσό/καφέ (όπως το public/icon.svg). */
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
        d="M16 80L16.85 78.41L17.7 76.57L18.55 74.63L19.4 72.62L20.25 70.56L21.1 68.48L21.95 66.38L22.8 64.27L23.65 62.16L24.5 60.05L25.35 57.96L26.2 55.88L27.05 53.83L27.9 51.8L28.75 49.81L29.6 47.86L30.45 45.96L31.3 44.1L32.15 42.29L33 40.54L33.85 38.85L34.7 37.22L35.55 35.66L36.4 34.17L37.25 32.75L38.1 31.42L38.95 30.16L39.8 28.98L40.65 27.89L41.5 26.88L42.35 25.97L43.2 25.15L44.05 24.41L44.9 23.78L45.75 23.24L46.6 22.79L47.45 22.45L48.3 22.2L49.15 22.05L50 22L50.85 22.05L51.7 22.2L52.55 22.45L53.4 22.79L54.25 23.24L55.1 23.78L55.95 24.41L56.8 25.15L57.65 25.97L58.5 26.88L59.35 27.89L60.2 28.98L61.05 30.16L61.9 31.42L62.75 32.75L63.6 34.17L64.45 35.66L65.3 37.22L66.15 38.85L67 40.54L67.85 42.29L68.7 44.1L69.55 45.96L70.4 47.86L71.25 49.81L72.1 51.8L72.95 53.83L73.8 55.88L74.65 57.96L75.5 60.05L76.35 62.16L77.2 64.27L78.05 66.38L78.9 68.48L79.75 70.56L80.6 72.62L81.45 74.63L82.3 76.57L83.15 78.41L84 80L53.5 80V63.5A3.5 3.5 0 0 0 46.5 63.5V80ZM46.5 38.5A3.5 3.5 0 0 1 53.5 38.5V41H56A3.5 3.5 0 0 1 56 48H53.5V50.5A3.5 3.5 0 0 1 46.5 50.5V48H44A3.5 3.5 0 0 1 44 41H46.5Z"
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
