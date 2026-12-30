import { readFileSync } from 'node:fs';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { camaraDeEstampa } from '../grabado/geometria.ts';
import { tamanoDeLetra } from '../grabado/letra.ts';
import type { Pose, Solido, V3 } from '../montaje/montaje.ts';
import {
  altoDeLetra,
  daLaCara,
  desdeDondeSeLee,
  enQueAnchuras,
  ESCALONES,
  esquinasDelLetrero,
  laMasPequena,
  LEGIBLE,
  letraMinimaEn,
  letrerosDe,
  letrerosDePieza,
} from './legible.ts';
import type { Letrero } from './legible.ts';
import { miradaDe } from './llamadas.ts';

const PAPEL = { ancho: 400, alto: 300 };
const desde = (pose: Partial<Pose> = {}) =>
  miradaDe(
    camaraDeEstampa(
      { mira: [0, 0, 0], distancia: 60, grados: 0, altura: 90, ...pose },
      PAPEL.ancho,
      PAPEL.alto,
    ),
  );
const placa = (
  id: string,
  en: V3,
  texto: string,
  mas: Partial<Pick<Solido, 'aparte' | 'giro'>> = {},
): Solido => ({
  id,
  pieza: id,
  forma: 'caja',
  en,
  mide: [10, 1, 6],
  material: 'papel',
  impresos: [{ texto, en: [0, 0], cuerpo: 2 }],
  ...mas,
});
const [uno] = letrerosDe([placa('uno', [0, 0, 0], 'abcd')]);
if (uno === undefined) throw new Error('La placa lleva un letrero');

