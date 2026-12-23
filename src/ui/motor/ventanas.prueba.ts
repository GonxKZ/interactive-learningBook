import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { luz, producto } from '#dominio/montaje/algebra.ts';
import { alrededor, alrededorDe, loQueAsoma, planosDe } from './ventanas.ts';
import type { Plano, Trozo, Ventana } from './ventanas.ts';

const casillas = ([x, z, ancho, fondo]: Ventana): readonly string[] =>
  Array.from({ length: ancho * fondo }, (_, i) =>
    [x + (i % Math.max(1, ancho)), z + Math.floor(i / Math.max(1, ancho))].join(),
  );
const entera = fc.tuple(
  fc.nat(9),
  fc.nat(9),
  fc.integer({ min: 1, max: 14 }),
  fc.integer({ min: 1, max: 14 }),
);
const sitio = fc.double({ min: -30, max: 30, noNaN: true });

describe('repartir una retícula entre lo fino y lo basto', () => {
  it('cada copia se dibuja una vez, y solo una', () => {
    fc.assert(
      fc.property(
        entera,
        sitio,
        sitio,
        fc.double({ min: 0, max: 40, noNaN: true }),
        (ventana, x, z, radio) => {
          const fina = alrededorDe([x, z], radio, { primera: [0, 0], paso: [1, 1.5] }, ventana);
          const todas = [fina, ...alrededor(ventana, fina)].flatMap(casillas);
          expect(todas.toSorted()).toEqual(casillas(ventana).toSorted());
        },
      ),
    );
  });

  it('todo lo que está a menos del radio va fino', () => {
    fc.assert(
      fc.property(
        entera,
        sitio,
        sitio,
        fc.double({ min: 0.1, max: 20, noNaN: true }),
        (ventana, x, z, radio) => {
          const reticula = { primera: [-3, 2], paso: [1.2, 0.7] } as const;
          const finas = new Set(casillas(alrededorDe([x, z], radio, reticula, ventana)));
          for (const casilla of casillas(ventana)) {
            const [columna = NaN, fila = NaN] = casilla.split(',').map(Number);
            const lejos = Math.hypot(-3 + columna * 1.2 - x, 2 + fila * 0.7 - z);
            if (lejos < radio) expect(finas.has(casilla)).toBe(true);
          }
        },
      ),
    );
  });

  it('sin radio no hay nada fino, y todo va de una vez', () => {
    const ventana: Ventana = [2, 3, 5, 4];
    const fina = alrededorDe([4, 4], 0, { primera: [0, 0], paso: [1, 1] }, ventana);
    expect(casillas(fina)).toEqual([]);
    expect(alrededor(ventana, fina)).toEqual([ventana]);
  });
});

