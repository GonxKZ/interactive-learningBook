/** Las otras puertas de cartulina: el inversor, la Y y las cajas cerradas. */
import { describe, expect, it } from 'vitest';
import { puerta } from './en-relieve.ts';
import type { DeQuien } from './en-relieve.ts';
import { caja, inversor, patasDeInversor, puertaY } from './siluetas.ts';

const QUIEN: DeQuien = { pieza: 'lam-de-prueba/puerta', turno: 2 };
const [X, Z, ALTURA] = [10, 20, 3];

describe('una Y', () => {
  const y = puertaY('y', [X, Z], ALTURA, QUIEN);

  it('tiene la silueta de una NAND, lleva su nombre y no tiene burbuja', () => {
    const [nand] = puerta('nand', [X, Z], ALTURA, 1, QUIEN);
    if (nand?.forma !== 'hoja') throw new Error('Tenía que ser una hoja');
    expect(y).toEqual({
      ...QUIEN,
      id: 'y',
      forma: 'hoja',
      en: [X, ALTURA, Z],
      hoja: { contorno: nand.hoja.contorno, impresos: [{ texto: 'Y', en: [-0.4, 0], cuerpo: 1.4 }] },
      grosor: 0.35,
      material: 'carton',
    });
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
