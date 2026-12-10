import { describe, expect, it } from 'vitest';
import { buildIndexFrom, nextHits, normalize, queryWords, search, searchIndex } from './search';

describe('normalize', () => {
  it('αφαιρεί τόνους και πνεύματα, κρατώντας το μήκος', () => {
    const s = 'Ἡ γέννησίς σου, Χριστὲ ὁ Θεὸς ἡμῶν';
    expect(normalize(s)).toBe('η γεννησισ σου, χριστε ο θεοσ ημων');
    expect(normalize(s)).toHaveLength(s.length);
  });
  it('λέξεις αναζήτησης από 2 γράμματα', () => {
    expect(queryWords('Η γέννησίς σου')).toEqual(['γεννησισ', 'σου']);
  });
});

describe('search', () => {
  const index = buildIndexFrom([
    ['2026-12-24', { vespers: { apolytikia: [{ kind: 'hymn', label: 'Απολυτίκιον', text: 'Ἡ γέννησίς σου, Χριστὲ ὁ Θεὸς ἡμῶν, ἀνέτειλε τῷ κόσμῳ.' }] } }],
    ['2026-12-25', { matins: { full: [{ bk: 'x', items: [{ kind: 'hymn', text: 'Ἡ γέννησίς σου, Χριστὲ ὁ Θεὸς ἡμῶν, ἀνέτειλε τῷ κόσμῳ.' }, { kind: 'say', text: 'Ἀμήν.' }] }] } }],
    ['2026-12-26', { presanctified: { readings: [{ kind: 'read', text: 'Ἐν ἀρχῇ ἦν ὁ Λόγος, καὶ ὁ Λόγος ἦν πρὸς τὸν Θεόν.' }] } }],
  ]);

  it('κάθε κείμενο μία φορά, με όλες τις ημέρες και ακολουθίες', () => {
    expect(index).toHaveLength(2);
    expect(index[0]!.label).toBe('Απολυτίκιον');
    expect(index[0]!.hits).toEqual([
      { date: '2026-12-24', service: 'vespers' },
      { date: '2026-12-25', service: 'matins' },
    ]);
    // Η Προηγιασμένη στον Εσπερινό.
    expect(index[1]!.hits).toEqual([{ date: '2026-12-26', service: 'vespers' }]);
  });

  it('χωρίς τόνους, όλες οι λέξεις, με επισήμανση', () => {
    const r = search(index, 'γεννησις χριστε');
    expect(r).toHaveLength(1);
    expect(r[0]!.parts.filter((p) => p.mark).map((p) => p.text)).toEqual(['γέννησίς', 'Χριστὲ']);
    expect(search(index, 'γεννησις λογος')).toHaveLength(0);
  });

  it('οι επόμενες ημέρες πρώτα', () => {
    expect(nextHits(index[0]!, '2026-12-25')).toEqual([{ date: '2026-12-25', service: 'matins' }]);
    expect(nextHits(index[0]!, '2027-01-01')[0]!.date).toBe('2026-12-25');
  });
});

describe('searchIndex', () => {
  it('βρίσκει το απολυτίκιο των Χριστουγέννων', async () => {
    const index = await searchIndex(new Date(2026, 11, 10, 9));
    const r = search(index, 'η γεννησις σου χριστε');
    expect(r.length).toBeGreaterThan(0);
    expect(r[0]!.entry.hits.some((h) => h.date === '2026-12-25')).toBe(true);
  }, 60_000);
});
