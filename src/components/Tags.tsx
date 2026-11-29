/** Κόκκινη ετικέτα ρόλου (Ι., Δ., Χ., Αν., Στίχ.). */
export function RoleTag({ label }: { label: string }) {
  return <span className="mr-1.5 font-sans text-xs font-semibold tracking-wide text-rubric">{label}</span>;
}

/** Κωδικός κομματιού για τη Λειτουργία ελέγχου. */
export function CodeTag({ code }: { code: string }) {
  return (
    <span className="mr-1.5 rounded border border-line bg-paper-2 px-1 align-middle font-sans text-xs text-ink-soft">
      {code}
    </span>
  );
}
