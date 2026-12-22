import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { apartadoDelante } from './apartado.ts';

const TITULARES = [
  { id: 'uno', arriba: -900 },
  { id: 'dos', arriba: -40 },
  { id: 'tres', arriba: 500 },
];

describe('el apartado que el lector tiene delante', () => {
  it('es el del último titular que ha pasado la línea de lectura', () => {
    expect(apartadoDelante(TITULARES, 200)).toBe('dos');
    expect(apartadoDelante(TITULARES, 500)).toBe('tres');
    expect(apartadoDelante(TITULARES, 499)).toBe('dos');
  });

  it('antes del primer titular no es ninguno', () => {
    expect(apartadoDelante(TITULARES, -1000)).toBeNull();
    expect(apartadoDelante([], 200)).toBeNull();
  });

  test.prop([
    fc.array(fc.integer({ min: -5000, max: 5000 }), { maxLength: 30 }),
    fc.integer({ min: 0, max: 900 }),
  ])('al bajar por la página nunca retrocede', (alturas, linea) => {
    const titulares = alturas.toSorted((a, b) => a - b).map((arriba, i) => ({ id: String(i), arriba }));
    const lugar = (desplazado: number): number =>
      Number(
        apartadoDelante(
          titulares.map(({ id, arriba }) => ({ id, arriba: arriba - desplazado })),
          linea,
        ) ?? -1,
      );
    expect(lugar(100)).toBeGreaterThanOrEqual(lugar(0));
  });
});
