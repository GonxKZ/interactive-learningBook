import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { crearProyeccion, transformacion } from './camara.ts';
import { cortar, hebraDe } from './hebra.ts';
import type { Punto } from './hebra.ts';

const numero = fc.double({ min: -100, max: 100, noNaN: true });
const punto = fc.tuple(numero, numero);
const curva = fc.tuple(punto, punto, punto, punto);
const parte = fc.double({ min: 0, max: 1, noNaN: true });

/** Un punto de la curva entera, por la fórmula de Bernstein. */
function enCurva([a, b, c, d]: readonly [Punto, Punto, Punto, Punto], t: number): Punto {
  const u = 1 - t;
  const pesos = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] as const;
  const en = (eje: 0 | 1): number =>
    a[eje] * pesos[0] + b[eje] * pesos[1] + c[eje] * pesos[2] + d[eje] * pesos[3];
  return [en(0), en(1)];
}

describe('un hilo a medio tender', () => {
  test.prop([curva, parte, parte])('va por el mismo camino que el entero', (entera, t, s) => {
    const trozo = cortar(entera, t);
    const [x, y] = enCurva(trozo, s);
    const [ex, ey] = enCurva(entera, t * s);
    expect(x).toBeCloseTo(ex, 6);
    expect(y).toBeCloseTo(ey, 6);
  });

  const largo = fc.double({ min: 0, max: 8, noNaN: true });
  test.prop([fc.array(numero, { minLength: 12, maxLength: 12 }), largo, largo])(
    'con el papel en la página, los cabos están en su sitio de la mesa',
    (doce, riel, arranque) => {
      const proyectar = crearProyeccion({ levanta: 0, ancho: 600, alto: 400 });
      const hilo = {
        id: 'p',
        curva: doce,
        riel,
        arranque,
        sale: 'derecha',
        tendido: 1,
        opacidad: 1,
        suelto: false,
        cerca: true,
        entra: 'derecha',
      } as const;
      const { nudo, cabo } = hebraDe(hilo, proyectar, { byte: 20, cuarto: 4 });
      expect(nudo[0]).toBeCloseTo((doce[0] ?? 0) - arranque, 6);
      expect(nudo[1]).toBeCloseTo(doce[1] ?? 0, 6);
      expect(cabo[0]).toBeCloseTo((doce[9] ?? 0) - riel, 6);
      expect(cabo[1]).toBeCloseTo(doce[10] ?? 0, 6);
    },
  );
});

describe('el papel sin levantar', () => {
  test.prop([fc.integer({ min: 100, max: 2000 }), fc.integer({ min: 100, max: 2000 })])(
    'es la página impresa: nada se transforma',
    (ancho, alto) => {
      expect(transformacion({ levanta: 0, ancho, alto })).toBe('none');
      const { x, y, escala } = crearProyeccion({ levanta: 0, ancho, alto })(17, 23, 0);
      expect(x).toBeCloseTo(17, 6);
      expect(y).toBeCloseTo(23, 6);
      expect(escala).toBeCloseTo(1, 6);
    },
  );
});

describe('el papel levantado', () => {
  const lado = fc.integer({ min: 240, max: 2400 });
  test.prop([lado, lado])('cabe a lo ancho, por alto que sea', (ancho, alto) => {
    const proyectar = crearProyeccion({ levanta: 1, ancho, alto });
    for (const x of [0, ancho]) {
      for (const y of [0, alto]) {
        const visto = proyectar(x, y, 0);
        expect(visto.x).toBeGreaterThan(-ancho * 0.12);
        expect(visto.x).toBeLessThan(ancho * 1.12);
      }
    }
  });
});