describe('letrerosDe', () => {
  it('cada texto está en la cara de arriba de su pieza y mide lo que su letra', () => {
    expect(uno).toMatchObject({ pieza: 'uno', texto: 'abcd', centro: [0, 1, 0] });
    expect(uno.derecha[0]).toBeCloseTo((4 * 0.62 * 2) / 2, 9);
    expect(uno.abajo[2]).toBeCloseTo(1, 9);
    const xs = esquinasDelLetrero(uno).map(([x]) => x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(4 * 0.62 * 2, 9);
  });

  it('separadas, van con su pieza; y lo que está en blanco no cuenta', () => {
    const solidos = [placa('uno', [0, 0, 0], 'a', { aparte: [0, 7, 3] }), placa('dos', [20, 0, 0], ' ')];
    expect(letrerosDe(solidos, 'separadas').map(({ centro }) => centro)).toEqual([[0, 8, 3]]);
    expect(letrerosDe(solidos).map(({ centro }) => centro)).toEqual([[0, 1, 0]]);
  });

  it('una hoja lleva los suyos, y lo repetido, uno en cada copia', () => {
    const hoja: Solido = {
      id: 'hoja',
      forma: 'hoja',
      en: [0, 0, 0],
      material: 'papel',
      hoja: {
        contorno: [
          [-5, -5],
          [5, -5],
          [5, 5],
          [-5, 5],
        ],
        impresos: [{ texto: 'en la hoja', en: [1, 2], cuerpo: 1 }],
      },
    };
    expect(letrerosDe([hoja]).map(({ texto }) => texto)).toEqual(['en la hoja']);
    const filas: Solido = {
      ...placa('fila', [0, 0, 0], 'bit'),
      copias: { cuantas: [3, 1, 2], paso: [12, 0, 8] },
    };
    expect(letrerosDe([filas]).map(({ centro }) => centro[0])).toEqual([0, 12, 24, 0, 12, 24]);
  });
});

describe('altoDeLetra', () => {
  it('desde arriba mide lo que dice su cuerpo; de lado, menos; y al doble de cerca, el doble', () => {
    const deFrente = altoDeLetra(uno, desde());
    // Lo que mide en el papel una unidad a esa distancia. La letra es un poco más baja que su renglón.
    const { proyector } = desde();
    expect(deFrente).toBeCloseTo(tamanoDeLetra(2 * (proyector([1, 1, 0]).x - proyector([0, 1, 0]).x)), 3);
    expect(deFrente).toBeLessThan(2 * (proyector([1, 1, 0]).x - proyector([0, 1, 0]).x));
    expect(altoDeLetra(uno, desde({ altura: 30 }))).toBeLessThan(deFrente * 0.55);
    expect(altoDeLetra(uno, desde({ distancia: 30.5 })) / deFrente).toBeCloseTo(2, 6);
  });

  it('una letra tumbada por la perspectiva mide lo que hay entre renglones, no lo que mide inclinada', () => {
    const girada = desde({ grados: 50, altura: 40 });
    const { proyector } = girada;
    const [a, b] = [proyector([0, 1, -1]), proyector([0, 1, 1])];
    expect(altoDeLetra(uno, girada)).toBeLessThan(Math.hypot(a.x - b.x, a.y - b.y));
    expect(altoDeLetra(uno, girada)).toBeGreaterThan(0);
  });

  it('la más pequeña se busca entre las que dan la cara', () => {
    const debajo: Letrero = { ...uno, abajo: [0, 0, 0.1], normal: [0, -1, 0] };
    expect(daLaCara(uno, desde())).toBe(true);
    expect(daLaCara(debajo, desde())).toBe(false);
    expect(laMasPequena([uno, debajo], desde())).toBeCloseTo(altoDeLetra(uno, desde()), 9);
    expect(laMasPequena([debajo], desde())).toBe(Infinity);
  });
});

describe('letrerosDePieza', () => {
  const letreros = letrerosDe([
    placa('tabla', [0, 0, 0], 'tabla'),
    placa('fila', [1, 0, 1], 'fila'),
    placa('fila-suelta', [40, 0, 0], 'otra'),
    placa('ajena', [1, 0, 0], 'ajena'),
  ]);
  const puntos: readonly V3[] = [
    [-5, 0, -3],
    [5, 1, 3],
  ];
  const textos = (pieza: string, deDentro: readonly string[]) =>
    letrerosDePieza(letreros, { pieza, puntos, deDentro }).map(({ texto }) => texto);

  it('son los que lleva ella y, si no lleva, los de lo que tiene dentro y está en ella', () => {
    expect(textos('tabla', ['fila'])).toEqual(['tabla']);
    expect(textos('caja', ['fila', 'fila-suelta'])).toEqual(['fila']);
    expect(textos('caja', [])).toEqual([]);
  });
});

describe('los letreros de una estampa', () => {
  const anchuras = enQueAnchuras(1000);
  const desdeCual = (alto: number, tope = 1): number | null => anchuras(alto, tope)?.desde ?? null;

  it('cada uno sale desde la anchura a la que se lee, y el que no se lee a ninguna no sale', () => {
    expect(desdeCual(40)).toBe(0);
    expect(desdeCual(9)).toBe(1000);
    expect(desdeCual(9.01)).toBe(1000);
    expect(desdeCual(8.99)).toBe(1095);
    expect(desdeCual(3)).toBeNull();
  });

  it('al que puede crecer le basta con una estampa más estrecha', () => {
    // Con 9 puntos hacen falta mil píxeles. Un 20 % más grande, 834, y el primer escalón que llega es el de 835.
    expect(anchuras(9, 1.2)).toEqual({ desde: 835, entero: 1000, crece: 1000 / 835 });
    // Con el tope más bajo, 910, y hay que esperar al de 915.
    expect(anchuras(9, 1.1)).toEqual({ desde: 915, entero: 1000, crece: 1000 / 915 });
    expect(anchuras(9)).toEqual({ desde: 1000, entero: 1000, crece: 1 });
    // El que se lee desde la más estrecha no crece nunca, aunque pueda.
    expect(anchuras(60, 1.2)).toEqual({ desde: 0, entero: 150, crece: 1 });
    // Y al que no se lee a ninguna puede bastarle para salir en la más ancha.
    expect([desdeCual(5), desdeCual(5, 1.2)]).toEqual([null, 1600]);
  });

  it('el motor enseña los mismos que la estampa, y ninguno que no se lea', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1, max: 60, noNaN: true }),
        fc.double({ min: 1, max: 1.2, noNaN: true }),
        fc.integer({ min: 240, max: 1700 }),
        (alto, tope, anchura) => {
          const desde = desdeCual(alto, tope);
          // Tan grande como puede llegar a verse.
          const enPixeles = (alto * tope * anchura) / 1000;
          const enLaEstampa = desde !== null && desde <= anchura;
          const enElMotor = enPixeles >= letraMinimaEn(anchura) - 1e-9;
          expect(enLaEstampa).toBe(enElMotor);
          if (enLaEstampa) expect(enPixeles).toBeGreaterThan(LEGIBLE - 1e-9);
          // Y no se quita ninguno que se leería de sobra.
          if (enPixeles > LEGIBLE * 1.12 && anchura <= 1700 && desde !== null) expect(enLaEstampa).toBe(true);
        },
      ),
    );
  });

  it('la hoja de estilo pone cada escalón', () => {
    const css = readFileSync(new URL('../../ui/libro/estampa.css', import.meta.url), 'utf8');
    const puestos = [...css.matchAll(/inline-size >= (\d+)px\) \{\s*\.estampa \[data-desde='(\d+)'\]/gu)];
    expect(puestos.map(([, ancho, cual]) => [Number(ancho), Number(cual)])).toEqual(
      ESCALONES.slice(1).map((escalon) => [escalon, escalon]),
    );
  });
});

