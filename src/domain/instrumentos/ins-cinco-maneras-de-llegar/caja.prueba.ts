import { describe, expect, it } from 'vitest';
import { anadir, empezar, llevaA, MANERAS, ordenar, pedirOtra, quitar } from './caja.ts';
import type { Mundo, Suceso } from './caja.ts';

type Paso = (mundo: Mundo) => { readonly mundo: Mundo; readonly sucesos: readonly Suceso[] };
const hacer = (mundo: Mundo, ...pasos: readonly Paso[]): Mundo =>
  pasos.reduce((actual, paso) => paso(actual).mundo, mundo);
const quitarLa =
  (posicion: number): Paso =>
  (mundo) =>
    quitar(mundo, posicion);

const letras = ({ bloques, caja, cuantas }: Mundo): string =>
  (bloques.find(({ id }) => id === caja)?.casillas ?? []).slice(0, cuantas).join('');
const hallazgos = (mundo: Mundo): readonly string[] =>
  MANERAS.map((manera) => {
    const { clase, letra } = llevaA(mundo, manera);
    return letra === null ? clase : `${clase} ${letra}`;
  });

const llena = empezar('abcd', 4);

describe('al empezar', () => {
  it('las cinco maneras llevan a la partícula c', () => {
    expect(hallazgos(llena)).toEqual(Array.from({ length: 5 }, () => 'bien c'));
  });

  it('cada una guarda una cosa', () => {
    expect(llena.guardado).toEqual({
      direccion: 0x1010,
      origen: { bloque: 1, byte: 16 },
      indice: 2,
      handle: { lugar: 2, generacion: 0 },
    });
  });
});

describe('añadir con sitio', () => {
  it('no mueve nada', () => {
    const mundo = hacer(empezar('abc', 4), anadir);
    expect(letras(mundo)).toBe('abcd');
    expect(mundo.bloques).toHaveLength(1);
    expect(hallazgos(mundo)).toEqual(Array.from({ length: 5 }, () => 'bien c'));
  });
});

describe('añadir sin sitio', () => {
  const crecida = hacer(llena, anadir);

  it('muda la caja a un bloque el doble de grande y libera el viejo', () => {
    expect(letras(crecida)).toBe('abcde');
    expect(crecida.bloques.map(({ base, casillas, duena }) => [base, casillas.length, duena])).toEqual([
      [0x1000, 4, null],
      [0x1020, 8, 'caja'],
    ]);
  });

  it('la dirección, el puntero y la referencia se quedan en el bloque viejo', () => {
    expect(hallazgos(crecida)).toEqual(['liberado', 'liberado', 'liberado', 'bien c', 'bien c']);
  });

  it('cuenta la mudanza y a dónde lleva ahora cada manera', () => {
    expect(anadir(llena).sucesos).toEqual([
      { tipo: 'crece', de: 4, a: 8, base: 0x1020, bloques: [1, 2] },
      { tipo: 'entra', letra: 'e', posicion: 4, lugar: 4, generacion: 0 },
      {
        tipo: 'lleva',
        maneras: ['direccion', 'puntero', 'referencia'],
        hallazgo: { clase: 'liberado', letra: null, donde: { bloque: 1, posicion: 2 } },
      },
      {
        tipo: 'lleva',
        maneras: ['indice', 'handle'],
        hallazgo: { clase: 'bien', letra: 'c', donde: { bloque: 2, posicion: 2 } },
      },
    ]);
  });

  it('no pasa de dieciséis', () => {
    const tope = hacer(llena, ...Array.from({ length: 12 }, () => anadir));
    expect(tope.cuantas).toBe(16);
    expect(anadir(tope)).toEqual({ mundo: tope, sucesos: [{ tipo: 'no-cabe' }] });
  });

  it('dice que se han acabado las letras cuando aún queda sitio', () => {
    const gastadas = hacer(llena, ...Array.from({ length: 22 }, () => [quitarLa(0), anadir]).flat());
    expect(gastadas.cuantas).toBe(4);
    expect(gastadas.nacidas).toBe(26);
    const conSitio = hacer(gastadas, quitarLa(0));
    expect(anadir(conSitio)).toEqual({ mundo: conSitio, sucesos: [{ tipo: 'sin-letras' }] });
  });
});

