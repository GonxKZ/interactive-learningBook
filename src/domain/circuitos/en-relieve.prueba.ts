/** Las puertas de cartulina: que su silueta sea la suya, y que cada cable acabe donde empieza la siguiente. */
import { describe, expect, it } from 'vitest';
import type { Hoja, Solido } from '../montaje/montaje.ts';
import { cable, cifras, patas, puerta } from './en-relieve.ts';
import type { DeQuien, Punto } from './en-relieve.ts';
import { caja, inversor, patasDeInversor, puertaY } from './siluetas.ts';

const QUIEN: DeQuien = { pieza: 'lam-de-prueba/puerta', turno: 2 };
const [X, Z, ALTURA] = [10, 20, 3];

const hojaDe = (solido: Solido | undefined): Hoja => {
  if (solido?.forma !== 'hoja') throw new Error('Tenía que ser una hoja');
  return solido.hoja;
};
/** El área de un contorno, con su signo: dice también en qué sentido se recorre. */
const area = (contorno: readonly Punto[]): number =>
  contorno.reduce((suma, [x, z], i) => {
    const [otroX, otroZ] = contorno[(i + 1) % contorno.length] ?? [0, 0];
    return suma + (x * otroZ - otroX * z) / 2;
  }, 0);

describe('la silueta de una puerta', () => {
  const nand = puerta('nand', [X, Z], ALTURA, 1, QUIEN);
  const y = puertaY('y', [X, Z], ALTURA, QUIEN);

  it.each([
    ['la NAND', hojaDe(nand[0])],
    ['la Y', hojaDe(y)],
  ])('%s es recta por donde entra y redonda por donde sale', (_, { contorno }) => {
    expect(contorno).toHaveLength(15);
    expect(contorno.slice(0, 2)).toEqual([
      [-2.6, -2.2],
      [0, -2.2],
    ]);
    expect(contorno.slice(-2)).toEqual([
      [0, 2.2],
      [-2.6, 2.2],
    ]);
    const curva = contorno.slice(1, -1);
    for (const [lugar, [x, z]] of curva.entries()) {
      expect(Math.hypot(x, z)).toBeCloseTo(2.2, 10);
      // Trece puntos repartidos por igual en media vuelta, de arriba abajo.
      expect(Math.atan2(z, x)).toBeCloseTo((lugar / 12 - 0.5) * Math.PI, 10);
    }
    expect(area(contorno)).toBeCloseTo(2.6 * 4.4 + 6 * 2.2 ** 2 * Math.sin(Math.PI / 12), 10);
  });

  it('cada una lleva escrito su nombre, y solo la NAND lleva burbuja', () => {
    expect(hojaDe(nand[0]).impresos).toEqual([{ texto: 'NAND', en: [-0.4, 0], cuerpo: 0.9 }]);
    expect(hojaDe(y).impresos).toEqual([{ texto: 'Y', en: [-0.4, 0], cuerpo: 1.4 }]);
    expect(nand).toHaveLength(2);
    expect(nand[0]).toMatchObject({
      ...QUIEN,
      id: 'nand',
      en: [X, ALTURA, Z],
      grosor: 0.35,
      material: 'carton',
    });
    expect(y).toMatchObject({ ...QUIEN, id: 'y', en: [X, ALTURA, Z], grosor: 0.35, material: 'carton' });
  });

  it.each([0, 1])('la burbuja va pegada a la parte redonda y se enciende si da un 1: %i', (da) => {
    const [, burbuja] = puerta('nand', [X, Z], ALTURA, da, QUIEN);
    expect(burbuja).toEqual({
      ...QUIEN,
      id: 'nand-burbuja',
      forma: 'esfera',
      en: [X + 2.2 + 0.45, ALTURA - 0.25, Z],
      mide: [0.9, 0.9, 0.9],
      material: 'papel',
      luz: da,
    });
  });

  it('los cables entran por el borde recto, uno a cada lado, y salen detrás de la burbuja', () => {
    const { arriba, abajo, sale } = patas([X, Z]);
    expect(arriba).toEqual([X - 2.6, Z - 1.1]);
    expect(abajo).toEqual([X - 2.6, Z + 1.1]);
    expect(sale[0]).toBeCloseTo(X + 2.2 + 0.9, 10);
    expect(sale[1]).toBe(Z);
  });
});

describe('un inversor', () => {
  it('es un triángulo que apunta a la salida, con su burbuja', () => {
    const [hoja, burbuja, ...mas] = inversor('no', [X, Z], ALTURA, 1, QUIEN);
    expect(mas).toEqual([]);
    expect(hoja).toEqual({
      ...QUIEN,
      id: 'no',
      forma: 'hoja',
      en: [X, ALTURA, Z],
      hoja: {
        contorno: [
          [-1.6, -1.5],
          [1.4, 0],
          [-1.6, 1.5],
        ],
      },
      grosor: 0.35,
      material: 'carton',
    });
    expect(burbuja).toEqual({
      ...QUIEN,
      id: 'no-burbuja',
      forma: 'esfera',
      en: [X + 1.8, ALTURA - 0.2, Z],
      mide: [0.8, 0.8, 0.8],
      material: 'papel',
      luz: 1,
    });
  });

  it('el cable entra por la base y sale donde acaba la burbuja', () => {
    expect(patasDeInversor([X, Z])).toEqual({ entra: [X - 1.6, Z], sale: [X + 2.2, Z] });
  });
});

