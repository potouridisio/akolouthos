import { describe, expect, it } from 'vitest';
import { substitute } from './format';
import { DEFAULT_SETTINGS, stratosText } from '../hooks/use-settings';

const PETITION = 'Υπέρ του ευσεβούς ημών έθνους, πάσης αρχής και εξουσίας εν αυτώ{STRATOS}, του Κυρίου δεηθώμεν.';
const say = (ethnos: (typeof DEFAULT_SETTINGS)['ethnos']) => substitute(PETITION, '', stratosText({ ...DEFAULT_SETTINGS, ethnos }));

describe('Δέηση για το έθνος (ρύθμιση)', () => {
  it('σύντομη: όπως στο Ιερατικό (προεπιλογή)', () => {
    expect(DEFAULT_SETTINGS.ethnos).toBe('short');
    expect(say('short')).toBe('Υπέρ του ευσεβούς ημών έθνους, πάσης αρχής και εξουσίας εν αυτώ, του Κυρίου δεηθώμεν.');
  });

  it('με τον στρατό, και με τα σώματα ασφαλείας', () => {
    expect(say('army')).toBe(
      'Υπέρ του ευσεβούς ημών έθνους, πάσης αρχής και εξουσίας εν αυτώ, και του κατά ξηράν, θάλασσαν και αέρα φιλοχρίστου ημών στρατού, του Κυρίου δεηθώμεν.',
    );
    expect(say('security')).toContain('φιλοχρίστου ημών στρατού και των σωμάτων ασφαλείας, του Κυρίου δεηθώμεν.');
  });
});
