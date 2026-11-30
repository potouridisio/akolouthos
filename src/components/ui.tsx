import type { ButtonHTMLAttributes, ReactNode, SVGProps } from 'react';

/**
 * Κοινά δομικά στοιχεία UI, ώστε όλα να έχουν ίδια ύψη, γωνίες και αποστάσεις:
 * Σχήματα (ένα σύστημα, όπως το λογότυπο): μικρά στοιχεία rounded-lg/xl (κουμπιά, ετικέτες, σήματα) · μεγάλα rounded-2xl (κάρτες, πλακίδια).
 */

/** Ενιαία κίνηση για κάθε αλλαγή κατάστασης (χρώμα, σκιά, μετακίνηση). */
export const MOTION = 'transition duration-200 ease-out';

// ───────────── Εικονίδια (stroke 1.75, 24×24) ─────────────

type IconProps = SVGProps<SVGSVGElement>;

function Svg({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-6"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconChurch = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 2v4M10 4h4" />
    <path d="M6 21V11l6-5 6 5v10" />
    <path d="M3 21h18" />
    <path d="M10 21v-4a2 2 0 0 1 4 0v4" />
  </Svg>
);

export const IconSliders = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" />
    <circle cx="16" cy="6" r="2" />
    <circle cx="10" cy="12" r="2" />
    <circle cx="18" cy="18" r="2" />
  </Svg>
);

export const IconClose = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const IconChevron = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 6l6 6-6 6" />
  </Svg>
);

export const IconChevronLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15 6l-6 6 6 6" />
  </Svg>
);

export const IconPin = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </Svg>
);

export const IconBook = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z" />
    <path d="M12 6v14" />
  </Svg>
);

// ───────────── Κουμπιά ─────────────

type Variant = 'primary' | 'secondary' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-byz text-byz-ink shadow-sm hover:brightness-110',
  secondary: 'border border-line bg-paper-2 text-ink hover:bg-line/60',
  ghost: 'text-brand hover:bg-paper-2',
};

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold ${MOTION} disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

/** Στρογγυλό κουμπί εικονιδίου (11×11). `tone="onDark"` για την κόκκινη κεφαλίδα. */
export function IconButton({
  tone = 'default',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'default' | 'onDark' }) {
  const t = tone === 'onDark' ? 'bg-white/10 text-byz-ink hover:bg-white/20' : 'bg-card text-ink ring-1 ring-line hover:bg-paper-2';
  return (
    <button
      type="button"
      className={`inline-flex size-12 flex-none items-center justify-center rounded-lg ${MOTION} ${t} ${className}`}
      {...props}
    />
  );
}

// ───────────── Ετικέτες ─────────────

/** Ετικέτα πληροφορίας (κεφαλίδα). */
export function Pill({ children, tone = 'default', ...rest }: { children: ReactNode; tone?: 'default' | 'onDark'; 'data-part'?: string }) {
  const t = tone === 'onDark' ? 'bg-white/10 text-byz-ink ring-white/15' : 'bg-card text-ink-soft ring-line';
  return (
    <span {...rest} className={`inline-flex min-h-8 flex-none items-center whitespace-nowrap rounded-lg px-4 py-1 text-xs font-medium ring-1 ${t}`}>
      {children}
    </span>
  );
}

/** Επιλέξιμο chip (ενότητες). `active` = η ενότητα όπου βρίσκεται τώρα η ανάγνωση. */
export function Chip({
  gold,
  active,
  children,
  onClick,
}: {
  gold?: boolean;
  active?: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  const tone = active
    ? 'border-transparent bg-ink text-paper shadow-sm'
    : gold
      ? 'border-gold-line/60 bg-card text-gold'
      : 'border-line bg-card text-ink-soft hover:text-ink';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'location' : undefined}
      data-active={active ? 'true' : undefined}
      className={`inline-flex h-8 flex-none items-center whitespace-nowrap rounded-lg border px-4 text-xs font-medium ${MOTION} ${tone}`}
    >
      {children}
    </button>
  );
}

// ───────────── Φόρμες ─────────────

/** Διακόπτης (switch) με ετικέτα και προαιρετική επεξήγηση. */
export function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 py-1">
      <span className="text-sm">
        {label}
        {hint && <span className="mt-0.5 block text-xs text-ink-soft">{hint}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-8 w-12 flex-none rounded-full bg-line transition duration-200 ease-out peer-checked:bg-byz peer-focus-visible:ring-2 peer-focus-visible:ring-gold-line after:absolute after:left-1 after:top-1 after:size-6 after:rounded-full after:bg-white after:shadow-sm after:transition after:duration-200 after:ease-out peer-checked:after:translate-x-4" />
    </label>
  );
}

/** Κάρτα ομάδας ρυθμίσεων. */
export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-line">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand">{title}</h3>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return <p className="text-xs text-ink-soft">{children}</p>;
}

export function FieldLabel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-2 text-sm">
      <span className="text-xs font-medium text-ink-soft">{label}</span>
      {children}
    </label>
  );
}

/** Λογότυπο του «Ακολούθου»: συμπαγές «Α» με σταυρό στο εσωτερικό του (ίδιο με το public/icon.svg). */
export function Logo({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id="logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4c86f0" />
          <stop offset="1" stopColor="#1e3f9e" />
        </linearGradient>
        <mask id="logo-cut">
          <rect width="100" height="100" fill="#fff" />
          <rect x="45.5" y="33" width="9" height="31" rx="2" fill="#000" />
          <rect x="39" y="42" width="22" height="8.5" rx="2" fill="#000" />
          <path d="M41 88 L45 75 H55 L59 88 Z" fill="#000" />
        </mask>
      </defs>
      <rect width="100" height="100" rx="20" fill="url(#logo-bg)" />
      <g transform="translate(50 52) scale(0.86) translate(-50 -51)">
        <path d="M50 14 L83 84 H17 Z" fill="#fff" stroke="#fff" strokeWidth="6" strokeLinejoin="round" mask="url(#logo-cut)" />
      </g>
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
