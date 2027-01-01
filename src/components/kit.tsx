import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import {
  BookOpen,
  CalendarDots,
  CaretLeft,
  CaretRight,
  Church,
  Cross,
  FilePdf,
  Flame,
  Clock,
  ForkKnife,
  Gear,
  Lightbulb,
  Info,
  MapPin,
  MagnifyingGlass,
  MoonStars,
  MusicNotes,
  SunDim,
  SunHorizon,
  X,
  ArrowCounterClockwise,
  type Icon as PhIcon,
  Spinner,
  type IconProps,
} from '@phosphor-icons/react';
import { Button as UIButton } from '@/components/ui/button';
import { Card as UICard } from '@/components/ui/card';
import { Popover, PopoverAnchor, PopoverContent, PopoverHeader, PopoverTitle } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


/**
 * Κοινά δομικά στοιχεία UI πάνω στο shadcn/ui (Radix), ώστε όλα να έχουν ίδια ύψη, γωνίες και αποστάσεις:
 * ό,τι πατιέται ή ανοίγει (κουμπιά, chips, tabs, tips, tooltips, λίστες και οι επιλογές τους) rounded-lg · κάρτες/παράθυρα rounded-2xl · κενά πολλαπλάσια του 8px · εικονίδια Phosphor.
 */

/** Ενιαία κίνηση για κάθε αλλαγή κατάστασης (χρώμα, σκιά, μετακίνηση). */
export const MOTION = 'transition duration-200 ease-out';

// ───────────── Εικονίδια (Phosphor, ένα σύνολο σε όλη την εφαρμογή) ─────────────

const ph = (Icon: PhIcon) =>
  function PhosphorIcon({ className, ...p }: IconProps) {
    return <Icon aria-hidden="true" className={cn('size-4 flex-none', className)} {...p} />;
  };

export const IconChurch = ph(Church);
/** Μνημόνευση Αγίων (κοντινές μονές). */
export const IconSettings = ph(Gear);
export const IconSearch = ph(MagnifyingGlass);
export const IconClose = ph(X);
export const IconChevron = ph(CaretRight);
export const IconChevronLeft = ph(CaretLeft);
export const IconPin = ph(MapPin);
export const IconBook = ph(BookOpen);
export const IconCalendar = ph(CalendarDots);
/** Επιστροφή στη σημερινή ημέρα. */
export const IconToday = ph(ArrowCounterClockwise);
export const IconMusic = ph(MusicNotes);
export const IconFast = ph(ForkKnife);
export const IconInfo = ph(Info);
export const IconPdf = ph(FilePdf);
export const IconSpinner = ph(Spinner);
/** Οδηγία για τους πιστούς. */
export const IconTip = ph(Lightbulb);

// Εικονίδια των ακολουθιών.
/** Όρθρος: ο ήλιος στον ορίζοντα. */
export const IconMatins = ph(SunHorizon);
/** Θεία Λειτουργία: σταυρός. */
export const IconLiturgy = ph(Cross);
/** Εσπερινός: το φως που χαμηλώνει. */
export const IconVespers = ph(SunDim);
/** Απόδειπνο: νύχτα. */
export const IconCompline = ph(MoonStars);
/** Παράκληση: φλόγα του κεριού. */
export const IconParaklesis = ph(Flame);
export const IconHours = ph(Clock);

// ───────────── Κουμπιά ─────────────

/** Ένα στυλ κουμπιού για κάθε ενέργεια στην εφαρμογή: περίγραμμα σε λευκό φόντο (h-10). */
export function Button({ className, ...props }: Omit<ComponentProps<typeof UIButton>, 'variant'>) {
  return <UIButton type="button" variant="outline" className={cn('bg-card', className)} {...props} />;
}

/**
 * Κουμπί εικονιδίου 40×40, με tooltip (από το `tooltip` ή το `aria-label`) αντί για `title`.
 * (Δικός του Provider: δουλεύει και σε παράθυρα και σε tests χωρίς εξωτερικό.)
 */
