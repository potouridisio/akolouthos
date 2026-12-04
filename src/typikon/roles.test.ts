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
    for (const l of ['Στιχηρόν 1/3', 'Απολυτίκιον του Αγίου', 'Κοντάκιον', 'Θεοτοκίον', 'Καταβασία α΄ ωδής', 'Εξαποστειλάριον', 'Κοινωνικόν της Κυριακής'])
      expect(roleOf('vespers', l)).toBe('X');
  });

  it('αναγνώσματα, Απόστολος, ψαλμοί: ο Αναγνώστης', () => {
    for (const l of ['Προφητείας Ησαΐου το Ανάγνωσμα', 'Απόστολος', 'Κάθισμα του Ψαλτηρίου', 'Στιχολογία']) expect(roleOf('liturgy', l)).toBe('An');
  });

  it('Ευαγγέλιον: του Όρθρου ο ιερέας, της Λειτουργίας ο διάκονος (και με την περικοπή στην ετικέτα)', () => {
    expect(roleOf('orthros', 'Εωθινόν Ευαγγέλιον Α΄')).toBe('I');
    expect(roleOf('liturgy', 'Ευαγγέλιον · Λουκάν ιδ΄ 16 – 24')).toBe('D');
    expect(roleOf('vespers', 'Ευαγγέλιον · Ιω. κ΄ 19 – 25')).toBe('D');
    expect(roleOf('liturgy', 'Απόστολος · Κολ. γ΄ 4 – 11')).toBe('An');
    expect(roleOf('liturgy', 'Προκείμενον')).toBe('An');
    expect(roleOf('liturgy', 'Αλληλουιάριον · Ήχος πλ. δ΄')).toBe('An');
    expect(roleOf('orthros', 'Στιχολογία · Καθίσματα')).toBe('An');
    expect(roleOf('orthros', 'Συναξάριον της περιόδου')).toBe('An');
  });

  it('προκείμενα Εσπερινού και Όρθρου, «Θεός Κύριος», αντίφωνα: ο Χορός· Κατηχητικός λόγος: ο ιερέας', () => {
    expect(roleOf('vespers', 'Προκείμενον Τρίτη εσπέρας')).toBe('X');
    expect(roleOf('vespers', 'Μέγα προκείμενον')).toBe('X');
    expect(roleOf('orthros', 'Προκείμενον Όρθρου της εορτής')).toBe('X');
    expect(roleOf('orthros', 'Θεός Κύριος')).toBe('X');
    expect(roleOf('liturgy', 'Α΄, Β΄ και Γ΄ αντίφωνο της εορτής')).toBe('X');
    expect(roleOf('orthros', 'Κατηχητικός λόγος του Ιωάννου του Χρυσοστόμου')).toBe('I');
  });

  it('ό,τι δεν καλύπτουν οι πηγές μένει χωρίς ρόλο· ό,τι ορίζει το βιβλίο δεν αλλάζει', () => {
    expect(roleOf('orthros', 'Οίκος')).toBeUndefined();
  });

  it('κανόνας (ωδές) και Υπακοή: ο ψάλτης στο αναλόγιο (Χ), είτε ψάλλονται είτε διαβάζονται', () => {
    for (const l of ['Υπακοή', 'Ωδή α΄', 'Ωδή θ΄ · Κανόνες']) expect(roleOf('orthros', l)).toBe('X');
    expect(roleOf('compline', 'Κανών της ημέρας')).toBe('X');
    expect(roleOf('vespers', 'Απόλυσις', 'I')).toBe('I');
  });
});