describe('un cable', () => {
  const PUNTOS = [
    [0, 1, 0],
    [4, 1, 0],
    [4, 1, 6],
  ] as const;

  it('va de punto a punto, con una bolita en cada esquina', () => {
    expect(cable('c', PUNTOS, 1, QUIEN)).toEqual([
      {
        ...QUIEN,
        id: 'c-0',
        forma: 'hilo',
        en: [0, 1, 0],
        hasta: [4, 1, 0],
        radio: 0.16,
        material: 'cobre',
        luz: 1,
      },
      {
        ...QUIEN,
        id: 'c-1',
        forma: 'hilo',
        en: [4, 1, 0],
        hasta: [4, 1, 6],
        radio: 0.16,
        material: 'cobre',
        luz: 1,
      },
      {
        ...QUIEN,
        id: 'c-codo-1',
        forma: 'esfera',
        en: [4, 1 - (0.16 * 2.6) / 2, 0],
        mide: [0.16 * 2.6, 0.16 * 2.6, 0.16 * 2.6],
        material: 'cobre',
        luz: 1,
      },
    ]);
  });

  it('con un arco se levanta, y más grueso lleva las bolitas más grandes', () => {
    const [recto, , codo] = cable('c', PUNTOS, 0, QUIEN, { arco: 2, radio: 0.5 });
    expect(recto).toMatchObject({ arco: 2, radio: 0.5, luz: 0 });
    expect(codo).toMatchObject({ mide: [1.3, 1.3, 1.3], en: [4, 1 - 0.65, 0], luz: 0 });
  });

  it('con un punto solo no hay cable', () => {
    expect(cable('c', [[0, 0, 0]], 1, QUIEN)).toEqual([]);
  });
});

describe('una tira de cifras', () => {
  const tira = (valor: number, cuantas: number): Solido =>
    cifras('n', { valor, cuantas, en: [X, ALTURA, Z], casilla: 2 }, QUIEN);

  it('se reparte a los dos lados de su centro', () => {
    expect(tira(5, 4)).toEqual({
      ...QUIEN,
      id: 'n',
      forma: 'caja',
      en: [X - 3, ALTURA, Z],
      mide: [1.68, 0.6, 1.68],
      material: 'papel',
      copias: { cuantas: [4, 1, 1], paso: [2, 1, 1], luces: Uint8Array.of(0, 255, 0, 255), edicion: 5 },
    });
    expect(tira(1, 1).en).toEqual([X, ALTURA, Z]);
  });

  it.each([0, 1, 6, 9, 15])('enciende los unos de %i, el de más peso a la izquierda', (valor) => {
    const solido = tira(valor, 4);
    const luces = solido.forma === 'caja' ? [...(solido.copias?.luces ?? [])] : [];
    expect(luces.map((luz) => (luz === 255 ? '1' : luz === 0 ? '0' : '?')).join('')).toBe(
      valor.toString(2).padStart(4, '0'),
    );
  });
});

describe('una caja cerrada', () => {
  it('dice su nombre y lo que vale, y con un 1 se enciende', () => {
    expect(caja('suma', { rotulo: 'suma', vale: 1 }, { en: [X, Z], mide: [8, 5], altura: 2 }, QUIEN)).toEqual(
      {
        ...QUIEN,
        id: 'suma',
        forma: 'caja',
        en: [X, 2, Z],
        mide: [8, 1.4, 5],
        material: 'papel',
        luz: 1,
        impresos: [
          { texto: 'suma', en: [0, -1.1], cuerpo: 1.25 },
          { texto: '1', en: [0, 1.2], cuerpo: 1.4, tinta: 'acento', letra: 'codigo' },
        ],
      },
    );
  });

  it.each([0, '1', 'A + B'])('con %j no se enciende', (vale) => {
    expect(caja('c', { rotulo: 'c', vale }, { en: [X, Z], mide: [4, 4] }, QUIEN)).toMatchObject({
      luz: 0,
      en: [X, 0.5, Z],
    });
  });

  it('un nombre largo va en letra más pequeña, para que quepa', () => {
    const { impresos } = caja('c', { rotulo: 'desplazador', vale: 0 }, { en: [X, Z], mide: [4, 4] }, QUIEN);
    expect(impresos?.[0]?.cuerpo).toBeCloseTo(6 / 11, 10);
  });
});
