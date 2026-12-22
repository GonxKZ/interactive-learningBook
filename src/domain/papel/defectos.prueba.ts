import { describe, expect, it } from 'vitest';
import { anchoDeLetra } from '../montaje/camara.ts';
import type { Hoja, Pliegue } from '../montaje/montaje.ts';
import { defectosDeHoja } from './defectos.ts';
import { doblar } from './doblar.ts';
import type { Plano } from './doblar.ts';

const GROSOR = 0.03;
const rectangulo = (x0: number, z0: number, x1: number, z1: number): readonly Plano[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
];
const HOJA = rectangulo(0, 0, 6, 4);
/** Levanta lo que tiene x menor. */
const enX = (x: number, grados: number, ancho?: number): Pliegue => ({
  de: [x, 4],
  a: [x, 0],
  grados,
  ...(ancho === undefined ? {} : { ancho }),
});
const que = (hoja: Hoja, grosor = GROSOR): string[] => defectosDeHoja(hoja, grosor).map((d) => d.que);

describe('lo que se puede hacer con un papel', () => {
  it.each<[string, Hoja]>([
    ['sin pliegues', { contorno: HOJA }],
    ['un pliegue de media vuelta', { contorno: HOJA, pliegues: [enX(3, 180)] }],
    ['media vuelta hacia el otro lado', { contorno: HOJA, pliegues: [enX(3, -180)] }],
    ['un acordeón', { contorno: HOJA, pliegues: [enX(4.5, 170), enX(3, -170), enX(1.5, 170)] }],
    [
      'un doblez y la esquina de lo que levanta',
      { contorno: HOJA, pliegues: [enX(3, 90), { de: [0, 1.5], a: [1.5, 0], grados: 90 }] },
    ],
    [
      'un sobre de cuatro esquinas',
      {
        contorno: HOJA,
        pliegues: [
          { de: [0, 1.5], a: [1.5, 0], grados: 170 },
          { de: [4.5, 0], a: [6, 1.5], grados: 170 },
          { de: [6, 2.5], a: [4.5, 4], grados: 170 },
          { de: [1.5, 4], a: [0, 2.5], grados: 170 },
        ],
      },
    ],
    [
      'una ventana que cruza el pliegue',
      { contorno: HOJA, huecos: [rectangulo(2, 1, 4, 3)], pliegues: [enX(3, 90)] },
    ],
    [
      'dos ventanas separadas y un texto en su paño',
      {
        contorno: HOJA,
        huecos: [rectangulo(1, 1, 2, 2), rectangulo(2.1, 1, 3, 2)],
        impresos: [{ texto: 'int', en: [5, 1], cuerpo: 0.4 }],
        pliegues: [enX(4, 90)],
      },
    ],
  ])('no tiene defectos: %s', (_, hoja) => {
    expect(defectosDeHoja(hoja, GROSOR)).toEqual([]);
  });
});

describe('una caja: la base y cuatro paredes', () => {
  /** Quitando de cada esquina un cuadradito de lado `q`, de la base y de las paredes. */
  const caja = (q: number): Hoja => ({
    contorno:
      q === 0
        ? [
            ...([
              [2, 0],
              [4, 0],
              [4, 1.5],
              [6, 1.5],
              [6, 2.5],
              [4, 2.5],
            ] as const),
            ...([
              [4, 4],
              [2, 4],
              [2, 2.5],
              [0, 2.5],
              [0, 1.5],
              [2, 1.5],
            ] as const),
          ]
        : [
            ...([
              [2 + q, 0],
              [4 - q, 0],
              [4 - q, 1.5 + q],
              [6, 1.5 + q],
              [6, 2.5 - q],
              [4 - q, 2.5 - q],
            ] as const),
            ...([
              [4 - q, 4],
              [2 + q, 4],
              [2 + q, 2.5 - q],
              [0, 2.5 - q],
              [0, 1.5 + q],
              [2 + q, 1.5 + q],
            ] as const),
          ],
    pliegues: [
      { de: [2, 1.5], a: [4, 1.5], grados: 90 },
      { de: [4, 2.5], a: [2, 2.5], grados: 90 },
      { de: [2, 2.5], a: [2, 1.5], grados: 90 },
      { de: [4, 1.5], a: [4, 2.5], grados: 90 },
    ],
  });

  it('con las esquinas a escuadra se estira, y dice dónde', () => {
    const defecto = defectosDeHoja(caja(0), GROSOR).find((d) => d.que === 'el papel se estira');
    expect(defecto?.cuanto).toBeGreaterThan(10);
    // En una pared de las que se levantan después, junto al borde que da a las que se levantaron antes.
    const [x = NaN, z = NaN] = defecto?.en ?? [];
    expect(x < 2 || x > 4).toBe(true);
    expect(Math.min(Math.abs(z - 1.5), Math.abs(z - 2.5))).toBeLessThan(5 * GROSOR);
  });

  it.each([0.01, 0.03, 0.08])('con el cuadradito que pide el tipo sale exacta, a grosor %s', (grosor) => {
    expect(defectosDeHoja(caja(grosor * 2.5), grosor)).toEqual([]);
  });
  it('con un cuadradito menor que medio doblez, no', () => {
    expect(que(caja(GROSOR * 2))).toContain('el papel se estira');
  });
});

