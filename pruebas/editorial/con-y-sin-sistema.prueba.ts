import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-con-y-sin-sistema/lamina.ts';
import {
  estadoDelPaso,
  hojasDe,
  montaje,
  MONTONES,
  REPOSO,
} from '#contenido/laminas/lam-con-y-sin-sistema/montaje.ts';

const pasosDe = (id: string): readonly string[] =>
  lamina.recorridos.find((recorrido) => recorrido.id === id)?.pasos.map(({ pieza }) => pieza) ?? [];

describe('las hojas', () => {
  it('hay tantas como hacen falta para los bytes de cada memoria', () => {
    expect(MONTONES.map(({ bytes }) => hojasDe(bytes))).toEqual([4, 535, 32, 2]);
    expect(
      montaje(REPOSO).solidos.flatMap(({ copias }) => (copias === undefined ? [] : [copias.cuantas[1]])),
    ).toEqual([4, 535, 32, 2]);
  });
});

describe('el montaje', () => {
  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(REPOSO).solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('un paso o un recorrido que no existe es un error', () => {
    expect(() => estadoDelPaso('en-el-ordenador', 4)).toThrow('no tienen el paso 4');
    expect(() => estadoDelPaso('otro', 0)).toThrow('de «otro»');
  });

  it('sin empezar no hay nada encendido', () => {
    expect(montaje(REPOSO).solidos.filter(({ luz = 0, material }) => luz > 0 || material === 'dato')).toEqual(
      [],
    );
  });

  it.each([
    ['en-el-ordenador', 'va-por-el-ordenador'],
    ['en-el-chip', 'va-por-el-chip'],
  ] as const)('en cada paso de «%s» se encienden su pieza y una luz que no tapa nada', (recorrido, luz) => {
    for (const [paso, pieza] of pasosDe(recorrido).entries()) {
      const { solidos } = montaje(estadoDelPaso(recorrido, paso));
      expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
      expect(solidos.filter((uno) => (uno.luz ?? 0) > 0).map((uno) => uno.pieza ?? uno.id)).toEqual([
        pieza,
        luz,
      ]);
      const bola = solidos.find(({ id }) => id === luz);
      if (bola?.forma !== 'esfera') throw new Error(`falta la luz «${luz}»`);
      const [x, y, z] = [bola.en[0], bola.en[1] + bola.mide[1] / 2, bola.en[2] + bola.mide[2] / 2];
      const laTapan = solidos.filter(
        (uno) =>
          uno.forma === 'caja' &&
          Math.abs(x - uno.en[0]) <= uno.mide[0] / 2 &&
          Math.abs(z - uno.en[2]) <= uno.mide[2] / 2 &&
          y >= uno.en[1] &&
          y <= uno.en[1] + uno.mide[1] + ((uno.copias?.cuantas[1] ?? 1) - 1) * (uno.copias?.paso[1] ?? 0),
      );
      expect([pieza, laTapan.map(({ id }) => id)]).toEqual([pieza, []]);
    }
  });

  it('al despiezar, la luz sube con su tarjeta', () => {
    const { solidos } = montaje({ ordenador: 'ordenador/linux', chip: 'chip/main' });
    const de = (cual: string) => {
      const { aparte, turno } = solidos.find(({ id }) => id === cual) ?? {};
      return [aparte, turno];
    };
    expect(de('va-por-el-ordenador')).toEqual(de('tarjeta-ordenador/linux'));
    expect(de('va-por-el-chip')).toEqual(de('tarjeta-chip/main'));
    expect(de('va-por-el-chip')[0]).toEqual([0, 12, 0]);
  });
});
