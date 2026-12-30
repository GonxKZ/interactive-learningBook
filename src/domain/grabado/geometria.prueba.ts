import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { LUZ } from '../montaje/camara.ts';
import type { V3 } from '../montaje/montaje.ts';
import {
  area,
  camaraDeEstampa,
  dentroDe,
  desdeElOjo,
  envolvente,
  estaDelante,
  estaDentro,
  girar,
  haciaElMundo,
  mas,
  proyectar,
  recortar,
} from './geometria.ts';
import type { Punto } from './geometria.ts';

/** Igual, salvo el redondeo. */
const casi = (n: number, decimales = 9): unknown => expect.closeTo(n, decimales);

/** Nunca caen justo encima de un borde de las figuras de abajo, que están en números enteros. */
const coordenada = fc.integer({ min: -2000, max: 2000 }).map((n) => n / 100 + 0.0037);
const punto2 = fc.tuple(coordenada, coordenada);
const cuadrado: readonly Punto[] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];
/** Una U: la recta que la cruza por arriba entra y sale dos veces. */
const u: readonly Punto[] = [
  [0, 0],
  [9, 0],
  [9, 9],
  [6, 9],
  [6, 3],
  [3, 3],
  [3, 9],
  [0, 9],
];

describe('la cámara de la estampa', () => {
  const camara = camaraDeEstampa({ mira: [1, 2, 3], distancia: 20, grados: 30, altura: 40 }, 800, 300);

  it('pone en el centro lo que mira, en puntos de la estampa', () => {
    const [x, y] = proyectar(camara, [1, 2, 3]);
    expect([x, y]).toEqual([casi(400, 9), casi(150, 9)]);
    expect(proyectar(camara, [1, 4, 3])[1]).toBeLessThan(150);
  });

  it('sabe qué queda detrás del ojo, y lo proyecta igual', () => {
    expect(estaDelante(camara, [1, 2, 3])).toBe(true);
    expect(estaDelante(camara, mas([1, 2, 3], camara.fuera, 19.9))).toBe(true);
    const detras = mas([1, 2, 3], camara.fuera, 20.1);
    expect(estaDelante(camara, detras)).toBe(false);
    expect(proyectar(camara, detras).every(Number.isFinite)).toBe(true);
  });

  it('lo que está hacia fuera está más cerca de quien mira', () => {
    const lejos = (p: V3): number => Math.hypot(...mas(p, camara.ojo, -1));
    expect(lejos(mas([1, 2, 3], camara.fuera, 5))).toBeCloseTo(15, 9);
  });

  it('pasar una dirección a los ejes de quien mira y volver no la cambia', () => {
    const vuelta = haciaElMundo(camara, desdeElOjo(camara, LUZ));
    expect(vuelta).toEqual(LUZ.map((n) => casi(n, 12)));
    expect(desdeElOjo(camara, camara.fuera)).toEqual([0, 0, 1].map((n) => casi(n, 12)));
  });

  it('girar sin giro no hace nada, y con giro va en grados', () => {
    expect(girar([1, 2, 3], undefined)).toEqual([1, 2, 3]);
    expect(girar([1, 0, 0], [0, 0, 90])).toEqual([0, 1, 0].map((n) => casi(n, 12)));
  });
});

describe('envolvente', () => {
  it('encierra todos los puntos con los que hacen falta, y ninguno de más', () => {
    const suelta = envolvente([...cuadrado, [5, 5], [2, 7], [5, 0], [10, 10]]);
    expect(suelta).toHaveLength(4);
    expect(new Set(suelta.map(String))).toEqual(new Set(cuadrado.map(String)));
    expect(Math.abs(area(suelta))).toBe(100);
  });

  it('siempre gira hacia el mismo lado y no deja a nadie fuera', () => {
    fc.assert(
      fc.property(fc.array(punto2, { minLength: 4, maxLength: 30 }), (puntos) => {
        const borde = envolvente(puntos);
        fc.pre(area(borde) > 1);
        borde.forEach((a, i) => {
          const b = borde[(i + 1) % borde.length] ?? a;
          for (const p of puntos) {
            const lado = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
            expect(lado).toBeGreaterThan(-1e-6);
          }
        });
      }),
    );
  });
});