describe('una carta en tres', () => {
  const carta = (ancho?: number): Hoja => ({
    contorno: HOJA,
    pliegues: [enX(3.9, 180), enX(1.9, 180, ancho)],
  });

  it('con los dos dobleces iguales, el tercer paño cae dentro del primero', () => {
    const [defecto, ...resto] = defectosDeHoja(carta(), GROSOR);
    expect(resto).toEqual([]);
    expect(defecto?.que).toBe('el papel se atraviesa');
    expect(defecto?.cuanto).toBeCloseTo(1, 1);
    // Lo señala en el paño quieto, que es donde cae el tercero.
    const [x = NaN, z = NaN] = defecto?.en ?? [];
    expect(x).toBeGreaterThan(3.9);
    expect(x).toBeLessThan(6);
    expect(z).toBeGreaterThan(0);
    expect(z).toBeLessThan(4);
  });
  it('con el de dentro más estrecho, queda en medio de los otros dos', () => {
    expect(defectosDeHoja(carta(2.5), GROSOR)).toEqual([]);
    const alturas = (desde: number, hasta: number): readonly number[] =>
      doblar(carta(2.5), GROSOR)
        .haz.filter(({ plano }) => plano.every(([x]) => x > desde && x < hasta))
        .flatMap(({ esquinas }) => esquinas.map((p) => p[1] / GROSOR));
    const [quieto, segundo, tercero] = [alturas(4, 6.1), alturas(2.1, 3.7), alturas(-0.1, 1.8)];
    expect(Math.min(...tercero)).toBeGreaterThan(Math.max(...quieto));
    expect(Math.max(...tercero)).toBeLessThan(Math.min(...segundo));
  });
});

describe('las ventanas', () => {
  it.each<[string, readonly (readonly Plano[])[], Plano]>([
    ['comparten un lado', [rectangulo(1, 1, 2, 2), rectangulo(2, 1, 3, 2)], [2, 1]],
    ['comparten una punta', [rectangulo(1, 1, 2, 2), rectangulo(2, 2, 3, 3)], [2, 2]],
    [
      'una punta llega al lado de la otra',
      [
        rectangulo(1, 1, 2, 3),
        [
          [2, 2],
          [3, 1],
          [3, 3],
        ],
      ],
      [2, 2],
    ],
    ['llegan al borde', [rectangulo(0, 1, 1, 2)], [0, 1]],
    ['se cruzan', [rectangulo(1, 1.5, 4, 2.5), rectangulo(2, 1, 3, 3)], [3, 1.5]],
  ])('avisa si %s, y dice dónde', (_, huecos, en) => {
    expect(defectosDeHoja({ contorno: HOJA, huecos }, GROSOR)).toEqual([
      { que: 'una ventana toca a otra o al borde', en, cuanto: 0 },
    ]);
  });
  it.each<[string, Hoja, Plano]>([
    ['hay una ventana fuera de la hoja', { contorno: HOJA, huecos: [rectangulo(7, 1, 8, 2)] }, [3, 2]],
    [
      'hay una ventana dentro de otra',
      { contorno: HOJA, huecos: [rectangulo(1, 1, 4, 3), rectangulo(2, 1.5, 3, 2)] },
      [3, 2],
    ],
    [
      'el contorno se cruza consigo mismo',
      {
        contorno: [
          [0, 0],
          [6, 4],
          [6, 0],
          [0, 3],
        ],
      },
      [3, 1.75],
    ],
  ])('avisa si %s, y señala el centro de la hoja', (_, hoja, en) => {
    expect(defectosDeHoja(hoja, GROSOR).map((d) => [d.que, d.en])).toEqual([
      ['el papel no cubre el recorte', en],
    ]);
  });
  it('no avisa de dos que casi se tocan', () => {
    expect(que({ contorno: HOJA, huecos: [rectangulo(1, 1, 2, 2), rectangulo(2.001, 1, 3, 2)] })).toEqual([]);
  });
});

