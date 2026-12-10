// Αρχείο ημερολογίου (iCalendar, RFC 5545): μία ολοήμερη εγγραφή ανά ημέρα με τις μνήμες και τη νηστεία. Το κινητό
// (Google, Apple, Outlook) γράφεται συνδρομητής στη διεύθυνσή του και το ενημερώνει μόνο του.

export interface IcsDay {
  date: Date;
  summary: string;
  description: string;
  url: string;
}

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const utc = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

/** Κείμενο τιμής: «\», «;», «,» και αλλαγές γραμμής με διαφυγή. */
export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Γραμμές έως 75 bytes (UTF-8): οι επόμενες αρχίζουν με κενό. Δεν κόβεται χαρακτήρας στη μέση. */
export function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    const limit = out.length ? 74 : 75;
    if (bytes + n > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export function calendarIcs(days: IcsDay[], opts: { name: string; host: string; stamp: Date }): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${opts.host}//Eortologio//EL`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(opts.name)}`,
    'X-WR-TIMEZONE:Europe/Athens',
    // Ενημέρωση μία φορά την ημέρα (όπως το build του site).
    'REFRESH-INTERVAL;VALUE=DURATION:P1D',
    'X-PUBLISHED-TTL:P1D',
  ];
  for (const d of days) {
    const next = new Date(d.date.getFullYear(), d.date.getMonth(), d.date.getDate() + 1);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ymd(d.date)}@${opts.host}`,
      `DTSTAMP:${utc(opts.stamp)}`,
      `DTSTART;VALUE=DATE:${ymd(d.date)}`,
      `DTEND;VALUE=DATE:${ymd(next)}`,
      `SUMMARY:${escapeText(d.summary)}`,
      `DESCRIPTION:${escapeText(d.description)}`,
      `URL:${d.url}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
