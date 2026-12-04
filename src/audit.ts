import { isCovered } from './lib/coverage';
// Έλεγχος πληρότητας για ένα ολόκληρο λειτουργικό έτος: τι λείπει και πού διαφωνούμε με το βιβλίο.
// Τρέχει με «npm run audit» (γράφει το audit-report.md) και ως test (δεν επιτρέπει χειροτέρευση).
import type { Service, ServiceId } from './data/types';
import { addDays, mmdd, ymd } from './calendar';
import { buildDay, buildService, SERVICE_ORDER } from './typikon';
import { menaionTexts } from './data/imported';
import { rubricVerses } from './typikon/stichera';

interface AuditIssue {
  date: string;
  service: ServiceId;
  kind: 'κενό' | 'στίχοι' | 'Λιτή';
  detail: string;
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function stichCount(s: Service): number {
  const sec = s.sections.find((x) => x.id === 'lord-i-have-cried');
  const s2 = sec;
  const blocks = s2?.blocks ?? [];
  const end = blocks.findIndex((b) => b.kind === 'text' && /^Δόξα Πατρί/.test(b.text));
  // Τα στιχηρά: οι ύμνοι πριν από το «Δόξα» (οποιαδήποτε ετικέτα: του βιβλίου ή του DCS).
  return (end < 0 ? blocks : blocks.slice(0, end)).filter((b) => b.kind === 'var').length;
}

/** Ετικέτα χωρίς αριθμούς, για ομαδοποίηση («Στιχηρό 4/8 · του Αγίου» → «Στιχηρό · του Αγίου»). */
const group = (label: string) => label.replace(/\s*\d+\/\d+/, '').replace(/\s+\d+$/, '');

export function auditYear(start = ymd(2026, 9, 1), days = 365): AuditIssue[] {
  const out: AuditIssue[] = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(start, i);
    const ctx = buildDay(date);
    const men = menaionTexts(mmdd(date));
    for (const id of SERVICE_ORDER) {
      if (id === 'paraklesis') continue;
      const s = buildService(id, ctx);
      for (const sec of s.sections) {
        for (const b of sec.blocks) {
          if (b.kind === 'var' && !b.text) out.push({ date: iso(date), service: id, kind: 'κενό', detail: group(b.label) });
        }
      }
      // Στις ημέρες του DCS πηγή είναι το DCS, όχι το Μηναίο που είχαμε εισαγάγει.
      if (id !== 'vespers' || isCovered(date)) continue;
      // Στίχοι: όταν το Μηναίο ορίζει αριθμό και η ημέρα ακολουθεί μόνο το Μηναίο (όχι Κυριακή/Σάββατο εσπέρας, όχι περίοδος).
      const fromBook = rubricVerses(men?.vespers?.stichera?.[0]?.label);
      const menaionOnly = !ctx.isSunday && ctx.period === 'ordinary' && ctx.festal;
      if (fromBook && menaionOnly && stichCount(s) !== fromBook) {
        out.push({ date: iso(date), service: id, kind: 'στίχοι', detail: `βιβλίο ${fromBook}, εμείς ${stichCount(s)}` });
      }
      if (men?.vespers?.lity?.length && ctx.period === 'ordinary' && !s.sections.some((x) => x.id === 'lity')) {
        out.push({ date: iso(date), service: id, kind: 'Λιτή', detail: 'το Μηναίον έχει Λιτή' });
      }
    }
  }
  return out;
}

/** Σύνοψη: πλήθος ανά είδος/ακολουθία/ετικέτα, με παραδείγματα ημερομηνιών. */
export function summarize(issues: AuditIssue[]): string {
  const by = new Map<string, string[]>();
  for (const x of issues) {
    const k = `${x.kind} · ${x.service} · ${x.detail}`;
    by.set(k, [...(by.get(k) ?? []), x.date]);
  }
  const rows = [...by.entries()].sort((a, b) => b[1].length - a[1].length);
  return rows.map(([k, ds]) => `- ${k}: ${ds.length} (π.χ. ${ds.slice(0, 3).join(', ')})`).join('\n');
}
