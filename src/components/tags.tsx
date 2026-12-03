/** Κωδικός κομματιού για τη Λειτουργία ελέγχου. */
export function CodeTag({ code }: { code: string }) {
  return (
    <span className="mr-2 rounded border border-line bg-paper-2 px-1 align-middle font-sans text-xs text-ink-soft">
      {code}
    </span>
  );
}
