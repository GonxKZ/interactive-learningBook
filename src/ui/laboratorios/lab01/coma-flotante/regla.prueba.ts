import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { ConfiguracionDeFlotante } from '#dominio/laboratorios/lab01/coma-flotante/estado.ts';
import { CON_CALMA, configurar, historia, PLAZO } from './_pruebas/historia.ts';
import { aNumero, colocar, marcasVistas, primerBitDistinto } from './regla.ts';

const elFinal = (configuracion: ConfiguracionDeFlotante) => {
  const ultimo = historia(configuracion).at(-1);
  if (ultimo === undefined) throw new Error('El programa no tiene pasos');
  return ultimo.estado;
};

describe('la regla', () => {
  it('antes de operar no se sabe dónde cae nada, y el alfiler espera fuera', () => {
    const [primero] = historia(configurar(['0.1', '0.2', '0.3']));
    if (primero === undefined) throw new Error('El programa no tiene pasos');
    expect(colocar(primero.estado)).toMatchObject({ seSabe: false, alfiler: 0.97 });
  });

  it('un empate cuelga justo en medio, y el alfiler va a la marca par', () => {
    const { abajo, arriba, exacto, alfiler } = colocar(elFinal(configurar(['16777216', '1', '0'])));
    expect(exacto).toBeCloseTo((abajo + arriba) / 2);
    expect(alfiler).toBe(abajo);
    const elOtro = colocar(elFinal(configurar(['16777218', '1', '0'])));
    expect(elOtro.alfiler).toBe(elOtro.arriba);
  });

  it('si el resultado existe hay una sola marca', () => {
    expect(colocar(elFinal(configurar(['1', '2', '3'])))).toEqual({
      abajo: 0.5,
      arriba: 0.5,
      exacto: 0.5,
      alfiler: 0.5,
      justo: true,
      seSabe: true,
    });
  });

  test.prop(
    [
      fc.double({ noNaN: true, noDefaultInfinity: true }),
      fc.double({ noNaN: true, noDefaultInfinity: true }),
      fc.constantFrom('al-par', 'hacia-cero', 'hacia-arriba', 'hacia-abajo'),
    ],
    CON_CALMA,
  )(
    'la plomada cae siempre entre las dos marcas, y el alfiler en una',
    (a, b, modo) => {
      const estado = elFinal(configurar([String(a), String(b), '0'], { formato: 'binary64', modo }));
      const { abajo, arriba, exacto, alfiler } = colocar(estado);
      expect(exacto).toBeGreaterThanOrEqual(abajo);
      expect(exacto).toBeLessThanOrEqual(arriba);
      expect([abajo, arriba]).toContain(alfiler);
    },
    PLAZO,
  );

  it('un cociente se pasa a número sin perder los que son enormes', () => {
    expect(aNumero({ num: 1n, den: 3n })).toBeCloseTo(1 / 3);
    expect(aNumero({ num: 3n * 10n ** 400n, den: 4n * 10n ** 400n })).toBe(0.75);
  });
});

describe('el primer bit distinto', () => {
  it('no hay ninguno hasta que se comparan, y después es el mismo en las dos variables', () => {
    const pasos = historia(configurar(['0.1', '0.2', '0.3'], { formato: 'binary64' }));
    const en = (nombre: string) => pasos.map(({ estado }) => primerBitDistinto(estado, nombre));
    expect(
      en('s')
        .slice(0, -1)
        .every((bit) => bit === null),
    ).toBe(true);
    // 0,30000000000000004 y 0,3 son vecinos: 0x…3334 y 0x…3333.
    expect(en('s').at(-1)).toBe(2);
    expect(en('c').at(-1)).toBe(2);
    expect(en('a').at(-1)).toBeNull();
  });

  it('si son iguales no hay ninguno', () => {
    expect(primerBitDistinto(elFinal(configurar(['1', '2', '3'])), 's')).toBeNull();
  });
});

describe('la regla entera de 8 bits', () => {
  it('se llena al recorrer los patrones, y los infinitos y NaN no tienen sitio', () => {
    expect(marcasVistas(0n)).toEqual([0]);
    expect(marcasVistas(255n)).toHaveLength(120);
    expect(marcasVistas(255n).at(-1)).toBe(1);
  });

  it('de 0 a 2 caben más de la mitad', () => {
    expect(marcasVistas(255n, 2)).toHaveLength(65);
  });
});