describe('dejar fuera las copias que nadie va a ver', () => {
  // Un plano mira hacia algún sitio: con números de trescientos ceros detrás de la coma no hay cuenta que valga.
  const numero = fc
    .double({ min: -3, max: 3, noNaN: true })
    .map((uno) => (Math.abs(uno) < 1e-9 ? 0 : uno));
  const plano: fc.Arbitrary<Plano> = fc.tuple(
    numero,
    numero,
    numero,
    fc.double({ min: -40, max: 40, noNaN: true }),
  );
  const grande = fc.tuple(
    fc.nat(9),
    fc.nat(9),
    fc.integer({ min: 1, max: 60 }),
    fc.integer({ min: 1, max: 60 }),
  );
  const pasos = fc.tuple(fc.constantFrom(-1.3, 0.4, 1, 2.2), fc.constantFrom(-0.8, 0.5, 1.7));
  const caja = { desde: [-0.3, 0, -0.2], hasta: [0.3, 2, 0.2] } as const;
  const asoma = (
    columna: number,
    fila: number,
    [px, pz]: readonly [number, number],
    planos: readonly Plano[],
  ) =>
    planos.every(([a, b, c, d]) =>
      [0, 1, 2, 3, 4, 5, 6, 7].some((i) => {
        const x = (i & 1 ? caja.hasta : caja.desde)[0] + columna * px;
        const y = (i & 2 ? caja.hasta : caja.desde)[1];
        const z = (i & 4 ? caja.hasta : caja.desde)[2] + fila * pz;
        return a * x + b * y + c * z + d >= 0;
      }),
    );

  const ventanas = (trozos: readonly Trozo[]): readonly Ventana[] => trozos.map(({ ventana }) => ventana);

  it('separa las que el corte deja enteras de las que toca', () => {
    fc.assert(
      fc.property(grande, pasos, plano, (trozo, paso, corte) => {
        const trozos = loQueAsoma(trozo, caja, paso, [], corte);
        const deUnas = (partidas: boolean): readonly string[] =>
          trozos.filter((uno) => uno.partidas === partidas).flatMap(({ ventana }) => casillas(ventana));
        const [partidas, enteras] = [new Set(deUnas(true)), new Set(deUnas(false))];
        expect(partidas.size + enteras.size).toBe(deUnas(true).length + deUnas(false).length);
        const contrario: Plano = [-corte[0], -corte[1], -corte[2], -corte[3] - 1e-9];
        for (const casilla of casillas(trozo)) {
          const [columna = NaN, fila = NaN] = casilla.split(',').map(Number);
          if (!asoma(columna, fila, paso, [corte])) continue;
          expect(partidas.has(casilla) || enteras.has(casilla)).toBe(true);
          if (asoma(columna, fila, paso, [contrario])) expect(enteras.has(casilla)).toBe(false);
        }
      }),
    );
  });

  it('un corte por una fila solo aparta esa fila', () => {
    // Quita lo que tiene z > 30: la fila 30 queda partida y las de detrás, enteras.
    const trozos = loQueAsoma([0, 0, 50, 80], caja, [1, 1], [], [0, 0, -1, 30]);
    const deLas = (cuales: boolean): readonly string[] =>
      trozos.filter(({ partidas }) => partidas === cuales).flatMap(({ ventana }) => casillas(ventana));
    expect(deLas(true).toSorted()).toEqual(casillas([0, 30, 50, 1]).toSorted());
    expect(deLas(false).toSorted()).toEqual(casillas([0, 0, 50, 30]).toSorted());
  });

  it('no falta ninguna que asome, y ninguna se dibuja dos veces', () => {
    fc.assert(
      fc.property(grande, pasos, fc.array(plano, { maxLength: 6 }), (trozo, paso, planos) => {
        const quedan = ventanas(loQueAsoma(trozo, caja, paso, planos)).flatMap(casillas);
        const todas = new Set(casillas(trozo));
        expect(new Set(quedan).size).toBe(quedan.length);
        expect(quedan.every((casilla) => todas.has(casilla))).toBe(true);
        const estan = new Set(quedan);
        for (const casilla of todas) {
          const [columna = NaN, fila = NaN] = casilla.split(',').map(Number);
          if (asoma(columna, fila, paso, planos)) expect(estan.has(casilla)).toBe(true);
        }
      }),
    );
  });

  it('sin planos se queda con todas', () => {
    const quedan = ventanas(loQueAsoma([3, 2, 50, 40], caja, [1, 1], []));
    expect(quedan.flatMap(casillas).toSorted()).toEqual(casillas([3, 2, 50, 40]).toSorted());
  });

  it('un plano que parte la retícula por una columna quita las de un lado', () => {
    // Queda lo que tiene x ≥ 10: la columna 10 llega a 10,3 y la 9 solo a 9,3.
    const quedan = ventanas(loQueAsoma([0, 0, 20, 4], caja, [1, 1], [[1, 0, 0, -10]]));
    expect(quedan).toEqual([[10, 0, 10, 4]]);
    expect(loQueAsoma([0, 0, 20, 4], caja, [1, 1], [[0, 0, 0, -1]])).toEqual([]);
  });

  it('los planos de una matriz separan lo que se pinta de lo que no', () => {
    const vp = luz([0.3, 0.8, 0.2], [1, 2, 3], 5, 20);
    const dentro = (x: number, y: number, z: number): boolean =>
      planosDe(vp).every(([a, b, c, d]) => a * x + b * y + c * z + d >= -1e-6);
    fc.assert(
      fc.property(sitio, sitio, sitio, (x, y, z) => {
        const en = producto(vp, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]));
        const [px = 0, py = 0, pz = 0, w = 1] = en.subarray(12);
        const cabe = Math.abs(px) <= w - 1e-3 && Math.abs(py) <= w - 1e-3 && pz >= -w + 1e-3;
        const fuera = Math.abs(px) > w + 1e-3 || Math.abs(py) > w + 1e-3 || pz < -w - 1e-3;
        if (cabe) expect(dentro(x, y, z)).toBe(true);
        if (fuera) expect(dentro(x, y, z)).toBe(false);
      }),
    );
  });
});
