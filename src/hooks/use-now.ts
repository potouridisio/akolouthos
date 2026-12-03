import { useEffect, useState } from 'react';

/** Παράσταση «YYYY-MM-DDTHH:mm» → Date (τοπική ώρα). */
function parseLocalDateTime(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
}

/** Η τρέχουσα στιγμή (ανανεώνεται κάθε 30″), ή η ώρα δοκιμής από τις ρυθμίσεις. */
export function useNow(testDateTime: string | null): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (testDateTime) return;
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, [testDateTime]);
  if (testDateTime) return parseLocalDateTime(testDateTime) ?? now;
  return now;
}
