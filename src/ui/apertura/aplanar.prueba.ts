import { describe, expect, it } from 'vitest';
import type { Montaje } from '#dominio/montaje/montaje.ts';
import { aplanar } from './aplanar.ts';

const POSE = { mira: [0, 0, 0], distancia: 1, grados: 0, altura: 0 } as const;
const taza: Montaje = {
  metros: 0.01,
  pose: POSE,
  solidos: [
    {
      id: 'taza',
      forma: 'vaso',
      en: [10, 0, 5],
      mide: [8, 9, 8],
      pared: 0.5,
      canto: 0.2,
      material: 'ceramica',
    },
    {
      id: 'asa',
      forma: 'hilo',
      en: [14, 2, 5],
      hasta: [14, 7, 5],
      radio: 0.4,
      arco: 2,
      material: 'ceramica',
    },
  ],
};
const mesa: Montaje = {
  metros: 1,
  pose: POSE,
  solidos: [
    { id: 'tablero', forma: 'caja', en: [2, 0.7, 0], mide: [1.6, 0.03, 0.8], material: 'carton' },
    { id: 'taza-de-lejos', forma: 'caja', en: [2, 0.73, 0], mide: [0.1, 0.1, 0.1], material: 'carton' },
  ],
  dentro: { pieza: 'mesa', en: [2, 0.73, 0], releva: 'taza-de-lejos', montaje: taza },
};

describe('aplanar', () => {
  it('pone lo de dentro en su sitio y a la escala de fuera', () => {
    const [, vaso, asa] = aplanar(mesa, 1).solidos;
    expect(vaso).toMatchObject({ id: 'mesa/taza', pared: 0.005, canto: 0.002 });
    [2.1, 0.73, 0.05].forEach((n, i) => {
      expect(vaso?.en[i]).toBeCloseTo(n, 9);
    });
    if (asa?.forma !== 'hilo') throw new Error('el asa es un hilo');
    [2.14, 0.8, 0.05].forEach((n, i) => {
      expect(asa.hasta[i]).toBeCloseTo(n, 9);
    });
    expect(asa.arco).toBeCloseTo(0.02, 9);
  });

  it('quita el sólido al que releva lo de dentro', () => {
    expect(aplanar(mesa, 1).solidos.map(({ id }) => id)).toEqual(['tablero', 'mesa/taza', 'mesa/asa']);
  });

  it('con hondura 0 deja solo el nivel de fuera, entero', () => {
    const solo = aplanar(mesa, 0);
    expect(solo.solidos).toHaveLength(2);
    expect(solo.dentro).toBeUndefined();
  });

  it('también cambia de escala las copias y la letra impresa', () => {
    const teclado: Montaje = {
      ...taza,
      solidos: [
        {
          id: 'teclas',
          forma: 'caja',
          en: [0, 0, 0],
          mide: [2, 1, 2],
          material: 'plastico',
          copias: { cuantas: [3, 1, 1], paso: [2.5, 1, 1] },
          impresos: [{ texto: 'a', en: [0.5, 0], cuerpo: 0.6 }],
        },
      ],
    };
    const [teclas] = aplanar(
      { ...mesa, solidos: [], dentro: { pieza: 'mesa', en: [0, 0, 0], montaje: teclado } },
      1,
    ).solidos;
    expect(teclas?.copias?.cuantas).toEqual([3, 1, 1]);
    expect(teclas?.copias?.paso[0]).toBeCloseTo(0.025, 9);
    expect(teclas?.impresos?.[0]?.cuerpo).toBeCloseTo(0.006, 9);
    expect(teclas?.impresos?.[0]?.en[0]).toBeCloseTo(0.005, 9);
  });

  it('no finge que sabe juntar algo girado', () => {
    const girado: Montaje = {
      ...mesa,
      dentro: { pieza: 'mesa', en: [0, 0, 0], giro: [90, 0, 0], montaje: taza },
    };
    expect(() => aplanar(girado, 1)).toThrow(/girado/u);
  });
});
