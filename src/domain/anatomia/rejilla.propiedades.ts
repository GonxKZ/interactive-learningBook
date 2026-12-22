import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { cruzaElInterior, puntoDentro } from './geometria.ts';
import type { Caja, Punto } from './geometria.ts';
import {
  corte,
  lineas,
  meter,
  monticuloVacio,
  posicion,
  sacar,
  seMontan,
  simplificar,
  taparRejilla,
  unicosOrdenados,
} from './rejilla.ts';

const valores = fc.array(fc.integer({ min: -50, max: 50 }), { maxLength: 30 });

const muro = fc
  .record({
    x: fc.integer({ min: -20, max: 100 }),
    y: fc.integer({ min: -20, max: 100 }),
    ancho: fc.integer({ min: 0, max: 60 }),
    alto: fc.integer({ min: 0, max: 60 }),
  })
  .map((caja): Caja => caja);

/** Una rejilla cuyas líneas incluyen los bordes de los muros, como la que construye el trazado. */
const rejillaConMuros = fc
  .tuple(fc.array(muro, { maxLength: 6 }), valores, valores)
  .map(([muros, extraX, extraY]) => ({
    muros,
    xs: lineas([...extraX, ...muros.flatMap((m) => [m.x, m.x + m.ancho])], -10, 90),
    ys: lineas([...extraY, ...muros.flatMap((m) => [m.y, m.y + m.alto])], -10, 90),
  }));

