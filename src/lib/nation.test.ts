import { describe, expect, it } from 'vitest';
import { substitute } from './format';
import { DEFAULT_SETTINGS, armedForcesText } from '../hooks/use-settings';

const PETITION = 'Υπέρ του ευσεβούς ημών έθνους, πάσης αρχής και εξουσίας εν αυτώ{ARMED_FORCES}, του Κυρίου δεηθώμεν.';
const say = (nation: (typeof DEFAULT_SETTINGS)['nation']) => substitute(PETITION, '', armedForcesText({ ...DEFAULT_SETTINGS, nation }));

describe('Δέηση για το έθνος (ρύθμιση)', () => {
  it('σύντομη: όπως στο Ιερατικό (προεπιλογή)', () => {
    expect(DEFAULT_SETTINGS.nation).toBe('short');
    expect(say('short')).toBe('Υπέρ του ευσεβούς ημών έθνους, πάσης αρχής και εξουσίας εν αυτώ, του Κυρίου δεηθώμεν.');
  });

  it('με τον στρατό, και με τα σώματα ασφαλείας', () => {
    expect(say('army')).toBe(
      'Υπέρ του ευσεβούς ημών έθνους, πάσης αρχής και εξουσίας εν αυτώ, και του κατά ξηράν, θάλασσαν και αέρα φιλοχρίστου ημών στρατού, του Κυρίου δεηθώμεν.',
    );
    expect(say('security')).toContain('φιλοχρίστου ημών στρατού και των σωμάτων ασφαλείας, του Κυρίου δεηθώμεν.');
  });
});