describe('los pliegues', () => {
  it('dice cuántas veces crece el papel, y en qué lado, cuando dos franjas se pisan', () => {
    // Dos dobleces de 90° que se cruzan en el centro de la hoja no se pueden hacer con un papel.
    const cruz: Hoja = { contorno: HOJA, pliegues: [enX(3, 90), { de: [0, 2], a: [6, 2], grados: 90 }] };
    const defectos = defectosDeHoja(cruz, GROSOR).filter((d) => d.que === 'el papel se estira');
    expect(defectos).toHaveLength(1);
    expect(defectos[0]?.cuanto).toBeCloseTo(20.27, 1);
    expect(Math.abs((defectos[0]?.en[0] ?? NaN) - 3)).toBeLessThan(2.5 * GROSOR);
  });
  it('escritos desde fuera hacia el paño quieto estiran el papel', () => {
    expect(que({ contorno: HOJA, pliegues: [enX(4, -60), enX(2, 60)] })).toEqual([]);
    expect(que({ contorno: HOJA, pliegues: [enX(2, 60), enX(4, -60)] })).toContain('el papel se estira');
  });
  it('entre dos puntos iguales no doblan nada, y se avisa', () => {
    const hoja: Hoja = { contorno: HOJA, pliegues: [{ de: [3, 1], a: [3, 1], grados: 90 }] };
    expect(doblar(hoja, GROSOR)).toEqual(doblar({ contorno: HOJA }, GROSOR));
    expect(defectosDeHoja(hoja, GROSOR)).toEqual([
      { que: 'un pliegue no tiene dirección', en: [3, 1], cuanto: 0 },
    ]);
  });
  it.each([181, -200])('de %s grados atraviesan la mesa', (grados) => {
    expect(defectosDeHoja({ contorno: HOJA, pliegues: [enX(3, grados)] }, GROSOR)).toContainEqual({
      que: 'un pliegue pasa de media vuelta',
      en: [3, 2],
      cuanto: grados,
    });
  });
});

describe('la letra', () => {
  const con = (x: number, grados: number): string[] =>
    que({
      contorno: HOJA,
      impresos: [{ texto: 'memoria', en: [x, 2], cuerpo: 0.5 }],
      pliegues: [enX(3, grados)],
    });
  it('no puede cruzar un pliegue', () => {
    expect(con(2.7, 90)).toEqual(['una letra cruza un pliegue']);
    expect(con(3.3, 90)).toEqual(['una letra cruza un pliegue']);
  });
  it('dice cuánto se sale de su paño, contando el doblez, a lo ancho y a lo alto', () => {
    const impresos = [{ texto: 'memoria', en: [2.7, 2.2], cuerpo: 0.5 }] as const;
    const deAncho = defectosDeHoja({ contorno: HOJA, impresos, pliegues: [enX(3, 90, 8)] }, GROSOR);
    expect(deAncho.map((d) => [d.que, d.en])).toEqual([['una letra cruza un pliegue', [2.7, 2.2]]]);
    expect(deAncho[0]?.cuanto).toBeCloseTo(anchoDeLetra('memoria', 0.5) / 2 - 0.3 + 4 * GROSOR, 9);
    const aLoAlto: Pliegue = { de: [0, 2], a: [6, 2], grados: -45 };
    const deAlto = defectosDeHoja({ contorno: HOJA, impresos, pliegues: [aLoAlto] }, GROSOR);
    expect(deAlto.map((d) => d.que)).toEqual(['una letra cruza un pliegue']);
    expect(deAlto[0]?.cuanto).toBeCloseTo(0.25 - 0.2 + 2.5 * GROSOR, 9);
  });
  it('puede si el pliegue está sin doblar, o si no llega a él', () => {
    expect(con(2.7, 0)).toEqual([]);
    expect(con(1.2, 90)).toEqual([]);
    expect(con(4.8, 90)).toEqual([]);
  });
});
