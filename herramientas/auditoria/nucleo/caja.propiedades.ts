import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { contiene, interseccion, sobresale, union } from './caja.ts';
import type { Caja } from './caja.ts';

const coordenada = fc.integer({ min: -2000, max: 2000 });
const medida = fc.integer({ min: 1, max: 2000 });
const cajas: fc.Arbitrary<Caja> = fc.record({ x: coordenada, y: coordenada, ancho: medida, alto: medida });

describe('cajas', () => {
  test.prop([cajas, cajas])('la intersección no depende del orden y cabe en las dos', (a, b) => {
    const comun = interseccion(a, b);
    expect(comun).toEqual(interseccion(b, a));
    if (comun !== null) {
      expect(contiene(a, comun)).toBe(true);
      expect(contiene(b, comun)).toBe(true);
    }
  });

  test.prop([fc.array(cajas, { minLength: 1, maxLength: 8 })])('la unión contiene cada caja', (lista) => {
    const todas = union(lista);
    for (const caja of lista) expect(todas !== null && contiene(todas, caja)).toBe(true);
  });

  test.prop([cajas, cajas])(
    'una caja no sobresale de otra justo cuando cabe en ella',
    (interior, exterior) => {
      const { izquierda, derecha, arriba, abajo } = sobresale(interior, exterior);
      expect(Math.max(izquierda, derecha, arriba, abajo) === 0).toBe(contiene(exterior, interior));
    },
  );
});
