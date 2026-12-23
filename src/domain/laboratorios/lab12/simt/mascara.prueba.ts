import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { carrilesDe, contar, esta, juntar, mascaraDe, quitar } from './mascara.ts';

const mascara = fc.nat(0xffff_ffff);

describe('las máscaras', () => {
  it('son enteros sin signo, también con el carril 31', () => {
    expect(mascaraDe([])).toBe(0);
    expect(mascaraDe([0, 5])).toBe(33);
    expect(mascaraDe([31])).toBe(2_147_483_648);
    expect([esta(33, 5), esta(33, 4), esta(2_147_483_648, 31)]).toEqual([true, false, true]);
  });

  test.prop([mascara, mascara])('se juntan y se quitan carril a carril', (una, otra) => {
    const suyos = new Set(carrilesDe(una));
    expect(mascaraDe(suyos)).toBe(una);
    expect(contar(una)).toBe(suyos.size);
    expect(carrilesDe(quitar(una, otra))).toEqual([...suyos].filter((carril) => !esta(otra, carril)));
    expect(new Set(carrilesDe(juntar(una, otra)))).toEqual(new Set([...suyos, ...carrilesDe(otra)]));
  });
});