describe('desdeDondeSeLee', () => {
  const abierta: Pose = { mira: [0, 0, 0], distancia: 120, grados: -20, altura: 40 };
  const cerrada: Pose = { mira: [10, 0, -4], distancia: 30, grados: -20, altura: 40 };

  it('si ya se lee, no se mueve; si no se llega, se queda en la más cercana', () => {
    expect(desdeDondeSeLee(abierta, undefined, 9)).toBe(abierta);
    expect(desdeDondeSeLee(abierta, { pose: cerrada, letra: [9, 40] }, 9)).toBe(abierta);
    expect(desdeDondeSeLee(abierta, { pose: cerrada, letra: [3, 7] }, 9)).toBe(cerrada);
  });

  it('se acerca lo justo: la letra más pequeña mide lo que se pide', () => {
    const letrero = letrerosDe([placa('uno', [9, 0, -3], 'abcd')]);
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (parte) => {
        const mide = (pose: Pose): number =>
          laMasPequena(letrero, miradaDe(camaraDeEstampa(pose, PAPEL.ancho, PAPEL.alto)));
        const letra = [mide(abierta), mide(cerrada)] as const;
        const minimo = letra[0] + (letra[1] - letra[0]) * parte;
        const pose = desdeDondeSeLee(abierta, { pose: cerrada, letra }, minimo);
        // Ni una pizca menos, y de más, lo que no se nota.
        expect(mide(pose)).toBeGreaterThan(minimo - 1e-9);
        expect(mide(pose)).toBeLessThan(minimo + 0.02);
      }),
    );
  });

  it('si se acerca, no se queda a medias', () => {
    const acercarse = { pose: cerrada, letra: [8.9, 40], desde: 0.6 } as const;
    expect(desdeDondeSeLee(abierta, acercarse, 9).distancia).toBeCloseTo(120 + (30 - 120) * 0.6, 9);
    expect(desdeDondeSeLee(abierta, acercarse, 8)).toBe(abierta);
  });

  it('una letra de canto, que no mide nada, no estropea la cuenta', () => {
    const { distancia } = desdeDondeSeLee(abierta, { pose: cerrada, letra: [0, 12] }, 9);
    expect(distancia).toBeGreaterThan(29.9);
    expect(distancia).toBeLessThan(60);
  });
});
