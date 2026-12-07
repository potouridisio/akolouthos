import { describe, expect, it } from 'vitest';
import { loose } from './greek';
import { cleanText, findRepeats } from './repeats';
import { isDoxaHeading, lineTip, splitDoxaHeading } from '../typikon/tips';

describe('Πολυτονικό: οι κανόνες (μονοτονικοί) ταιριάζουν και με τα κείμενα των βιβλίων', () => {
  it('γράμματα με πνεύματα, τόνους, υπογεγραμμένη, και στις κλάσεις', () => {
    expect(loose(/Δόξα Πατρί και Υιώ και [Αα]γίω Πνεύματι/).test('Δόξα Πατρὶ καὶ Υἱῷ καὶ Ἁγίῳ Πνεύματι')).toBe(true);
    expect(loose(/Ευλογητός ο Θεός ημών/).test('Εὐλογητὸς ὁ Θεὸς ἡμῶν')).toBe(true);
    // Και το μονοτονικό, όπως πριν. Όχι άλλη λέξη.
    expect(loose(/Ευλογητός ο Θεός ημών/).test('Ευλογητός ο Θεός ημών')).toBe(true);
    expect(loose(/Ευλογητός/).test('Εὐλογημένη')).toBe(false);
  });

  it('η φράση της οδηγίας βρίσκεται στη θέση της, με το πολυτονικό κείμενο', () => {
    const text = 'Ὅτι πρέπει σοι πᾶσα δόξα, τῷ Πατρὶ καὶ τῷ Υἱῷ καὶ τῷ Ἁγίῳ Πνεύματι.';
    const m = loose(/τω Πατρί και τω Υιώ και τω [Αα]γίω Πνεύματι/).exec(text);
    expect(m?.[0]).toBe('τῷ Πατρὶ καὶ τῷ Υἱῷ καὶ τῷ Ἁγίῳ Πνεύματι');
  });

  it('άνω τελεία και ερωτηματικό με τους δύο κωδικούς τους', () => {
    expect(loose(/ημών· και/).test('ἡμῶν· καὶ')).toBe(true);
    expect(loose(/ημών; και/).test('ἡμῶν; καὶ')).toBe(true);
  });

  it('επαναλήψεις στο πολυτονικό', () => {
    expect(findRepeats('Κύριε, ἐλέησον. (τρίς)').map((r) => r.times)).toEqual([3]);
    expect(findRepeats('Κύριε, ἐλέησον. (ἐκ γ´)').map((r) => r.times)).toEqual([3]);
    expect(findRepeats('Κύριε, ἐλέησον. (δίς)').map((r) => r.times)).toEqual([2]);
    expect(cleanText('Κύριε, ἐλέησον. Κύριε, ἐλέησον. Κύριε, ἐλέησον.')).toBe('Κύριε, ἐλέησον. (3)');
    expect(cleanText('Ἀμήν. Κύριε, ἐλέησον. Κύριε, ἐλέησον.')).toBe('Ἀμήν. Κύριε, ἐλέησον. (2)');
    expect(cleanText('Ἅγιος ὁ Θεός· Ἅγιος ὁ Θεός·')).toBe('Ἅγιος ὁ Θεός· (2)');
  });

  it('σταυρός και «Δόξα…» στο πολυτονικό', () => {
    expect(lineTip('Δόξα Πατρὶ καὶ Υἱῷ καὶ Ἁγίῳ Πνεύματι.')).not.toBeNull();
    expect(lineTip('Ἅγιος ὁ Θεός, Ἅγιος ἰσχυρός, Ἅγιος ἀθάνατος, ἐλέησον ἡμᾶς.')).not.toBeNull();
    expect(isDoxaHeading('Δόξα Πατρί…')).toBe(true);
    expect(splitDoxaHeading('Δόξα… Καὶ νῦν… Θεοτοκίον')).toEqual({ said: 'Δόξα… Καὶ νῦν…', title: 'Θεοτοκίον' });
  });
});