describe('leyes de la rejilla', () => {
  test.prop([valores, fc.integer({ min: -60, max: 60 })])(
    'posicion es indexOf en una lista ordenada',
    (lista, valor) => {
      const ordenada = unicosOrdenados(lista);
      const indice = ordenada.indexOf(valor);
      expect(posicion(ordenada, valor)).toBe(indice === -1 ? null : indice);
    },
  );

  test.prop([valores, fc.integer({ min: -60, max: 60 }), fc.boolean()])(
    'corte es el primer índice que pasa, buscado de uno en uno',
    (lista, valor, igualVale) => {
      const ordenada = [...lista].sort((a, b) => a - b);
      const ingenuo = ordenada.findIndex((v) => v > valor || (igualVale && v === valor));
      expect(corte(ordenada, valor, igualVale)).toBe(ingenuo === -1 ? ordenada.length : ingenuo);
    },
  );

  test.prop([valores, fc.integer({ min: -50, max: 0 }), fc.integer({ min: 0, max: 50 })])(
    'las líneas son las dadas dentro de los límites y los puntos medios entre vecinas',
    (lista, minimo, maximo) => {
      const dentro = unicosOrdenados(lista.filter((v) => v >= minimo && v <= maximo));
      const medias = dentro.slice(1).map((v, i) => ((dentro[i] ?? v) + v) / 2);
      const resultado = lineas(lista, minimo, maximo);
      expect(resultado).toEqual(unicosOrdenados([...dentro, ...medias]));
      for (let i = 1; i < resultado.length; i += 1)
        expect(resultado[i - 1] ?? 0).toBeLessThan(resultado[i] ?? 0);
    },
  );

  test.prop([rejillaConMuros])(
    'tapar la rejilla equivale a comprobar cada nodo y cada tramo contra cada muro',
    ({ muros, xs, ys }) => {
      const { nodoTapado, tramoTapado } = taparRejilla(xs, ys, muros);
      const alto = ys.length;
      const punto = (i: number, j: number): Punto => ({ x: xs[i] ?? 0, y: ys[j] ?? 0 });
      for (let i = 0; i < xs.length; i += 1) {
        for (let j = 0; j < alto; j += 1) {
          const dentro = muros.some((m) => puntoDentro(punto(i, j), m, 'sin-borde'));
          expect(nodoTapado[i * alto + j]).toBe(dentro ? 1 : 0);
          if (i + 1 < xs.length) {
            const cruza = muros.some((m) => cruzaElInterior(punto(i, j), punto(i + 1, j), m));
            expect(tramoTapado[2 * (i * alto + j)]).toBe(cruza ? 1 : 0);
          }
          if (j + 1 < alto) {
            const cruza = muros.some((m) => cruzaElInterior(punto(i, j), punto(i, j + 1), m));
            expect(tramoTapado[2 * (i * alto + j) + 1]).toBe(cruza ? 1 : 0);
          }
        }
      }
    },
  );

  test.prop([fc.array(fc.oneof(fc.integer({ min: 0, max: 40 }), fc.constant(-1)), { maxLength: 60 })])(
    'el montículo saca siempre el menor de los que quedan',
    (operaciones) => {
      // Un número es meter ese coste; -1 es sacar. El estado es el orden de entrada.
      const monticulo = monticuloVacio();
      const dentro: { coste: number; estado: number }[] = [];
      operaciones.forEach((operacion, estado) => {
        if (operacion >= 0) {
          meter(monticulo, operacion, estado);
          dentro.push({ coste: operacion, estado });
          return;
        }
        const sacado = sacar(monticulo);
        if (dentro.length === 0) {
          expect(sacado).toBeUndefined();
          return;
        }
        const minimo = Math.min(...dentro.map((e) => e.coste));
        const indice = dentro.findIndex((e) => e.estado === sacado);
        expect(indice).toBeGreaterThanOrEqual(0);
        expect(dentro[indice]?.coste).toBe(minimo);
        dentro.splice(indice, 1);
      });
    },
  );

  const tramoEnLinea = fc
    .tuple(
      fc.boolean(),
      fc.integer({ min: 0, max: 4 }),
      fc.integer({ min: 0, max: 20 }),
      fc.integer({ min: 0, max: 20 }),
    )
    .map(([horizontal, linea, a, b]): readonly [Punto, Punto] =>
      horizontal
        ? [
            { x: a, y: linea },
            { x: b, y: linea },
          ]
        : [
            { x: linea, y: a },
            { x: linea, y: b },
          ],
    );

  test.prop([tramoEnLinea, tramoEnLinea])(
    'montarse es compartir algún punto interior de los dos tramos',
    ([a, b], [p, q]) => {
      // Ingenuo: se muestrea cada medio punto de uno y se mira si cae dentro, sin extremos, del otro.
      const enTramo = (r: Punto, s: Punto, t: Punto): boolean =>
        ((s.x === t.x && r.x === s.x) || (s.y === t.y && r.y === s.y)) &&
        r.x >= Math.min(s.x, t.x) &&
        r.x <= Math.max(s.x, t.x) &&
        r.y >= Math.min(s.y, t.y) &&
        r.y <= Math.max(s.y, t.y);
      const muestras: Punto[] = [];
      for (let k = 0; k <= 80; k += 1) {
        const f = k / 80;
        muestras.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
      }
      const comparten =
        (a.x !== b.x || a.y !== b.y) &&
        (p.x !== q.x || p.y !== q.y) &&
        muestras.filter((r) => enTramo(r, p, q)).length >= 2;
      expect(seMontan({ a, b }, p, q)).toBe(comparten);
    },
  );

  /** Quebradas como las del trazado: horizontales y verticales, con puntos repetidos y sin volver atrás. */
  const quebrada = fc
    .array(fc.tuple(fc.integer({ min: 0, max: 3 }), fc.integer({ min: 0, max: 3 })), { maxLength: 12 })
    .map((pasos) => {
      const sentidos = [
        { x: 1, y: 0 },
        { x: 0, y: 1 },
        { x: -1, y: 0 },
        { x: 0, y: -1 },
      ] as const;
      const puntos: Punto[] = [{ x: 0, y: 0 }];
      let anterior: number | null = null;
      for (const [sentido, largo] of pasos) {
        if (anterior !== null && (sentido + 2) % 4 === anterior) continue;
        const ultimo = puntos.at(-1) ?? { x: 0, y: 0 };
        const { x, y } = sentidos[sentido] ?? sentidos[0];
        puntos.push({ x: ultimo.x + x * largo, y: ultimo.y + y * largo });
        if (largo > 0) anterior = sentido;
      }
      return puntos;
    });

  test.prop([quebrada])('simplificar conserva los extremos, no repite puntos y deja solo codos', (puntos) => {
    const simple = simplificar(puntos);
    const distintos = puntos.filter(
      (r, i) => i === 0 || r.x !== puntos[i - 1]?.x || r.y !== puntos[i - 1]?.y,
    );
    if (distintos.length < 2) {
      expect(simple).toBeNull();
      return;
    }
    expect(simple).not.toBeNull();
    if (simple === null) return;
    expect(simple[0]).toEqual(puntos[0]);
    expect(simple.at(-1)).toEqual(puntos.at(-1));
    for (let i = 1; i < simple.length; i += 1) {
      expect(simple[i - 1]?.x !== simple[i]?.x || simple[i - 1]?.y !== simple[i]?.y).toBe(true);
    }
    for (let i = 2; i < simple.length; i += 1) {
      const [r, s, t] = [simple[i - 2], simple[i - 1], simple[i]];
      expect((r?.x === s?.x && s?.x === t?.x) || (r?.y === s?.y && s?.y === t?.y)).toBe(false);
    }
    // Cada punto que queda estaba en la lista original, en el mismo orden.
    let desde = 0;
    for (const r of simple) {
      const k = puntos.findIndex((s, i) => i >= desde && s.x === r.x && s.y === r.y);
      expect(k).toBeGreaterThanOrEqual(0);
      desde = k + 1;
    }
  });
});
