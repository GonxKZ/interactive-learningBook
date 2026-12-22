import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { repartirRotulos } from './alrededor.ts';
import type { NombreAlrededor, PorRotular } from './alrededor.ts';
import type { Caja, Punto } from './geometria.ts';

const DIBUJO: Caja = { x: 100, y: 20, ancho: 400, alto: 240 };
const MEDIDAS = { canal: 24, aire: 4, entreLineas: 3 };

const caja = fc.record({
  x: fc.integer({ min: 60, max: 480 }),
  y: fc.integer({ min: 0, max: 250 }),
  ancho: fc.integer({ min: 1, max: 400 }),
  alto: fc.integer({ min: 1, max: 200 }),
});
const pieza = fc.tuple(caja, fc.boolean(), fc.integer({ min: 8, max: 50 }));
const piezas = fc.array(pieza, { maxLength: 24 }).map((lista) =>
  lista.map(([suya, conAncla, alto], i): PorRotular => {
    const ancla = { x: suya.x + suya.ancho / 2, y: suya.y + suya.alto / 2 };
    const seVe = ancla.y >= DIBUJO.y && ancla.y <= DIBUJO.y + DIBUJO.alto;
    return { id: `p${i}`, caja: suya, alto, ...(conAncla && seVe ? { ancla } : {}) };
  }),
);

type Tramo = readonly [Punto, Punto];
const tramos = ({ linea: [a, b, c] }: NombreAlrededor): readonly Tramo[] => [
  [a, b],
  [b, c],
];
const giro = (a: Punto, b: Punto, c: Punto): number =>
  Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
/** Se cortan por dentro, o van una encima de otra. */
function seCruzan([a, b]: Tramo, [c, d]: Tramo): boolean {
  if (giro(a, b, c) === 0 && giro(a, b, d) === 0) {
    return (
      Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)) > Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x))
    );
  }
  return giro(a, b, c) * giro(a, b, d) < 0 && giro(c, d, a) * giro(c, d, b) < 0;
}

describe('leyes de los nombres alrededor', () => {
  test.prop([piezas])('ninguna línea cruza a otra', (lista) => {
    const nombres = repartirRotulos(lista, DIBUJO, MEDIDAS);
    nombres.forEach((uno, i) => {
      for (const otro of nombres.slice(i + 1)) {
        expect(tramos(uno).some((a) => tramos(otro).some((b) => seCruzan(a, b)))).toBe(false);
      }
    });
  });

  test.prop([piezas])('los nombres caben a lo alto del dibujo y no se pisan', (lista) => {
    const alto = new Map(lista.map((una) => [una.id, una.alto]));
    const nombres = repartirRotulos(lista, DIBUJO, MEDIDAS);
    expect(new Set(nombres.map(({ id }) => id)).size).toBe(nombres.length);
    for (const lado of ['izquierda', 'derecha'] as const) {
      let libre = DIBUJO.y;
      for (const { id, linea } of nombres.filter((nombre) => nombre.lado === lado)) {
        const suyo = alto.get(id) ?? 0;
        expect(linea[2].y - suyo / 2).toBeGreaterThanOrEqual(libre - 1e-6);
        expect(linea[2].y + suyo / 2).toBeLessThanOrEqual(DIBUJO.y + DIBUJO.alto + 1e-6);
        libre = linea[2].y + suyo / 2 + MEDIDAS.aire;
      }
    }
  });

  test.prop([piezas])('cada línea sale de su pieza y llega a su lado del dibujo', (lista) => {
    const porId = new Map(lista.map((una) => [una.id, una]));
    for (const { id, lado, linea } of repartirRotulos(lista, DIBUJO, MEDIDAS)) {
      const suya = porId.get(id);
      if (suya === undefined) throw new Error('Un nombre sin pieza');
      const [desde, borde, nombre] = linea;
      expect(desde.y).toBeGreaterThanOrEqual(suya.caja.y);
      expect(desde.y).toBeLessThanOrEqual(suya.caja.y + suya.caja.alto);
      if (suya.ancla !== undefined) expect(desde.y).toBe(suya.ancla.y);
      expect(borde).toEqual({ x: lado === 'izquierda' ? 100 : 500, y: desde.y });
      expect(nombre.x).toBe(lado === 'izquierda' ? 76 : 524);
    }
  });

  test.prop([piezas])('el primero de la lista siempre se escribe, si se ve', (lista) => {
    const [primera] = lista;
    const seVe =
      primera !== undefined &&
      Math.min(primera.caja.y + primera.caja.alto, 260) >= Math.max(primera.caja.y, 20) &&
      primera.caja.y + primera.caja.alto / 2 >= 20;
    if (!seVe || primera.caja.y + primera.caja.alto / 2 > 260) return;
    expect(repartirRotulos(lista, DIBUJO, MEDIDAS).map(({ id }) => id)).toContain(primera.id);
  });

  test.prop([piezas])('si nada se mueve, repartir otra vez deja cada nombre en su sitio', (lista) => {
    const nombres = repartirRotulos(lista, DIBUJO, MEDIDAS);
    expect(repartirRotulos(lista, DIBUJO, MEDIDAS, { previos: nombres })).toEqual(nombres);
  });

  test.prop([piezas, fc.array(caja, { maxLength: 4 })])(
    'ninguna línea pasa por un nombre fijo',
    (lista, fijos) => {
      for (const { linea } of repartirRotulos(lista, DIBUJO, MEDIDAS, { fijos })) {
        const [punta, borde] = linea;
        const [desde, hasta] = [Math.min(punta.x, borde.x), Math.max(punta.x, borde.x)];
        for (const { x, y, ancho, alto } of fijos) {
          const enMedio = x < hasta && desde < x + ancho;
          expect(enMedio && y < borde.y && borde.y < y + alto).toBe(false);
        }
      }
    },
  );
});
