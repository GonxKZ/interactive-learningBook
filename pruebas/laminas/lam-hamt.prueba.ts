/** El árbol de la lámina, contra lo que imprimen los programas del capítulo y lo que hace CPython con las mismas palabras. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  busca,
  crc32,
  esFila,
  esNodo,
  esPareja,
  nodosDe,
  pone,
  quita,
  ramaDe,
  unosDe,
  VACIO,
} from '#contenido/laminas/lam-hamt/arbol.ts';
import type { Fila, HashDe, Nodo } from '#contenido/laminas/lam-hamt/arbol.ts';
import medido from '../../ejemplos/inmutabilidad/arbol-de-palabras/resultados.json';
import delCapitulo from '../../ejemplos/inmutabilidad/trie/resultados.json';

const con = (palabras: readonly string[], desde: Nodo = VACIO, hashDe?: HashDe): Nodo =>
  palabras.reduce((nodo, clave) => pone(nodo, { clave, vale: clave.length }, hashDe), desde);
const CUATRO = con(['cama', 'mesa', 'silla', 'lámpara']);
const CINCO = con(['taza'], CUATRO);
const salidaDe = (pasos: readonly { readonly id: string; readonly salida: string }[], cual: string): string =>
  pasos.find(({ id }) => id === cual)?.salida ?? '';

describe('las ramas', () => {
  const salida = salidaDe(delCapitulo.pasos, 'ejecutar');

  it('son las que imprime el programa del capítulo', () => {
    const renglones = [...salida.matchAll(/^(\p{L}+) +(\d+) +(\d+) +(\d+)$/gmu)];
    expect(renglones.map(([, palabra]) => palabra)).toEqual(['cama', 'mesa', 'silla', 'lámpara']);
    for (const [, palabra = '', ...suyas] of renglones)
      expect([0, 1, 2].map((nivel) => ramaDe(crc32(palabra), nivel))).toEqual(suyas.map(Number));
  });

  it('dejan en la raíz el mismo mapa', () => {
    const [, mapa, huecos] = /mapa de la raíz: ([01]{32}), con (\d+) huecos/u.exec(salida) ?? [];
    expect(CUATRO.mapa.toString(2).padStart(32, '0')).toBe(mapa);
    expect(CUATRO.huecos).toHaveLength(Number(huecos));
  });
});

/** Lo que dice CPython de un árbol: cuántos nodos se han hecho y, de cada uno, la clase, los bytes y lo que lleva. */
interface Dicho {
  readonly nuevos: number;
  readonly nodos: readonly string[];
}
const DICHOS: ReadonlyMap<string, Dicho> = new Map(
  [
    ...`${salidaDe(medido.pasos, 'cambiar')}${salidaDe(medido.pasos, 'buscar')}`.matchAll(
      /^(.+), nodos nuevos: (\d+)\n((?: {4}.+\n)+)/gmu,
    ),
  ].map(([, que = '', nuevos, suyos = '']) => [
    que,
    {
      nuevos: Number(nuevos),
      nodos: suyos
        .trimEnd()
        .split('\n')
        .map((uno) => uno.trim()),
    },
  ]),
);
/** Lo mismo, dicho por el árbol de la lámina. La cabecera de un nodo son 48 bytes, y cada pareja o nodo que lleva, 16. */
function como(uno: Nodo | Fila): string {
  const lleva = esFila(uno)
    ? uno.iguales.map(({ clave }) => clave)
    : uno.huecos.map((hueco) => (esPareja(hueco) ? hueco.clave : 'otro nodo'));
  const clase = esFila(uno) ? 'collision' : 'bitmap';
  return `hamt_${clase}_node de ${String(48 + 16 * lleva.length)} bytes: ${lleva.toReversed().join(', ')}`.trim();
}
const dice = (arbol: Nodo, antes: Nodo = VACIO): Dicho => {
  const ya = new Set(nodosDe(antes));
  return {
    nuevos: nodosDe(arbol).filter((uno) => !ya.has(uno)).length,
    nodos: nodosDe(arbol).map(como),
  };
};

describe('cada cambio hace los mismos nodos que en CPython', () => {
  it.each<[string, Nodo, Nodo?]>([
    ['un árbol vacío', VACIO],
    ['cuatro palabras', CUATRO],
    ['se pone taza', CINCO, CUATRO],
    ['se pone plato', con(['plato'], CUATRO), CUATRO],
    ['silla pasa a valer 6', pone(CUATRO, { clave: 'silla', vale: 6 }), CUATRO],
    ['se quita taza', quita(CINCO, 'taza'), CINCO],
    ['se pone mancha', con(['mancha'], CINCO), CINCO],
    ['dos con el mismo hash', con(['descosido', 'limosnador'])],
    ['si el hash diera siempre 7', con(['cama', 'mesa', 'silla', 'lámpara', 'taza'], VACIO, () => 7)],
  ])('%s', (que, arbol, antes) => {
    expect(dice(arbol, antes)).toEqual(DICHOS.get(que));
  });

  it('y si no cambia nada, devuelve el árbol que había', () => {
    expect(salidaDe(medido.pasos, 'cambiar')).toContain('con un 4 devuelve el mismo árbol: True');
    expect(pone(CINCO, { clave: 'taza', vale: 4 })).toBe(CINCO);
    expect(quita(CINCO, 'alfombra')).toBe(CINCO);
  });
});

