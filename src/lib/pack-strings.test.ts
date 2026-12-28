import { expect, it } from 'vitest';
// @ts-expect-error (απλό JavaScript, χωρίς τύπους)
import { packStrings } from '../../scripts/data-chunks.mjs';
import { unpackStrings } from './pack-strings';

it('τα κείμενα γυρίζουν ίδια μετά τη συμπίεση, και κάθε κείμενο γράφεται μία φορά', () => {
  const data = { a: [{ text: 'Κύριε, ἐλέησον.', at: 0 }, { text: 'Κύριε, ἐλέησον.', count: 3 }], own: true, none: null };
  const packed = packStrings(data);
  expect(packed[1]).toEqual(['Κύριε, ἐλέησον.']);
  expect(unpackStrings(structuredClone(packed))).toEqual(data);
});
