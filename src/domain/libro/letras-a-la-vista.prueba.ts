import { describe, expect, it } from 'vitest';
import type { Solido, V3 } from '../montaje/montaje.ts';
import { letrasALaVista } from './letras-a-la-vista.ts';
import type { Proyector } from './llamadas.ts';

/** Se mira desde arriba, a diez puntos por unidad. */
const proyector: Proyector = ([x, y, z]) => ({ x: x * 10, y: z * 10, fondo: 100 - y });
const ojo: V3 = [0, 1000, 0];
const desdeArriba = { ojo, proyector };

/** Una tarjeta de 8 × 4 con «cuatro» impreso en medio: a cuerpo 1, unas dos unidades y media de ancho. */
const tarjeta = {
  id: 'tarjeta',
  pieza: 'tarjeta',
  forma: 'caja',
  en: [0, 0, 0],
  mide: [8, 1, 4],
  material: 'papel',
  impresos: [{ texto: 'cuatro', en: [0, 0], cuerpo: 1 }],
} as const satisfies Solido;
const encima = {
  id: 'encima',
  forma: 'caja',
  en: [0, 2, 0],
  mide: [8, 1, 4],
  material: 'resina',
} as const satisfies Solido;

const cajas = (solidos: readonly Solido[], despiece = 0): readonly (readonly number[])[] =>
  letrasALaVista(solidos, despiece, desdeArriba).map(({ caja }) => caja.map(Math.round));

describe('lo que hay escrito en la lámina', () => {
  it('ocupa lo que mide su tinta, en su sitio', () => {
    // El renglón va de 45 a 55, y las letras, de lo alto de la «t» a la línea en la que se apoyan.
    expect(cajas([{ ...tarjeta, en: [10, 0, 5] }])).toEqual([[88, 46, 112, 53]]);
    const [conRabo] = cajas([{ ...tarjeta, impresos: [{ texto: 'página', en: [0, 0], cuerpo: 1 }] }]);
    expect(conRabo?.[3]).toBe(5);
    // En la letra de código miden todas lo mismo: seis medias letras.
    const [deCodigo] = cajas([
      { ...tarjeta, impresos: [{ texto: 'cuatro', en: [1, 0], cuerpo: 1, letra: 'codigo' }] },
    ]);
    expect(deCodigo).toEqual([-3, -4, 23, 3]);
  });

  it('gira con la pieza en la que está', () => {
    const [[x0 = 0, y0 = 0, x1 = 0, y1 = 0] = []] = cajas([{ ...tarjeta, giro: [0, 90, 0] }]);
    expect(x1 - x0).toBeLessThan(8);
    expect(y1 - y0).toBeGreaterThan(23);
  });

  it('va con su pieza cuando se aparta, en su turno', () => {
    const otra: Solido = { ...tarjeta, id: 'otra', aparte: [0, 0, 20], turno: 1 };
    const primera: Solido = { ...tarjeta, aparte: [30, 0, 0] };
    const [quieta] = cajas([tarjeta]);
    const corrida = (dx: number, dy: number): readonly number[] =>
      (quieta ?? []).map((n, i) => n + (i % 2 === 0 ? dx : dy));
    expect(cajas([primera, otra])).toEqual([quieta, quieta]);
    expect(cajas([primera, otra], 0.5)).toEqual([corrida(300, 0), quieta]);
    expect(cajas([primera, otra], 1)).toEqual([corrida(300, 0), corrida(0, 200)]);
  });

  it('no cuenta lo que está vuelto, ni lo que tapa otra pieza entera', () => {
    expect(cajas([{ ...tarjeta, giro: [180, 0, 0] }])).toEqual([]);
    expect(cajas([tarjeta, encima])).toEqual([]);
    expect(cajas([tarjeta, { ...encima, en: [0, -2, 0] }])).toHaveLength(1);
  });

  it('si asoma un trozo, cuenta entero', () => {
    const [entera] = cajas([tarjeta]);
    expect(cajas([tarjeta, { ...encima, en: [4.5, 2, 0] }])).toEqual([entera]);
  });

  it('por el vidrio, por un hilo, por una fila de copias y por un papel con huecos se ve lo de detrás', () => {
    const { mide: _, forma: __, ...suelta } = encima;
    const papel: Solido = {
      ...suelta,
      forma: 'hoja',
      hoja: {
        contorno: [
          [-4, -2],
          [-4, 2],
          [4, 2],
          [4, -2],
        ],
        huecos: [
          [
            [-3, -1],
            [-3, 1],
            [3, 1],
            [3, -1],
          ],
        ],
      },
    };
    const delante: readonly Solido[] = [
      { ...encima, material: 'vidrio' },
      { ...encima, copias: { cuantas: [2, 1, 1], paso: [30, 1, 1] } },
      { ...suelta, forma: 'hilo', hasta: [8, 2, 0], radio: 0.1 },
      papel,
    ];
    for (const una of delante) expect(cajas([tarjeta, una])).toHaveLength(1);
  });

  it('la que es tan pequeña que no se dibuja no estorba', () => {
    // Un renglón de cuerpo 1 mide diez puntos de alto, y su letra, 8,6.
    const conLetraDe = (cuerpo: number): Solido => ({
      ...tarjeta,
      impresos: [{ texto: 'cuatro', en: [0, 0], cuerpo }],
    });
    const cuantas = (minima: number): readonly number[] =>
      [0.8, 1, 1.2].map(
        (cuerpo) =>
          letrasALaVista([conLetraDe(cuerpo)], 0, desdeArriba, (mide) => (mide < minima ? null : 1)).length,
      );
    expect(cuantas(0)).toEqual([1, 1, 1]);
    expect(cuantas(8)).toEqual([0, 1, 1]);
    expect(cuantas(9)).toEqual([0, 0, 1]);
  });

  it('la que se agranda ocupa lo que ocupa ya agrandada, desde el centro de su renglón', () => {
    const conLetraDe = (veces: number): readonly number[] =>
      letrasALaVista([{ ...tarjeta, en: [10, 0, 5] }], 0, desdeArriba, () => veces)[0]?.caja ?? [];
    const centro = [100, 50, 100, 50];
    const desdeElCentro = (caja: readonly number[]): readonly number[] =>
      caja.map((n, i) => Number((n - (centro[i] ?? 0)).toFixed(6)));
    expect(desdeElCentro(conLetraDe(1.2))).toEqual(
      desdeElCentro(conLetraDe(1)).map((n) => Number((n * 1.2).toFixed(6))),
    );
  });

  it('lo que queda detrás del ojo no está en la lámina', () => {
    expect(cajas([{ ...tarjeta, en: [0, 200, 0] }])).toEqual([]);
  });
});
