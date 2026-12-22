import fc from 'fast-check';
import { expect, it } from 'vitest';
import { SITIOS, sitioDelPapel } from './sitio-del-papel.ts';
import type { Escena } from './sitio-del-papel.ts';

const MARGEN = 8;
const SEPARACION = 2;

/** Una tabla cualquiera, desplazada cualquier cosa, con una fila tocada y algunas encendidas. */
const escenas = fc
  .record({
    alto: fc.integer({ min: 300, max: 1400 }),
    techo: fc.integer({ min: -800, max: 1200 }),
    altos: fc.array(fc.integer({ min: 24, max: 160 }), { minLength: 1, maxLength: 9 }),
    tocada: fc.nat(8),
    encendidas: fc.array(fc.nat(8), { maxLength: 4 }),
    altoDelPapel: fc.integer({ min: 60, max: 1200 }),
  })
  .map(({ alto, techo, altos, tocada, encendidas, altoDelPapel }): Escena => {
    const filas = altos.map((suyo, lugar) => {
      const arriba = techo + altos.slice(0, lugar).reduce((suma, otro) => suma + otro, 0);
      return { izquierda: 0, derecha: 600, arriba, abajo: arriba + suyo };
    });
    const ultima = filas.at(-1) ?? { izquierda: 0, derecha: 600, arriba: techo, abajo: techo };
    const lugar = tocada % filas.length;
    return {
      hoja: { ancho: 600, alto },
      fila: filas[lugar] ?? ultima,
      tabla: { izquierda: 0, derecha: 600, arriba: techo, abajo: ultima.abajo },
      vecinas: filas.filter(
        (_, otra) => otra !== lugar && encendidas.some((suya) => suya % filas.length === otra),
      ),
      alto: altoDelPapel,
      margen: MARGEN,
      separacion: SEPARACION,
    };
  });

it('nunca se sale de la hoja', () => {
  fc.assert(
    fc.property(escenas, fc.constantFrom(null, ...SITIOS), (escena, previo) => {
      const { arriba, altoMaximo } = sitioDelPapel(escena, previo);
      expect(arriba).toBeGreaterThanOrEqual(MARGEN);
      expect(altoMaximo).toBeGreaterThanOrEqual(0);
      expect(arriba + Math.min(altoMaximo, escena.alto)).toBeLessThanOrEqual(escena.hoja.alto - MARGEN);
    }),
  );
});

it('nunca tapa la fila que se ha tocado, si se ve', () => {
  fc.assert(
    fc.property(escenas, fc.constantFrom(null, ...SITIOS), (escena, previo) => {
      fc.pre(escena.fila.arriba >= MARGEN && escena.fila.abajo <= escena.hoja.alto - MARGEN);
      const { arriba, altoMaximo } = sitioDelPapel(escena, previo);
      const abajo = arriba + Math.min(altoMaximo, escena.alto);
      expect(abajo <= escena.fila.arriba || arriba >= escena.fila.abajo).toBe(true);
    }),
  );
});
