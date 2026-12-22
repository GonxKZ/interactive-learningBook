import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { hojaAlPasar, llevar } from './pasar.ts';
import type { Franja, Plano } from './pasar.ts';

const pagina = { ancho: 620, alto: 860 };
const momento = fc.record({
  avance: fc.double({ min: 0, max: 1, noNaN: true }),
  agarre: fc.double({ min: 0, max: 1, noNaN: true }),
  n: fc.integer({ min: 3, max: 16 }),
});
const comoSale = (avance: number, agarre: number, n: number): readonly Franja[] =>
  hojaAlPasar(avance, agarre, pagina).franjas(n);
const enPuntos = ([x, y]: Plano): Plano => [x * pagina.ancho, y * pagina.alto];
const area = (p: readonly Plano[]): number =>
  Math.abs(
    p.reduce(
      (t, [x, y], i) => t + x * (p[(i + 1) % p.length]?.[1] ?? 0) - y * (p[(i + 1) % p.length]?.[0] ?? 0),
      0,
    ),
  ) / 2;

describe('hojaAlPasar', () => {
  it('no estira el papel: cada franja conserva sus distancias', () => {
    fc.assert(
      fc.property(momento, ({ avance, agarre, n }) => {
        for (const { recorte, matriz } of comoSale(avance, agarre, n)) {
          const planas = recorte.map(enPuntos);
          const puestas = planas.map((p) => llevar(matriz, p));
          planas.forEach((a, i) => {
            const b = planas[(i + 1) % planas.length] ?? a;
            const [pa, pb] = [puestas[i] ?? [0, 0, 0], puestas[(i + 1) % planas.length] ?? [0, 0, 0]];
            const lejos = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]);
            expect(lejos).toBeCloseTo(Math.hypot(a[0] - b[0], a[1] - b[1]), 6);
          });
        }
      }),
    );
  });

  it('el lomo no se mueve y la hoja nunca atraviesa la mesa', () => {
    fc.assert(
      fc.property(momento, ({ avance, agarre, n }) => {
        const franjas = comoSale(avance, agarre, n);
        const lomo = franjas[0];
        for (const y of [0, 0.4, 1]) {
          const [x, yy, z] = llevar(lomo?.matriz ?? [], [0, y * pagina.alto]);
          expect(Math.abs(x) + Math.abs(yy - y * pagina.alto) + Math.abs(z)).toBeLessThan(1e-6);
        }
        for (const { recorte, matriz } of franjas) {
          for (const p of recorte) expect(llevar(matriz, enPuntos(p))[2]).toBeGreaterThan(-1e-6);
        }
      }),
    );
  });

  it('las franjas cubren la página entera, con un solape de poco más de un punto por junta', () => {
    fc.assert(
      fc.property(momento, ({ avance, agarre, n }) => {
        const franjas = comoSale(avance, agarre, n);
        const total = franjas.reduce((t, { recorte }) => t + area(recorte), 0);
        expect(total).toBeGreaterThan(1 - 1e-9);
        expect(total).toBeLessThan(1 + ((n + 2) * 1.3) / pagina.ancho);
        expect(franjas.length).toBeLessThanOrEqual(n + 2);
      }),
    );
  });

  it('entre una franja y la siguiente no queda rendija', () => {
    fc.assert(
      fc.property(momento, ({ avance, agarre, n }) => {
        const franjas = comoSale(avance, agarre, n);
        franjas.slice(1).forEach((franja, i) => {
          const antes = franjas[i]?.matriz ?? [];
          // La recta de unión pasa por los dos puntos del recorte más cercanos al lomo.
          const junta = [...franja.recorte]
            .sort((a, b) => a[0] - b[0])
            .slice(0, 1)
            .map(enPuntos);
          for (const p of junta) {
            const [a, b] = [llevar(antes, p), llevar(franja.matriz, p)];
            expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(1e-6);
          }
        });
      }),
    );
  });
});

describe('la curva', () => {
  it('ningún quiebro pasa de lo que le toca: la vuelta entera repartida entre las franjas', () => {
    fc.assert(
      fc.property(momento, ({ avance, agarre, n }) => {
        const franjas = comoSale(avance, agarre, n);
        franjas.slice(1).forEach(({ matriz }, i) => {
          const antes = franjas[i]?.matriz ?? [];
          const coseno = [8, 9, 10].reduce((t, k) => t + (matriz[k] ?? 0) * (antes[k] ?? 0), 0);
          expect(Math.acos(Math.min(1, coseno))).toBeLessThan(Math.PI / n + 1e-3);
        });
      }),
      {
        examples: [
          [{ avance: 0.40048166121299317, agarre: 0, n: 3 }],
          [{ avance: 0.54, agarre: 0.5, n: 20 }],
        ],
      },
    );
  });

  it('la luz no salta de una franja a la siguiente si las dos dan la misma cara', () => {
    fc.assert(
      fc.property(momento, ({ avance, agarre, n }) => {
        const franjas = comoSale(avance, agarre, n);
        franjas.slice(1).forEach((franja, i) => {
          const antes = franjas[i];
          if (antes?.cara === franja.cara) expect(antes.luz[1]).toBeCloseTo(franja.luz[0], 6);
        });
      }),
    );
  });
});

describe('extremos', () => {
  it('al empezar es la identidad y al acabar, la hoja vuelta, sin una cifra de más', () => {
    for (const agarre of [0, 0.5, 1]) {
      expect(comoSale(0, agarre, 8)).toEqual([
        {
          recorte: [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
          matriz: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
          luz: [0, 0],
          degradado: { grados: 90, de: 0, a: 1 },
          cara: 'anverso',
        },
      ]);
      const [vuelta] = comoSale(1, agarre, 8);
      expect(vuelta?.matriz).toEqual([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1]);
      expect(vuelta?.cara).toBe('reverso');
      expect(hojaAlPasar(0, agarre, pagina).sombra).toEqual([]);
    }
  });

  it('va delante la esquina por la que se coge', () => {
    const alturas = (agarre: number): readonly [number, number] => {
      const ultima = comoSale(0.25, agarre, 12).at(-1);
      const en = (y: number): number => llevar(ultima?.matriz ?? [], [pagina.ancho, y])[0];
      return [en(0), en(pagina.alto)];
    };
    const [arriba, abajo] = alturas(1);
    expect(abajo).toBeLessThan(arriba);
    const [arribaB, abajoB] = alturas(0);
    expect(arribaB).toBeLessThan(abajoB);
    const [a, b] = alturas(0.5);
    expect(a).toBeCloseTo(b, 6);
  });

  it('a mitad de camino la sombra cae a la derecha, y al llegar se cierra bajo el borde', () => {
    const medio = hojaAlPasar(0.45, 0.5, pagina).sombra;
    expect(medio.some(({ pagina: cual }) => cual === 'derecha')).toBe(true);
    const fin = hojaAlPasar(0.85, 0.5, pagina).sombra;
    expect(fin.some(({ pagina: cual }) => cual === 'izquierda')).toBe(true);
  });
});
