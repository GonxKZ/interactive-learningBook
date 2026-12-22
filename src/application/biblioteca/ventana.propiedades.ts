import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { alturaTotal, arribaDe, crearAlturas, filaEn, medir, ventana } from './ventana.ts';

/** Una lista, la altura que se supone a cada fila y las que se van midiendo, con repeticiones. */
const listaYMedidas = fc.integer({ min: 0, max: 300 }).chain((cuantas) =>
  fc.record({
    cuantas: fc.constant(cuantas),
    estimada: fc.integer({ min: 1, max: 200 }),
    medidas: fc.array(fc.tuple(fc.nat(Math.max(0, cuantas - 1)), fc.integer({ min: 0, max: 400 })), {
      maxLength: cuantas === 0 ? 0 : 60,
    }),
  }),
);

function preparar({
  cuantas,
  estimada,
  medidas,
}: {
  cuantas: number;
  estimada: number;
  medidas: [number, number][];
}) {
  const alturas = crearAlturas(cuantas, estimada);
  const propias = Array.from({ length: cuantas }, () => estimada);
  for (const [fila, altura] of medidas) {
    medir(alturas, fila, altura);
    propias[fila] = altura;
  }
  return { alturas, propias };
}

describe('leyes de la lista virtual', () => {
  test.prop([listaYMedidas])('dónde empieza cada fila es la suma de las de encima', (datos) => {
    const { alturas, propias } = preparar(datos);
    let suma = 0;
    for (let fila = 0; fila <= datos.cuantas; fila += 1) {
      expect(arribaDe(alturas, fila)).toBe(suma);
      suma += propias[fila] ?? 0;
    }
    expect(alturaTotal(alturas)).toBe(suma);
  });

  test.prop([listaYMedidas, fc.integer({ min: -100, max: 100_000 })])(
    'la fila de una altura la contiene, o es la más cercana si la altura cae fuera',
    (datos, y) => {
      const { alturas } = preparar(datos);
      if (datos.cuantas === 0) return;
      const fila = filaEn(alturas, y);
      expect(fila).toBeGreaterThanOrEqual(0);
      expect(fila).toBeLessThan(datos.cuantas);
      if (y >= 0 && y < alturaTotal(alturas)) {
        expect(arribaDe(alturas, fila)).toBeLessThanOrEqual(y);
        expect(arribaDe(alturas, fila + 1)).toBeGreaterThan(y);
      }
    },
  );

  test.prop([listaYMedidas, fc.nat(100_000), fc.nat(5_000), fc.nat(10)])(
    'la ventana tiene dentro todas las filas que tocan lo visible, y nunca se sale de la lista',
    (datos, desde, alto, margen) => {
      const { alturas, propias } = preparar(datos);
      const { inicio, fin } = ventana(alturas, desde, desde + alto, margen);
      expect(inicio).toBeGreaterThanOrEqual(0);
      expect(fin).toBeLessThanOrEqual(datos.cuantas);
      expect(inicio).toBeLessThanOrEqual(fin);
      for (let fila = 0; fila < datos.cuantas; fila += 1) {
        const arriba = arribaDe(alturas, fila);
        const abajo = arriba + (propias[fila] ?? 0);
        const seVe = abajo > desde && arriba < desde + alto && (propias[fila] ?? 0) > 0;
        if (seVe) {
          expect(fila).toBeGreaterThanOrEqual(inicio);
          expect(fila).toBeLessThan(fin);
        }
      }
    },
  );
});