/** Οθόνη αφής (κινητό, tablet): χωρίς hover, ένα tooltip κουμπιού θα άνοιγε μαζί με την ενέργειά του. */
export const COARSE = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
/** Mac/iPhone/iPad: οι συντομεύσεις με ⌘ αντί για Ctrl. */
export const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * Tooltip που ανοίγει με πάτημα (μόνο στην αφή: στον υπολογιστή ανοίγουν με hover). Ένα τη φορά: όταν ανοίγει ένα,
 * κλείνουν τα άλλα (στο iPhone τα κουμπιά δεν παίρνουν εστίαση με το πάτημα, οπότε το προηγούμενο δε θα έκλεινε μόνο του).
 */
const TIP_EVENT = 'analogion:tip-open';
export function useTapTip() {
  const id = useId();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const other = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== id) setOpen(false);
    };
    window.addEventListener(TIP_EVENT, other);
    return () => window.removeEventListener(TIP_EVENT, other);
  }, [id]);
  const toggle = () =>
    setOpen((o) => {
      if (!o) window.dispatchEvent(new CustomEvent(TIP_EVENT, { detail: id }));
      return !o;
    });
  return { open, setOpen, toggle };
}

// (Tooltip με 700ms καθυστέρηση: σε ένα κανονικό κλικ δεν προλαβαίνει να ανοίξει, μόνο όταν σταθεί κανείς πάνω στο κουμπί.
// Στην αφή καθόλου: το aria-label αρκεί.)
export function IconButton({ className, tooltip, size = 'icon', ...props }: ComponentProps<'button'> & { tooltip?: string; size?: 'icon' | 'icon-sm' }) {
  const tip = tooltip ?? props['aria-label'];
  const button = (
    <UIButton type="button" variant="outline" size={size} className={cn('flex-none bg-card disabled:opacity-100 disabled:text-muted-foreground/40', className)} {...props} />
  );
  if (!tip || COARSE) return button;
  return (
    <TooltipProvider delayDuration={700}>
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

/** Επιλέξιμο chip (ενότητες). `active` = η ενότητα όπου βρίσκεται τώρα η ανάγνωση. */
export function Chip({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <UIButton
      type="button"
      size="sm"
      variant="outline"
      onClick={onClick}
      aria-current={active ? 'location' : undefined}
      data-active={active ? 'true' : undefined}
      // Όλα ίδια· ξεχωρίζει μόνο το ενεργό (και στο σκοτεινό θέμα), από το περίγραμμα. Hover: μόνο πιο έντονο κείμενο,
      // ώστε να μη μοιάζει με το ενεργό.
      className={cn(
        'flex-none border text-xs font-medium',
        active
          ? 'border-brand bg-gold-bg text-brand hover:bg-gold-bg hover:text-brand dark:border-brand dark:bg-gold-bg dark:hover:bg-gold-bg'
          : 'bg-card text-muted-foreground hover:bg-card hover:text-ink dark:bg-card dark:hover:bg-card',
      )}
    >
      {children}
    </UIButton>
  );
}

// ───────────── Φόρμες ─────────────

/** Επιλογή από λίστα (αντί για το εγγενές select). */
export function Choice<T extends string>({
  value,
  options,
  onChange,
  placeholder,
  className,
  id,
  'aria-label': ariaLabel,
}: {
  id?: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  placeholder?: string;
  className?: string;
  'aria-label'?: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger id={id} aria-label={ariaLabel} className={cn('w-full bg-card', className)}>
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
export const DIALOG_TITLE = 'font-display text-lg font-semibold';
export const HEADING = 'font-display text-lg font-bold';
/** Υπότιτλος μέσα στο κείμενο μιας ενότητας (π.χ. «Ψαλμός 46»): μικρότερος από τον τίτλο της ενότητας. */
export const SUBHEADING = 'font-display text-base font-bold text-brand';
export const SECTION_TITLE = 'font-display text-sm font-semibold text-ink';
export const LABEL = 'font-display text-sm font-medium text-ink-soft';
export const VALUE = 'text-sm font-semibold text-ink';
export const NOTE = 'text-xs text-ink-soft';
/** Επιλεγμένο στοιχείο (ακολουθία, ενότητα, ναός): ανοιχτό πετρόλ με λεπτό περίγραμμα, ίδιο παντού. */
/** Εστίαση για στοιχεία που έχουν ήδη δικό τους δακτύλιο (περίγραμμα ως ring): ίδια με την καθολική (3px γύρω). */
export const FOCUS = 'outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30';
export const SELECTED = 'bg-gold-bg text-brand ring-1 ring-brand';
/** Καρτέλες επιλογής σε πλαίσιο (Ρυθμίσεις, επιλογές μέσα στην ακολουθία): το πλαίσιο, με τις στήλες ξεχωριστά, και η κάθε
 *  καρτέλα. Ενεργή (data-state) με το ήπιο στυλ επιλογής. Χωρά και όνομα σε δύο γραμμές. */
export const SEGMENTS = 'grid gap-1 rounded-lg border bg-card p-1';
export const SEGMENT = `min-h-8 cursor-pointer rounded-lg px-1 text-sm font-medium leading-tight text-muted-foreground hover:text-ink data-[state=active]:bg-gold-bg data-[state=active]:text-brand ${FOCUS}`;
export const BADGE = 'rounded-lg bg-paper-2 px-2 py-1 text-xs font-semibold text-ink-soft';
/** Ετικέτα μεταβλητού κειμένου («Απολυτίκιο», «Κοντάκιο»): το χρυσό σημαίνει πάντα «μεταβλητό». */
export const VAR_BADGE = 'rounded-lg bg-gold-bg px-2 py-1 text-xs font-semibold text-gold';
/** Ετικέτα βιβλίου (παραπομπή): διακριτική, με περίγραμμα, ίδιο ύψος και στρογγύλευση με τις ετικέτες των καρτών. */
export const BOOK_CHIP = 'flex h-6 min-w-0 items-center gap-1 rounded-lg border px-2 text-xs leading-4 text-ink-soft';

/** Κάρτα ομάδας (ρυθμίσεις, ναός): ίδιο padding και κενά παντού. */

/**
 * Κάρτα ρυθμίσεων με τίτλο. Όταν η κάρτα είναι ένα πεδίο (π.χ. «Ημερομηνία», «Ναός»), τα children ως συνάρτηση παίρνουν
 * το id του πεδίου, και ο τίτλος γίνεται η ετικέτα του (Label htmlFor, όπως στο shadcn).
 */
export function Card({
  title,
  children,
  className = 'mb-4 last:mb-0',
}: {
  title: string;
  children: ReactNode | ((id: string) => ReactNode);
  className?: string;
}) {
  const id = useId();
  const field = typeof children === 'function';
  return (
    <UICard className={cn('gap-0 rounded-2xl p-4 shadow-none', className)}>
      <h3 className={`mb-2 ${SECTION_TITLE}`}>
        {field ? (
          <Label htmlFor={id} className="inline font-[inherit] text-[length:inherit] leading-[inherit]">
            {title}
          </Label>
        ) : (
          title
        )}
      </h3>
      <div className="flex flex-col gap-2">{field ? children(id) : children}</div>
    </UICard>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className={NOTE}>{children}</p>;
}

/**
 * Πεδίο με ετικέτα από πάνω, συνδεδεμένη με το πεδίο (Label htmlFor, όπως στο shadcn): τα children ως συνάρτηση παίρνουν
 * το id που πρέπει να έχει το πεδίο.
 */
export function FieldLabel({ label, children, className }: { label: string; children: (id: string) => ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Label htmlFor={id} className={LABEL}>
        {label}
      </Label>
      {children(id)}
    </div>
  );
}

/** Γραμμή του λογότυπου: μικρό ελληνικό «α», καλλιγραφικό (ίδιο πάχος και στρογγυλά άκρα με τα εικονίδια). */
const LOGO_ALPHA = 'M17.5 7.2C16.3 13.6 13.6 18.6 9.9 18.6a4.9 5.7 0 0 1 0-11.4c3.7 0 5.6 4.6 6.9 8.2.8 2.2 1.6 3.2 2.9 3.2';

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

/**
 * Κανόνας για ό,τι δε φαίνεται ολόκληρο (παντού ίδιος):
 *  · κείμενο που κόβεται με «…»: tooltip (TapTip), με όλο το ίδιο κείμενο·
 *  · κάτι που έχει περισσότερο κείμενο από αυτό που φαίνεται (εξήγηση, παραπομπή, όλες οι μνήμες): popover (InfoPopover).
 * (Μόνη εξαίρεση τα κουμπιά με σκέτο εικονίδιο: tooltip με το όνομά τους, IconButton.)
 */
/**
 * Ένα popover ανοιχτό τη φορά: κάθε πάτημα έξω το κλείνει. (Το Radix περιμένει το click στο document, που δε φτάνει ποτέ
 * από τα σήματα, τις στροφές και τη μνήμη, γιατί το σταματούν. Εδώ πιάνεται από πριν, στο capture.)
 * Επιστρέφει το onCloseAutoFocus: η εστίαση γυρίζει στο κουμπί, εκτός αν άνοιξε στο μεταξύ άλλο popover (θα του την
 * έπαιρνε, και θα έκλεινε κι εκείνο).
 */
export function useOnePopover(open: boolean, setOpen: (open: boolean) => void, button: RefObject<HTMLElement | null>, content: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!button.current?.contains(t) && !content.current?.contains(t)) setOpen(false);
    };
    document.addEventListener('click', outside, true);
    return () => document.removeEventListener('click', outside, true);
  }, [open, setOpen, button, content]);
  return (e: Event) => {
    e.preventDefault();
    const at = document.activeElement;
    if (!at || at === document.body) button.current?.focus({ preventScroll: true });
  };
}

/**
 * Popover με τίτλο και περισσότερο κείμενο, με πάτημα (κινητό και υπολογιστής). Το Radix μπαίνει στη σελίδα μόνο όσο είναι
 * ανοιχτό: μια ακολουθία έχει εκατοντάδες τέτοια σημεία.
 */
export function InfoPopover({
  title,
  text,
  children,
  className,
  ...props
}: Omit<ComponentProps<'button'>, 'title'> & {
  title?: ReactNode;
  text: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const onCloseAutoFocus = useOnePopover(open, setOpen, button, content);
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        // (Το πάτημα δεν επιλέγει και τη γραμμή όπου βρίσκεται.)
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className={cn(`cursor-pointer ${FOCUS}`, className)}
        {...props}
      >
        {children}
      </button>
      {open && (
        <Popover open onOpenChange={setOpen}>
          <PopoverAnchor virtualRef={button as RefObject<HTMLButtonElement>} />
          <PopoverContent
            ref={content}
            align="start"
            collisionPadding={16}
            className="max-w-[calc(100vw-2rem)]"
            onClick={(e) => e.stopPropagation()}
            onCloseAutoFocus={onCloseAutoFocus}
            // (Το ίδιο το κουμπί το κλείνει μόνο του.)
            onInteractOutside={(e) => {
              if (button.current?.contains(e.target as Node)) e.preventDefault();
            }}
          >
            <PopoverHeader>
              {title && <PopoverTitle>{title}</PopoverTitle>}
              <div className="text-muted-foreground">{text}</div>
            </PopoverHeader>
          </PopoverContent>
        </Popover>
      )}
    </>
  );
}

/**
 * Θέση των δικών μας tooltip, όπως του shadcn: από πάνω και στο κέντρο του στοιχείου. Από κάτω μόνο όταν δε χωρούν πάνω,
 * και μετακινημένα μόνο όσο χρειάζεται για να μένουν μέσα στην οθόνη (περιθώριο 8px). left: ως προς το στοιχείο.
 * (Μετρά το πραγματικό μέγεθος του tooltip, που υπάρχει και όσο είναι αόρατο.)
 */
export function placeTip(el: HTMLElement, tip: HTMLElement | null): { side: 'top' | 'bottom'; left: number; max: number } {
  const r = el.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const max = Math.min(256, vw - 16);
  const w = Math.min(tip?.offsetWidth || max, max);
  const x = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - 8 - w));
  const side = r.top - (tip?.offsetHeight ?? 48) - 8 >= 8 ? 'top' : 'bottom';
  return { side, left: x - r.left, max };
}