describe('quitar', () => {
  it('pone la última en el hueco, y el índice puede acabar en otra', () => {
    const una = hacer(llena, quitarLa(0));
    expect(letras(una)).toBe('dbc');
    expect(hallazgos(una)).toEqual(Array.from({ length: 5 }, () => 'bien c'));

    const dos = hacer(una, quitarLa(0));
    expect(letras(dos)).toBe('cb');
    expect(hallazgos(dos)).toEqual(['vacia', 'vacia', 'vacia', 'vacia', 'bien c']);

    const conOtra = hacer(dos, anadir);
    expect(letras(conOtra)).toBe('cbe');
    expect(hallazgos(conOtra)).toEqual(['otra e', 'otra e', 'otra e', 'otra e', 'bien c']);
  });

  it('si se quita la propia c, solo el handle se da cuenta', () => {
    const sin = hacer(llena, quitarLa(2));
    expect(letras(sin)).toBe('abd');
    expect(hallazgos(sin)).toEqual(['otra d', 'otra d', 'otra d', 'otra d', 'no-esta']);
  });

  it('el lugar de la que se fue se vuelve a usar con otra generación', () => {
    const mundo = hacer(llena, quitarLa(2), anadir);
    expect(mundo.tabla[2]).toEqual({ posicion: 3, generacion: 1 });
    expect(letras(mundo)).toBe('abde');
    expect(hallazgos(mundo).at(-1)).toBe('no-esta');
  });

  it.each([-1, 4, 1.5])('en la casilla %s no hay nadie', (posicion) => {
    expect(quitar(llena, posicion)).toEqual({ mundo: llena, sucesos: [{ tipo: 'no-hay-nadie', posicion }] });
  });
});

describe('ordenar', () => {
  it('le da la vuelta a la caja, y la casilla 2 pasa a ser de otra', () => {
    const vuelta = hacer(llena, ordenar);
    expect(letras(vuelta)).toBe('dcba');
    expect(hallazgos(vuelta)).toEqual(['otra b', 'otra b', 'otra b', 'otra b', 'bien c']);
    expect(hacer(vuelta, ordenar)).toEqual(llena);
  });

  it('dice cuáles han cambiado de casilla, y la del medio no lo hace', () => {
    expect(ordenar(empezar('abc', 4)).sucesos[0]).toEqual({ tipo: 'se-ordena', movidas: ['a', 'c'] });
  });

  it('con una sola no hay nada que ordenar', () => {
    const sola = empezar('c', 4);
    expect(ordenar(sola)).toEqual({ mundo: sola, sucesos: [{ tipo: 'no-hay-orden' }] });
  });
});

describe('pedir otra caja', () => {
  it('de un hueco más grande coge lo que necesita, y el resto sigue libre', () => {
    const mundo = hacer(empezar('abcdefgh', 8), anadir, pedirOtra);
    expect(mundo.bloques.map(({ id, base, casillas, duena }) => [id, base, casillas.length, duena])).toEqual([
      [3, 0x1000, 4, 'otra'],
      [4, 0x1020, 4, null],
      [2, 0x1040, 16, 'caja'],
    ]);
  });

  it('después de la mudanza se queda con el sitio que ha quedado libre', () => {
    const mundo = hacer(llena, anadir, pedirOtra);
    expect(mundo.bloques.map(({ base, duena }) => [base, duena])).toEqual([
      [0x1000, 'otra'],
      [0x1020, 'caja'],
    ]);
    expect(hallazgos(mundo)).toEqual(['ajena Y', 'sin-permiso Y', 'sin-permiso Y', 'bien c', 'bien c']);
  });

  it('si no hay hueco, va detrás', () => {
    const mundo = hacer(llena, pedirOtra);
    expect(mundo.bloques.map(({ base, duena }) => [base, duena])).toEqual([
      [0x1000, 'caja'],
      [0x1020, 'otra'],
    ]);
    expect(hallazgos(mundo)).toEqual(Array.from({ length: 5 }, () => 'bien c'));
    expect(pedirOtra(mundo)).toEqual({ mundo, sucesos: [{ tipo: 'ya-hay-otra' }] });
  });
});