describe('area', () => {
  it('cuenta con signo: del revés es negativa', () => {
    expect(area(cuadrado)).toBe(100);
    expect(area([...cuadrado].reverse())).toBe(-100);
    expect(area(u)).toBe(63);
  });
});

describe('estar dentro', () => {
  it('distingue el hueco de una U de sus brazos', () => {
    expect(estaDentro(u, [1, 8])).toBe(true);
    expect(estaDentro(u, [4.5, 8])).toBe(false);
    expect(estaDentro(u, [8, 8])).toBe(true);
    expect(estaDentro(u, [4.5, 1])).toBe(true);
    expect([estaDentro(u, [-1, 5]), estaDentro(u, [12, 5]), estaDentro(u, [5, 20])]).toEqual([
      false,
      false,
      false,
    ]);
  });

  it('una recta que cruza la U entra y sale dos veces, y solo cuenta el trozo pedido', () => {
    expect(dentroDe(u, [-1, 6], [11, 6])).toEqual([
      [1, 4].map((x) => casi(x / 12, 9)),
      [7, 10].map((x) => casi(x / 12, 9)),
    ]);
    expect(dentroDe(u, [1, 6], [2, 6])).toEqual([[0, 1]]);
    expect(dentroDe(u, [4, 6], [5, 6])).toEqual([]);
    expect(dentroDe(cuadrado, [5, -10], [5, 30])).toEqual([[0.25, 0.5].map((x) => casi(x, 9))]);
    expect(dentroDe(cuadrado, [20, 0], [20, 10])).toEqual([]);
  });

  it('los tramos de una recta son los puntos de la recta que están dentro', () => {
    fc.assert(
      fc.property(punto2, punto2, fc.integer({ min: 0, max: 997 }), (a, b, n) => {
        const t = n / 997;
        fc.pre(Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5);
        const tramos = dentroDe(u, a, b);
        // Justo en el borde, cualquiera de las dos respuestas vale.
        fc.pre(tramos.every(([entra, sale]) => Math.abs(entra - t) > 1e-4 && Math.abs(sale - t) > 1e-4));
        const p: Punto = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        const enElBorde = u.some((c, i) => {
          const d = u[(i + 1) % u.length] ?? c;
          return Math.abs((d[0] - c[0]) * (p[1] - c[1]) - (d[1] - c[1]) * (p[0] - c[0])) < 1e-3;
        });
        fc.pre(!enElBorde);
        expect(tramos.some(([entra, sale]) => t > entra && t < sale)).toBe(estaDentro(u, p));
      }),
    );
  });
});

describe('recortar', () => {
  const rombo: readonly Punto[] = [
    [5, -5],
    [15, 5],
    [5, 15],
    [-5, 5],
  ];

  it('deja lo que cae dentro de la ventana, gire hacia donde gire', () => {
    expect(Math.abs(area(recortar(rombo, cuadrado)))).toBeCloseTo(100, 9);
    expect(Math.abs(area(recortar(rombo, [...cuadrado].reverse())))).toBeCloseTo(100, 9);
    const media: readonly Punto[] = [
      [5, -3],
      [20, -3],
      [20, 4],
      [5, 4],
    ];
    expect(Math.abs(area(recortar(media, cuadrado)))).toBeCloseTo(20, 9);
    expect(
      recortar(
        media.map(([x, y]): Punto => [x + 40, y]),
        cuadrado,
      ),
    ).toEqual([]);
  });

  it('por una ventana que es una raya no se ve nada', () => {
    const raya: readonly Punto[] = [
      [0, 0],
      [5, 0],
      [10, 0],
    ];
    expect(recortar(cuadrado, raya)).toEqual([]);
  });

  it('recortar da lo mismo empiece por donde empiece: es lo que tienen en común', () => {
    fc.assert(
      fc.property(fc.array(punto2, { minLength: 3, maxLength: 8 }), (puntos) => {
        const otro = envolvente(puntos);
        fc.pre(area(otro) > 1);
        const [a, b] = [area(recortar(otro, cuadrado)), area(recortar(cuadrado, otro))];
        expect(Math.abs(a)).toBeCloseTo(Math.abs(b), 6);
        expect(Math.abs(a)).toBeLessThanOrEqual(Math.min(100, area(otro)) + 1e-6);
      }),
    );
  });
});
