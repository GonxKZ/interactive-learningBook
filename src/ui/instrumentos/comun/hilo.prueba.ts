import { fc, test as propiedad } from '@fast-check/vitest';
import { expect, test } from 'vitest';
import { carrilesDe, esquinasDe, tender } from './hilo.ts';
import type { Cabo, Enlace, Hoja } from './hilo.ts';

/** Ocho casillas por renglón, con dos carriles a la izquierda y tres a la derecha. */
const HOJA: Hoja = {
  blanco: 0.25,
  orillas: { izquierda: [-0.1, -0.2], derecha: [8.1, 8.2, 8.3] },
  esquina: [0.15, 0.09],
};

const casilla: fc.Arbitrary<Cabo> = fc.record({
  fila: fc.integer({ min: 0, max: 7 }),
  x: fc.integer({ min: 0, max: 7 }).map((lugar) => lugar + 0.5),
});
const encima: fc.Arbitrary<Cabo> = fc.record({
  fila: fc.constant(-1),
  x: fc.integer({ min: 0, max: 80 }).map((parte) => parte / 10),
});
const enlace: fc.Arbitrary<Enlace> = fc.record({
  desde: fc.oneof(casilla, encima),
  hacia: casilla,
  lado: fc.constantFrom('izquierda', 'derecha'),
});

const POCO = 1e-9;

propiedad.prop([enlace, fc.nat({ max: 2 })])(
  'el hilo no pasa por encima de ninguna casilla',
  (uno, carril) => {
    const esquinas = esquinasDe(uno, carril % HOJA.orillas[uno.lado].length, HOJA);
    for (const [lugar, [x, y]] of esquinas.slice(1).entries()) {
      const [antesX, antesY] = esquinas[lugar] ?? [x, y];
      const [arriba, abajo] = [Math.min(y, antesY), Math.max(y, antesY)];
      // Solo cambia de sitio en una dirección cada vez.
      expect(x === antesX || y === antesY).toBe(true);
      if (x > 0 && x < 8) {
        const renglon = Math.floor(arriba + POCO);
        expect(abajo - renglon).toBeLessThanOrEqual(HOJA.blanco + POCO);
      }
    }
  },
);

propiedad.prop([enlace])('empieza en el borde de una casilla y acaba en el de la otra', (uno) => {
  const [hilo] = tender([uno], HOJA);
  const borde = hilo?.sube === true ? uno.hacia.fila + 1 : uno.hacia.fila + HOJA.blanco;
  expect(hilo).toMatchObject({ x: uno.hacia.x, y: borde });
  expect(hilo?.traza).toMatch(new RegExp(`^M${String(uno.desde.x)} `, 'u'));
});

test('dos hilos que bajan a la vez por la misma orilla no van por el mismo carril', () => {
  // La cabeza lleva a la fila 2, de ahí se sube a la 0 y de la 0 se baja a la 5.
  const derecha: readonly Enlace[] = [
    { desde: { fila: -1, x: 8 }, hacia: { fila: 2, x: 5.5 }, lado: 'derecha' },
    { desde: { fila: 2, x: 6.5 }, hacia: { fila: 0, x: 1.5 }, lado: 'derecha' },
    { desde: { fila: 0, x: 2.5 }, hacia: { fila: 5, x: 1.5 }, lado: 'derecha' },
  ];
  expect(new Set(carrilesDe(derecha, HOJA)).size).toBe(3);
  // Y el que va por la otra orilla no le quita sitio a nadie.
  const izquierda: Enlace = { desde: { fila: 1, x: 3.5 }, hacia: { fila: 6, x: 3.5 }, lado: 'izquierda' };
  expect(carrilesDe([...derecha, izquierda], HOJA).at(-1)).toBe(0);
});

test('al renglón de al lado va derecho, y a la misma altura pasa por debajo', () => {
  const [baja, sube, pasa] = tender(
    [
      { desde: { fila: 1, x: 2.5 }, hacia: { fila: 2, x: 6.5 }, lado: 'derecha' },
      { desde: { fila: 2, x: 2.5 }, hacia: { fila: 1, x: 6.5 }, lado: 'derecha' },
      { desde: { fila: 1, x: 1.5 }, hacia: { fila: 1, x: 4.5 }, lado: 'derecha' },
    ],
    HOJA,
  );
  expect(baja).toMatchObject({ x: 6.5, y: 2.25, sube: false });
  expect(baja?.traza).toBe('M2.5 2L2.5 2.056Q2.5 2.112 2.65 2.112L6.35 2.112Q6.5 2.112 6.5 2.181L6.5 2.25');
  expect(sube).toMatchObject({ x: 6.5, y: 2, sube: true });
  expect(pasa).toMatchObject({ x: 4.5, y: 2, sube: true });
});
