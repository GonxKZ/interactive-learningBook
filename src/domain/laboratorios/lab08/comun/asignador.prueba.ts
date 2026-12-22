import { describe, expect, it } from 'vitest';
import {
  CABEN_EN_RECIENTES,
  MONTON_NUEVO,
  liberar,
  listaDe,
  pedir,
  trozoDe,
  trozosEnUso,
  direccionEnElMonton,
  normalizarPrincipio,
  posicionEnElMonton,
} from './asignador.ts';
import type { Monton } from './asignador.ts';

const NODO = 48;
const PASO = trozoDe(NODO);
/** Las posiciones en nodos de 48 bytes desde el primero, que se leen mejor que en bytes. */
const enNodos = (posicion: number): number => (posicion - MONTON_NUEVO.cima) / PASO;
const nodo = (lugar: number): number => MONTON_NUEVO.cima + lugar * PASO;

function pedirVarios(
  monton: Monton,
  tamanos: readonly number[],
): { monton: Monton; posiciones: readonly number[] } {
  const posiciones: number[] = [];
  let actual = monton;
  for (const bytes of tamanos) {
    const entrega = pedir(actual, bytes);
    posiciones.push(entrega.posicion);
    actual = entrega.monton;
  }
  return { monton: actual, posiciones };
}

const nodos = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, () => NODO);
const hasta = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, orden) => orden);
const liberarNodos = (monton: Monton, lugares: readonly number[]): Monton =>
  lugares.map(nodo).reduce(liberar, monton);

/** Un montón de nodos seguidos con los dieciséis primeros ya en la caché del hilo, que queda llena. */
const conRecientesLlenos = (cuantos: number): Monton =>
  liberarNodos(pedirVarios(MONTON_NUEVO, nodos(cuantos)).monton, hasta(16));

describe('lo que ocupa un trozo en el montón', () => {
  it('lleva 8 bytes de cabecera, se redondea a 16 y nunca baja de 32', () => {
    expect([0, 1, 24, 25, 40, 48, 100, 104].map(trozoDe)).toEqual([32, 32, 32, 48, 48, 64, 112, 112]);
  });
});

describe('las listas de trozos libres', () => {
  it('van de 16 en 16 bytes hasta 1.024 y después cada vez más anchas', () => {
    // Las fronteras de `largebin_index_64` en malloc.c.
    expect([64, 1008, 1024, 1087, 1088, 3072, 3136, 3583, 3584].map(listaDe)).toEqual([
      4, 63, 64, 64, 65, 96, 97, 97, 98,
    ]);
    expect([10_752, 11_264, 12_288, 40_960, 45_056, 65_536, 131_072, 163_840].map(listaDe)).toEqual([
      112, 112, 113, 120, 120, 121, 123, 124,
    ]);
    expect([262_144, 786_431, 786_432].map(listaDe)).toEqual([125, 126, 126]);
  });
});

describe('pedir y liberar', () => {
  it('recién estrenado, pone los trozos uno detrás de otro', () => {
    const { monton, posiciones } = pedirVarios(MONTON_NUEVO, [48, 24, 100]);
    expect(posiciones).toEqual([16, 80, 112]);
    expect(monton.cima).toBe(224);
    expect(trozosEnUso(monton)).toEqual({ 16: 64, 80: 32, 112: 112 });
  });

  it('los últimos dieciséis liberados vuelven del revés, y los demás del derecho', () => {
    // Lo mismo que hace el malloc de la máquina al liberar cuarenta nodos en orden y volver a pedirlos.
    const vacio = liberarNodos(pedirVarios(MONTON_NUEVO, nodos(41)).monton, hasta(40));
    expect(vacio.recientes[PASO]).toHaveLength(CABEN_EN_RECIENTES);
    expect(pedirVarios(vacio, nodos(42)).posiciones.map(enNodos)).toEqual([
      ...hasta(16).toReversed(),
      ...hasta(40).slice(16),
      41,
      42,
    ]);
  });

  it('la caché del hilo es de cada tamaño: un nodo liberado no sirve para otro más pequeño', () => {
    const { monton } = pedirVarios(MONTON_NUEVO, [48, 24]);
    const libre = liberar(monton, 16);
    expect(pedir(libre, 24).posicion).toBe(112);
    expect(pedir(libre, 48).posicion).toBe(16);
  });

  it('lo que se libera pegado a la cima vuelve a ser cima, con lo que tenga libre delante', () => {
    const conHueco = liberarNodos(conRecientesLlenos(20), [18]);
    expect(conHueco.libres).toEqual({ [nodo(18)]: PASO });
    expect(liberar(conHueco, nodo(19))).toMatchObject({ cima: nodo(18), libres: {}, porOrdenar: [] });
  });

  it('dos huecos separados se juntan al liberar el nodo de en medio', () => {
    const separados = liberarNodos(conRecientesLlenos(24), [17, 19]);
    expect(separados.libres).toEqual({ [nodo(17)]: PASO, [nodo(19)]: PASO });
    expect(liberar(separados, nodo(18)).libres).toEqual({ [nodo(17)]: 3 * PASO });
  });

  it('un hueco justo sale antes que cortar otro, y sus iguales pasan a la caché del hilo', () => {
    const conHuecos = liberarNodos(conRecientesLlenos(30), [17, 19, 21, 23]);
    const { monton, posiciones } = pedirVarios(conHuecos, nodos(17));
    expect(posiciones.map(enNodos).at(-1)).toBe(17);
    expect(monton.recientes[PASO]?.map(enNodos)).toEqual([19, 21, 23]);
    expect(monton.libres).toEqual({});
  });

  it('entre dos trozos corta el más pequeño que sirva', () => {
    const conHuecos = liberarNodos(conRecientesLlenos(40), [17, 18, 19, 20, 25, 26]);
    expect(pedirVarios(conHuecos, nodos(18)).posiciones.slice(16).map(enNodos)).toEqual([25, 26]);
  });

  it('si lo que sobra no da para otro trozo, lo entrega entero', () => {
    // Se libera un trozo de 1.056 bytes, que no cabe en la caché del hilo, y se piden 1.040.
    const { monton } = pedirVarios(MONTON_NUEVO, [1048, 24]);
    const { monton: despues, posicion } = pedir(liberar(monton, 16), 1032);
    expect(posicion).toBe(16);
    expect(trozosEnUso(despues)).toMatchObject({ 16: 1056 });
    expect(despues.libres).toEqual({});
  });

  it('liberar lo que nadie ha pedido no hace nada', () => {
    const { monton } = pedirVarios(MONTON_NUEVO, [48]);
    expect(liberar(monton, 32)).toBe(monton);
    const libre = liberar(monton, 16);
    expect(liberar(libre, 16)).toBe(libre);
  });
});

describe('dónde cae el montón', () => {
  it('lo primero que da `malloc` empieza a 0, 16, 32 o 48 bytes del principio de una línea', () => {
    expect([-5, 0, 15, 16, 31, 40, 63, 1000].map(normalizarPrincipio)).toEqual([0, 0, 0, 16, 16, 32, 48, 48]);
    const { posicion } = pedir(MONTON_NUEVO, 40);
    expect([0, 16, 32, 48].map((principio) => direccionEnElMonton(principio, posicion) % 64)).toEqual([
      0, 16, 32, 48,
    ]);
    expect(posicionEnElMonton(32, direccionEnElMonton(32, 176))).toBe(176);
  });
});
