import { describe, expect, it } from 'vitest';
import type { Service, ServiceId, VariableBlock } from '../data/types';
import { applyRoles } from './roles';

const v = (label: string, role?: VariableBlock['role']): VariableBlock => ({ kind: 'var', label, ref: { book: 'Β', path: [] }, role });
const roleOf = (id: ServiceId, label: string, role?: VariableBlock['role']) => {
  const s: Service = { id, title: '', fixedBook: '', notes: [], sections: [{ id: 's', title: '', blocks: [v(label, role)] }] };
  return (applyRoles(s).sections[0]!.blocks[0] as VariableBlock).role;
};

describe('Ρόλοι στα μεταβλητά', () => {
  it('τροπάρια: ο Χορός', () => {
    for (const l of ['Στιχηρό 1/3', 'Απολυτίκιο του Αγίου', 'Κοντάκιο', 'Θεοτοκίο', 'Καταβασία α΄ ωδής', 'Εξαποστειλάριο', 'Κοινωνικό της Κυριακής'])
      expect(roleOf('vespers', l)).toBe('X');
  });

  it('αναγνώσματα, Απόστολος, ψαλμοί: ο Αναγνώστης', () => {
    for (const l of ['Προφητείας Ησαΐου το Ανάγνωσμα', 'Απόστολος', 'Κάθισμα Ψαλτηρίου', 'Στιχολογία']) expect(roleOf('liturgy', l)).toBe('An');
  });

  it('Ευαγγέλιο: του Όρθρου ο ιερέας, της Λειτουργίας ο διάκονος (και με την περικοπή στην ετικέτα)', () => {
    expect(roleOf('orthros', 'Εωθινό Ευαγγέλιο Α΄')).toBe('I');
    expect(roleOf('liturgy', 'Ευαγγέλιο · Λουκάν ιδ΄ 16 – 24')).toBe('D');
    expect(roleOf('vespers', 'Ευαγγέλιο')).toBeUndefined();
    expect(roleOf('liturgy', 'Απόστολος · Κολ. γ΄ 4 – 11')).toBe('An');
    expect(roleOf('liturgy', 'Προκείμενο')).toBe('An');
  });

  it('ό,τι δεν καλύπτουν οι πηγές μένει χωρίς ρόλο· ό,τι ορίζει το βιβλίο δεν αλλάζει', () => {
    expect(roleOf('orthros', 'Συναξάριο')).toBeUndefined();
    expect(roleOf('vespers', 'Προκείμενο Τρίτη εσπέρας')).toBeUndefined();
    for (const l of ['Υπακοή', 'Ωδή α΄', 'Αλληλουιάριο', 'Α΄, Β΄ και Γ΄ αντίφωνο της εορτής']) expect(roleOf('orthros', l)).toBeUndefined();
    expect(roleOf('vespers', 'Απόλυση', 'I')).toBe('I');
  });
});