/** Η θέση και το animation ενός tooltip ανά πλευρά (fade, zoom 95%, slide 8px από την πλευρά του, όπως του shadcn). */
export const TIP_SIDE = {
  top: { at: 'bottom-full mb-2 origin-bottom', from: 'translate-y-2' },
  bottom: { at: 'top-full mt-2 origin-top', from: '-translate-y-2' },
} as const;

/** Η κοινή εμφάνιση των δικών μας tooltip (ίδια με του shadcn): δεν κληρονομεί πλάγια/έντονα/μέγεθος από το κείμενο γύρω. */
export const TIP_CLASS =
  'pointer-events-none absolute left-0 z-30 flex w-max max-w-64 flex-col gap-1 rounded-lg bg-foreground px-3 py-2 text-left font-sans text-xs font-normal not-italic leading-4 tracking-normal text-background no-underline shadow-md transition-[opacity,scale,translate,visibility] duration-150';

/** Tooltip με ολόκληρο το κείμενο, μόνο όταν αυτό (το στοιχείο .truncate) κόβεται με «…». */
export function TapTip({
  text,
  children,
  passive = false,
  className,
}: {
  text: ReactNode;
  children: ReactNode;
  /** Μέσα σε κουμπί με δική του ενέργεια: μόνο με hover, το πάτημα μένει του κουμπιού. */
  passive?: boolean;
  className?: string;
}) {
  // (Ανοίγει με πάτημα μόνο στην αφή, ένα τη φορά. Στον υπολογιστή με hover.)
  const { open, setOpen, toggle } = useTapTip();
  // Χωρίς tooltip όταν το κείμενο φαίνεται ολόκληρο (μετριέται στο hover/εστίαση/πάτημα).
  const [skip, setSkip] = useState(false);
  const measureSkip = () => {
    const t = root.current?.querySelector<HTMLElement>('.truncate');
    const full = !!t && t.offsetParent !== null && t.scrollWidth <= t.clientWidth;
    setSkip(full);
    return full;
  };
  const root = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<ReturnType<typeof placeTip> | null>(null);
  const place = () => {
    const el = root.current;
    if (!el || measureSkip()) return;
    setPos(placeTip(el, tip.current));
  };
  // Από πριν (όχι στο hover, που θα το έδειχνε για μια στιγμή): αν το κείμενο κόβεται, κάθε φορά που αλλάζει μέγεθος.
  useLayoutEffect(() => {
    measureSkip();
    const el = root.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureSkip());
    ro.observe(el);
    const t = el.querySelector<HTMLElement>('.truncate');
    if (t) ro.observe(t);
    // (Οι γραμματοσειρές αλλάζουν το πλάτος του κειμένου όταν φορτώσουν.)
    let alive = true;
    void document.fonts?.ready.then(() => alive && measureSkip());
    return () => {
      alive = false;
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  // Στο πάτημα (κινητό): μέτρηση αφού εμφανιστεί.
  useLayoutEffect(() => {
    if (open) place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <span ref={root} onMouseEnter={place} className={cn('group/tip relative flex min-w-0', className)}>
      {passive ? (
        <span className="flex w-full min-w-0 items-center gap-2">{children}</span>
      ) : (
      <button
        type="button"
        aria-expanded={open}
        onClick={(e) => {
          if (!COARSE || measureSkip()) return;
          e.stopPropagation();
          toggle();
        }}
        onFocus={place}
        onBlur={() => setOpen(false)}
        // Κείμενο: ο δακτύλιος εστίασης με μικρό κενό από τα γράμματα (offset 2px).
        className={`flex w-full min-w-0 cursor-default items-center gap-2 rounded-sm text-left ${FOCUS} focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
      >
        {children}
      </button>
      )}
      {!skip && (
      <span
        ref={tip}
        role="tooltip"
        style={pos ? { left: pos.left, maxWidth: pos.max } : undefined}
        className={cn(
          TIP_CLASS,
          TIP_SIDE[pos?.side ?? 'top'].at,
          'group-hover/tip:visible group-hover/tip:translate-y-0 group-hover/tip:scale-100 group-hover/tip:opacity-100',
          open ? 'visible translate-y-0 scale-100 opacity-100' : `invisible ${TIP_SIDE[pos?.side ?? 'top'].from} scale-95 opacity-0`,
        )}
      >
        {text}
      </span>
      )}
    </span>
  );
}

