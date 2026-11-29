import { describe, expect, it } from 'vitest';
// @ts-expect-error -- module του Node σε test (το project δεν έχει @types/node για τον browser κώδικα)
import { writeFileSync } from 'node:fs';
import { auditYear, summarize } from './audit';

declare const process: { env: Record<string, string | undefined> };

describe('Έλεγχος πληρότητας έτους', () => {
  it('γράφει την αναφορά και δεν έχει διαφωνίες με το βιβλίο', () => {
    const issues = auditYear();
    const report = process.env.AUDIT_REPORT ?? (process.env.npm_lifecycle_event === 'audit' ? 'audit-report.md' : '');
    if (report) {
      writeFileSync(
        report,
        `# Αναφορά πληρότητας (1/9/2026 – 31/8/2027)\n\nΣύνολο: ${issues.length}\n\n${summarize(issues)}\n`,
      );
    }
    // Ο αριθμός των στίχων και η Λιτή πρέπει να συμφωνούν πάντα με το Μηναίο.
    expect(issues.filter((x) => x.kind !== 'κενό').map((x) => `${x.date} ${x.kind} ${x.detail}`)).toEqual([]);
  }, 120_000);
});
