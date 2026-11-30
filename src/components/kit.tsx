import { useId, type ComponentProps, type ReactNode, type SVGProps } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Church, MapPin, SlidersHorizontal, X, type LucideProps } from 'lucide-react';
import { Button as UIButton } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';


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

/** Κουμπί εικονιδίου 40×40. */
export function IconButton({ className, ...props }: ComponentProps<'button'>) {
  return <UIButton type="button" variant="outline" size="icon" className={cn('flex-none bg-card disabled:opacity-100 disabled:text-muted-foreground/40', className)} {...props} />;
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

/** Λογότυπο: Α σαν λόφος, με σκαμμένο σταυρό, σε χρυσό/καφέ (όπως το public/icon.svg). */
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
        d="M20 78L21.25 76.86L22.5 74.95L23.75 72.58L25 69.88L26.25 66.93L27.5 63.8L28.75 60.54L30 57.2L31.25 53.82L32.5 50.44L33.75 47.11L35 43.87L36.25 40.74L37.5 37.77L38.75 34.98L40 32.4L41.25 30.06L42.5 27.99L43.75 26.2L45 24.71L46.25 23.53L47.5 22.68L48.75 22.17L50 22L51.25 22.17L52.5 22.68L53.75 23.53L55 24.71L56.25 26.2L57.5 27.99L58.75 30.06L60 32.4L61.25 34.98L62.5 37.77L63.75 40.74L65 43.87L66.25 47.11L67.5 50.44L68.75 53.82L70 57.2L71.25 60.54L72.5 63.8L73.75 66.93L75 69.88L76.25 72.58L77.5 74.95L78.75 76.86L80 78L62 78L58 68L42 68L38 78ZM46.95 41.7V46.95H41.7V53.05H46.95V66.7H53.05V53.05H58.3V46.95H53.05V41.7Z"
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
