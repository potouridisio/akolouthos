import { it } from 'vitest';
// @ts-expect-error node
import { writeFileSync } from 'node:fs';
import { addDays, ymd } from './calendar';
import { buildDay, buildService, SERVICE_ORDER } from './typikon';
it('gaps', () => {
  const rows: string[] = [];
  for (let i = 0; i < 365; i++) {
    const date = addDays(ymd(2026, 9, 1), i);
    const ctx = buildDay(date);
    for (const id of SERVICE_ORDER) {
      if (id === 'paraklisi') continue;
      const s = buildService(id, ctx);
      for (const sec of s.sections) for (const b of sec.blocks as any[]) if (b.kind === 'var' && !b.text)
        rows.push([date.toISOString().slice(0, 10), ctx.weekday, ctx.period, id, sec.id, b.label, JSON.stringify(b.ref ?? b.source ?? '')].join('\t'));
    }
  }
  writeFileSync('gaps.tsv', rows.join('\n'));
}, 300000);