describe('cada búsqueda compara las mismas claves que en CPython', () => {
  const buscadas = [
    ...salidaDe(medido.pasos, 'buscar').matchAll(/^(\p{L}+): (\d+|None), claves comparadas: (\d+)$/gmu),
  ].map(([, palabra = '', vale, veces]) => ({
    palabra,
    vale: vale === 'None' ? null : Number(vale),
    veces: Number(veces),
  }));
  const deUnaVez = buscadas.slice(0, 7);
  const ARBOL = con(['mancha', 'descosido', 'limosnador'], CINCO);

  it.each(deUnaVez)('«$palabra»', ({ palabra, vale, veces }) => {
    const { comparadas, vale: suyo } = busca(ARBOL, palabra);
    expect([suyo, comparadas.length]).toEqual([vale, veces]);
  });

  it('y si el hash diera siempre lo mismo, la última se compararía con todas', () => {
    const siete = (): number => 7;
    const arbol = con(['cama', 'mesa', 'silla', 'lámpara', 'taza'], VACIO, siete);
    const suyas = buscadas.slice(7);
    expect(suyas.map(({ veces }) => veces)).toEqual([1, 2, 3, 4, 5]);
    for (const { palabra, vale, veces } of suyas) {
      const { comparadas, vale: suyo } = busca(arbol, palabra, siete);
      expect([suyo, comparadas.length]).toEqual([vale, veces]);
    }
  });
});

describe('con cualquier puñado de palabras', () => {
  const palabras = fc.uniqueArray(
    fc.oneof(
      fc.stringMatching(/^[a-zñ]{1,6}$/u),
      fc.constantFrom('mesa', 'taza', 'mancha', 'descosido', 'limosnador'),
    ),
    { minLength: 1, maxLength: 40 },
  );
  const paresDe = (nodo: Nodo): number =>
    nodosDe(nodo).flatMap((uno) => (esFila(uno) ? uno.iguales : uno.huecos.filter(esPareja))).length;

  it('las encuentra todas, y a las que no están, no', () => {
    fc.assert(
      fc.property(palabras, fc.string(), (suyas, otra) => {
        const arbol = con(suyas);
        expect(paresDe(arbol)).toBe(suyas.length);
        for (const una of suyas) expect(busca(arbol, una).vale).toBe(una.length);
        if (!suyas.includes(otra)) expect(busca(arbol, otra).vale).toBeNull();
      }),
    );
  });

  it('cada nodo tiene un hueco por cada 1 de su mapa, y en una fila solo hay claves con el mismo hash', () => {
    fc.assert(
      fc.property(palabras, (suyas) => {
        for (const uno of nodosDe(con(suyas))) {
          if (esFila(uno)) expect(new Set(uno.iguales.map(({ clave }) => crc32(clave))).size).toBe(1);
          else expect(uno.huecos).toHaveLength(unosDe(uno.mapa).length);
        }
      }),
    );
  });

  it('una que comparte rama con dos del mismo hash baja con ellas hasta donde se separa', () => {
    const vecina = 'ab'.repeat(3);
    const hash = new Map([
      ['descosido', 0b00001_00010],
      ['limosnador', 0b00001_00010],
      [vecina, 0b00011_00010],
    ]);
    const arbol = con([...hash.keys()], VACIO, (clave) => hash.get(clave) ?? 0);
    expect(unosDe(arbol.mapa)).toEqual([2]);
    expect(nodosDe(arbol).map((uno) => (esFila(uno) ? 'fila' : unosDe(uno.mapa)))).toEqual([
      [2],
      [1, 3],
      'fila',
    ]);
  });

  it('quitar la última que se puso deja el árbol como estaba, y al de antes no le pasa nada', () => {
    fc.assert(
      fc.property(palabras, (todas) => {
        const [ultima = '', ...suyas] = todas.filter((una) => una !== 'descosido' && una !== 'limosnador');
        const antes = con(suyas);
        const copia = structuredClone(antes);
        const despues = con([ultima], antes);
        expect(quita(despues, ultima)).toEqual(antes);
        expect(antes).toEqual(copia);
      }),
    );
  });

  it('lo que cuelga de las ramas por las que no se pasa es lo mismo, sin copiar', () => {
    fc.assert(
      fc.property(palabras, ([nueva = '', ...suyas]) => {
        const antes = con(suyas);
        const despues = con([nueva], antes);
        const suya = ramaDe(crc32(nueva));
        for (const rama of unosDe(antes.mapa).filter((una) => una !== suya))
          expect(despues.huecos[unosDe(despues.mapa).indexOf(rama)]).toBe(
            antes.huecos[unosDe(antes.mapa).indexOf(rama)],
          );
      }),
    );
  });
});
