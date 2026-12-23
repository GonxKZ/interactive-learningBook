import { describe, expect, it } from 'vitest';
import { PARECIDAS, conLetrasDeL, decirFamilia, numeroUnicode, primeraParecida } from './parecidas.ts';

describe('las letras que parecen de L y no lo son', () => {
  it('se cambian por otra de L que mide lo mismo', () => {
    for (const letra of PARECIDAS.slice(0, PARECIDAS.indexOf('\uFF01'))) {
      expect(conLetrasDeL(letra)).toMatch(/^[A-Za-z]$/u);
    }
    expect(conLetrasDeL('АВЕКМНОРСТУХІЈЅ аеорсухіјѕԁ')).toBe('ABEKMHOPCTYXIJS aeopcyxijsd');
    expect(conLetrasDeL('ΑΒΕΖΗΙΚΜΝΟΡΤΥΧ οι')).toBe('ABEZHIKMNOPTYX oi');
    expect(conLetrasDeL('ａｂ（１）；')).toBe('ab(1);');
    expect(conLetrasDeL('año_1')).toBe('año_1');
  });

  it('se busca la primera de un trozo', () => {
    expect(primeraParecida('caѕaѕ')).toEqual({ escrita: 'ѕ', parece: 's' });
    expect(primeraParecida('b；')).toEqual({ escrita: '；', parece: ';' });
    expect(primeraParecida('casa')).toBeNull();
  });

  it('tienen un número y una familia', () => {
    expect([numeroUnicode('а'), numeroUnicode('\n'), numeroUnicode('🚀')]).toEqual([
      'U+0430',
      'U+000A',
      'U+1F680',
    ]);
    expect(decirFamilia('а')).toBe('del alfabeto cirílico');
    expect(decirFamilia('ο')).toBe('del alfabeto griego');
    expect(decirFamilia('ａ')).toContain('de ancho completo');
  });
});
