/**
 * El árbol de la lámina, contra lo que imprimen los programas del capítulo y lo que hace CPython con las mismas palabras. Y
 * el dibujo, leído como lo leería una persona: los bits levantados, los hilos hasta donde llegan y lo escrito en las fichas.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  busca,
  crc32,
  esFila,
  esNodo,
  esPareja,
  gruposDe,
  nodosDe,
  pone,
  quita,
  ramaDe,
  unosDe,
  VACIO,
} from '#contenido/laminas/lam-hamt/arbol.ts';
import type { Fila, HashDe, Hueco, Nodo, Pareja } from '#contenido/laminas/lam-hamt/arbol.ts';
import lamina from '#contenido/laminas/lam-hamt/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-hamt/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-hamt/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-hamt/relatos.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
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

/* ---- El dibujo, leído ---- */

const solidosDe = (estado: Estado): readonly Solido[] => montaje(estado).solidos;
const textoDe = ({ impresos = [] }: Solido): string => impresos.map(({ texto }) => texto).join(' ');
const elSolido = (estado: Estado, id: string): Solido => {
  const suyo = solidosDe(estado).find((uno) => uno.id === id);
  if (suyo === undefined) throw new RangeError(`No está «${id}»`);
  return suyo;
};
const hay = (estado: Estado, id: string): boolean => solidosDe(estado).some((uno) => uno.id === id);
const encendidos = (estado: Estado): readonly string[] =>
  solidosDe(estado).flatMap(({ id, luz = 0 }) => (luz === 1 ? [id] : []));
/** Los que se llaman igual menos en un número, por ese número. */
const numerados = (estado: Estado, antes: string, detras = ''): ReadonlyMap<number, Solido> =>
  new Map(
    solidosDe(estado).flatMap((uno) => {
      const suyo = new RegExp(`^${antes}(\\d+)${detras}$`, 'u').exec(uno.id)?.[1];
      return suyo === undefined ? [] : [[Number(suyo), uno] as const];
    }),
  );
const alto = (uno: Solido): number => ('mide' in uno ? uno.mide[1] : 0);
/** Los bits que sobresalen de una fila de ellos. */
const levantados = (bits: ReadonlyMap<number, Solido>): readonly number[] =>
  [...bits].flatMap(([cual, uno]) => (alto(uno) > 0.3 ? [cual] : [])).toSorted((a, b) => a - b);

/** Lo que le falta a un punto para tocar una caja echada en cuesta. */
function lejosDe([x, y, z]: V3, uno: Solido): number {
  if (uno.forma !== 'caja') return Infinity;
  const giro = ((uno.giro?.[0] ?? 0) * Math.PI) / 180;
  const [dx, dy, dz] = [x - uno.en[0], y - uno.en[1], z - uno.en[2]];
  const [ancho, grueso, largo] = uno.mide;
  const sale = dy * Math.cos(giro) + dz * Math.sin(giro);
  const baja = dz * Math.cos(giro) - dy * Math.sin(giro);
  return Math.hypot(
    Math.max(0, Math.abs(dx) - ancho / 2),
    Math.max(0, -sale, sale - grueso),
    Math.max(0, Math.abs(baja) - largo / 2),
  );
}
const CERCA = 0.45;
const elMasCercano = (punto: V3, entre: readonly Solido[]): Solido => {
  const [primero] = entre.toSorted((a, b) => lejosDe(punto, a) - lejosDe(punto, b));
  if (primero === undefined) throw new RangeError('No hay entre qué elegir');
  expect(lejosDe(punto, primero), `la punta que llega a ${primero.id}`).toBeLessThan(CERCA);
  return primero;
};
/** Dónde acaba el hilo que sale de algo. */
const puntaDe = (estado: Estado, id: string): V3 => {
  const punta = elSolido(estado, `${id}/hilo/punta`);
  return [punta.en[0], punta.en[1] + alto(punta) / 2, punta.en[2]];
};

/** Lo escrito en una ficha. De las que van en peine solo se escribe una, y las demás se conocen por su nombre. */
function parejaDe(estado: Estado, ficha: Solido): Pareja {
  const [, clave = '', vale = ''] = /^pareja\/(.+)\/(\d+)\/(?:clave|valor)$/u.exec(ficha.id) ?? [];
  if (/^\d/u.test(clave)) return { clave, vale: Number(vale) };
  return {
    clave: textoDe(elSolido(estado, `pareja/${clave}/${vale}/clave`)),
    vale: Number(textoDe(elSolido(estado, `pareja/${clave}/${vale}/valor`))),
  };
}
const deUnaPareja = ({ id }: Solido): boolean => id.startsWith('pareja/');
/** El árbol que se ve empezando por una tabla y siguiendo los hilos. */
function leido(estado: Estado, sitio: string): Nodo {
  const mapa = levantados(numerados(estado, `${sitio}/bit/`)).reduce((suma, bit) => suma + 2 ** bit, 0);
  const huecos = [...numerados(estado, `${sitio}/hueco/`)].toSorted(([a], [b]) => a - b);
  const tablas = ['hijo/tabla', 'nieto/tabla', 'iguales/tabla'];
  const llegadas = solidosDe(estado).filter((uno) => deUnaPareja(uno) || tablas.includes(uno.id));
  return {
    mapa,
    huecos: huecos.map(([cual], i): Hueco => {
      expect(cual, `los huecos de ${sitio} van seguidos`).toBe(i);
      const llega = elMasCercano(puntaDe(estado, `${sitio}/hueco/${String(cual)}`), llegadas);
      if (llega.id === 'iguales/tabla' || llega.pieza === 'iguales') return filaDe(estado);
      if (deUnaPareja(llega)) return parejaDe(estado, llega);
      return leido(estado, llega.id.split('/')[0] ?? '');
    }),
  };
}
function filaDe(estado: Estado): Fila {
  const suyas = solidosDe(estado)
    .filter(({ id, pieza }) => pieza === 'iguales' && id.endsWith('/clave'))
    .toSorted((a, b) => a.en[0] - b.en[0])
    .map((uno) => parejaDe(estado, uno));
  const [primera, ...demas] = suyas;
  if (primera === undefined) throw new RangeError('La fila está vacía');
  return { iguales: [primera, ...demas] };
}
/** El de los treinta y dos huecos. Cada rama lleva a un nodo, y el nodo, a la pareja que tiene debajo. */
function completoLeido(estado: Estado): Nodo {
  const ramas = levantados(numerados(estado, 'completo/hueco/'));
  const fichas = solidosDe(estado).filter(deUnaPareja);
  return {
    mapa: ramas.reduce((suma, bit) => suma + 2 ** bit, 0),
    huecos: ramas.map((rama) => {
      const nodo = elSolido(estado, `completo/nodo/${String(rama)}`);
      expect(lejosDe(puntaDe(estado, nodo.id), nodo)).toBeLessThan(CERCA);
      expect(nodo.en[0]).toBeCloseTo(elSolido(estado, `completo/hueco/${String(rama)}`).en[0]);
      const debajo = fichas.toSorted(
        (a, b) => Math.abs(derechaDe(a) - nodo.en[0] - 0.3) - Math.abs(derechaDe(b) - nodo.en[0] - 0.3),
      )[0];
      if (debajo === undefined) throw new RangeError('No hay ninguna pareja');
      return parejaDe(estado, debajo);
    }),
  };
}
const derechaDe = (uno: Solido): number => uno.en[0] + ('mide' in uno ? uno.mide[0] / 2 : 0);

/* ---- Los pasos ---- */

const pasosDe = (id: string): readonly Estado[] =>
  lamina.recorridos
    .filter((uno) => uno.id === id)
    .flatMap(({ pasos }) => pasos.map((_, i) => estadoDelPaso(id, i)));
const elPaso = (id: string, cual: number): Estado => {
  const estado = pasosDe(id).at(cual < 0 ? cual : cual - 1);
  if (estado === undefined) throw new RangeError(`«${id}» no tiene el paso ${String(cual)}`);
  return estado;
};
const siete: HashDe = () => 7;
const numeros = (hasta: number): Nodo =>
  Array.from({ length: hasta }, (_, n) => n).reduce(
    (nodo, n) => pone(nodo, { clave: String(n), vale: n }, Number),
    VACIO,
  );
const CINCO_POR_LA_SIETE = con(['cama', 'mesa', 'silla', 'lámpara', 'taza'], VACIO, siete);

interface Caso {
  readonly palabra: string;
  readonly antes: Nodo | null;
  readonly ahora: Nodo;
  readonly hashDe?: HashDe;
}
/** Lo que tiene que haber al acabar cada recorrido, hecho aquí con el árbol que ya se ha comparado con CPython. */
const CASOS: Readonly<Record<string, Caso>> = {
  'buscar-silla': { palabra: 'silla', antes: null, ahora: CINCO },
  'buscar-taza': { palabra: 'taza', antes: null, ahora: CINCO },
  'buscar-alfombra': { palabra: 'alfombra', antes: null, ahora: CINCO },
  'buscar-pantalla': { palabra: 'pantalla', antes: null, ahora: CINCO },
  'buscar-mancha': { palabra: 'mancha', antes: null, ahora: con(['mesa', 'taza', 'mancha']) },
  'meter-taza': { palabra: 'taza', antes: CUATRO, ahora: CINCO },
  'no-guardar-la-nueva': { palabra: 'taza', antes: CUATRO, ahora: CINCO },
  'meter-plato': { palabra: 'plato', antes: CUATRO, ahora: con(['plato'], CUATRO) },
  'cambiar-silla': { palabra: 'silla', antes: CUATRO, ahora: pone(CUATRO, { clave: 'silla', vale: 6 }) },
  'poner-lo-mismo': { palabra: 'taza', antes: CINCO, ahora: pone(CINCO, { clave: 'taza', vale: 4 }) },
  'quitar-taza': { palabra: 'taza', antes: CINCO, ahora: quita(CINCO, 'taza') },
  'arbol-vacio': { palabra: 'cama', antes: VACIO, ahora: con(['cama']) },
  'mismo-hash': { palabra: 'limosnador', antes: null, ahora: con(['descosido', 'limosnador']) },
  'el-mismo-para-todas': { palabra: 'taza', antes: null, ahora: CINCO_POR_LA_SIETE, hashDe: siete },
  'diecisiete-ramas': { palabra: '16', antes: numeros(16), ahora: numeros(17), hashDe: Number },
  'volver-a-quince': { palabra: '15', antes: null, ahora: numeros(15), hashDe: Number },
};
const TODOS = [
  { donde: 'en el papel', estado: REPOSO },
  ...Object.keys(CASOS).flatMap((id) =>
    pasosDe(id).map((estado, i) => ({ donde: `${id} ${String(i + 1)}`, estado })),
  ),
];

describe('el dibujo', () => {
  it('tiene un caso aquí por cada recorrido de la ficha', () => {
    expect(Object.keys(CASOS)).toEqual(lamina.recorridos.map(({ id }) => id));
  });

  it.each(TODOS)('$donde: la tira lleva los 32 bits del hash de la palabra', ({ donde, estado }) => {
    const { hashDe = crc32 } = CASOS[donde.split(' ')[0] ?? ''] ?? {};
    const palabra = textoDe(elSolido(estado, 'palabra'));
    const hash = hashDe(palabra);
    const suyos = gruposDe(hash).map((_, grupo) => {
      const bits = numerados(estado, `grupo/${String(grupo)}/bit/`);
      const vale = levantados(bits).reduce((suma, bit) => suma + 2 ** bit, 0);
      // El 0 de cada grupo es el de más a la derecha.
      const enOrden = [...bits].toSorted(([, a], [, b]) => b.en[0] - a.en[0]).map(([cual]) => cual);
      expect(enOrden).toEqual(enOrden.toSorted((a, b) => a - b));
      const cifras = [...bits].toReversed().map(([, uno]) => textoDe(uno));
      if (cifras.some(Boolean)) expect(parseInt(cifras.join(''), 2)).toBe(vale);
      return vale;
    });
    expect(suyos).toEqual(gruposDe(hash));
    const escritos = suyos.map((_, grupo) => textoDe(elSolido(estado, `grupo/${String(grupo)}/numero`)));
    const leidos = escritos.filter(Boolean);
    expect(leidos).toEqual(suyos.slice(0, leidos.length).map(String));
  });

  it.each(TODOS)('$donde: los números de las ramas van debajo de su bit', ({ estado }) => {
    for (const sitio of ['ahora', 'hijo', 'nieto']) {
      const escritos = numerados(estado, `${sitio}/bit/`, '/numero');
      const bits = numerados(estado, `${sitio}/bit/`);
      if (escritos.size > 0) expect([...escritos.keys()].toSorted((a, b) => a - b)).toEqual(levantados(bits));
      for (const [rama, uno] of escritos) {
        expect(textoDe(uno)).toBe(String(rama));
        expect(uno.en[0]).toBeCloseTo(bits.get(rama)?.en[0] ?? NaN);
        const tabla = elSolido(estado, `${sitio}/tabla`);
        expect(derechaDe(uno), `la ${String(rama)} no se sale de la tabla`).toBeLessThan(derechaDe(tabla));
      }
    }
  });

  it.each(TODOS)('$donde: los huecos van en el orden de los bits, con el 0 a la derecha', ({ estado }) => {
    for (const sitio of ['ahora', 'antes', 'hijo', 'nieto']) {
      const huecos = numerados(estado, `${sitio}/hueco/`);
      for (const [cual, uno] of huecos) if (textoDe(uno) !== '') expect(textoDe(uno)).toBe(String(cual));
      const deDerechaAIzquierda = [...huecos].toSorted(([, a], [, b]) => b.en[0] - a.en[0]);
      expect(deDerechaAIzquierda.map(([cual]) => cual)).toEqual([...huecos.keys()].map((_, i) => i));
    }
  });

  it('de las parejas que van apretadas se lee solo la última que hay', () => {
    const escritas = ['diecisiete-ramas', 'volver-a-quince'].map((id) =>
      pasosDe(id).map((estado) =>
        solidosDe(estado).flatMap((uno) =>
          uno.pieza === 'pareja' && uno.id.endsWith('/clave') ? [textoDe(uno)].filter(Boolean) : [],
        ),
      ),
    );
    expect(escritas).toEqual([
      [['15'], ['16']],
      [['16'], ['15'], ['14']],
    ]);
  });

  it.each(Object.entries(CASOS))('%s: acaba con el árbol que tiene que ser', (id, { palabra, ahora }) => {
    const ultimo = elPaso(id, -1);
    expect(textoDe(elSolido(ultimo, 'palabra'))).toBe(palabra);
    if (id === 'no-guardar-la-nueva') return;
    expect(ultimo.completa ? completoLeido(ultimo) : leido(ultimo, 'ahora')).toEqual(ahora);
  });

  it.each(Object.entries(CASOS).filter(([, { antes }]) => antes !== null))(
    '%s: la versión de antes se lee igual en todos los pasos en los que está',
    (id, { antes }) => {
      const suyos = pasosDe(id).filter((estado) => hay(estado, 'antes/nombre'));
      expect(suyos.length).toBeGreaterThan(0);
      for (const estado of suyos)
        expect(leido(estado, hay(estado, 'antes/tabla') ? 'antes' : 'ahora')).toEqual(antes);
    },
  );
});

describe('en verde va lo que se ha hecho para la versión nueva', () => {
  const verdes = (estado: Estado): readonly string[] =>
    solidosDe(estado).flatMap(({ id, material }) => (material === 'laca' ? [id] : []));
  const nodosEnVerde = (estado: Estado): number =>
    verdes(estado).filter((id) => id.endsWith('/tabla') || id.startsWith('completo/nodo/')).length;

  it.each<[string, number, string, readonly string[]]>([
    ['meter-taza', 3, 'se pone taza', ['taza']],
    ['meter-plato', 2, 'se pone plato', ['plato']],
    ['cambiar-silla', 2, 'silla pasa a valer 6', ['silla']],
    ['quitar-taza', 2, 'se quita taza', []],
  ])('%s hace los mismos nodos que CPython', (id, paso, dicho, parejas) => {
    const estado = elPaso(id, paso);
    expect(nodosEnVerde(estado)).toBe(DICHOS.get(dicho)?.nuevos);
    const suyas = verdes(estado).flatMap((uno) => /^pareja\/(.+)\/\d+\/clave$/u.exec(uno)?.[1] ?? []);
    expect(suyas).toEqual(parejas);
  });

  const deDiecisiete = [
    ...salidaDe(medido.pasos, 'diecisiete').matchAll(
      /(\d+)(?: ramas)?: la raíz es hamt_(array|bitmap)_node de (\d+) bytes\n +nodos nuevos: (\{.+\})/gu,
    ),
  ].map(([, ramas, clase, bytes, nuevos = '']) => ({
    ramas: Number(ramas),
    clase,
    bytes: Number(bytes),
    nuevos: [...nuevos.matchAll(/: (\d+)/gu)].reduce((suma, [, cuantos]) => suma + Number(cuantos), 0),
  }));

  it('con la rama diecisiete, la raíz es de las completas y cada pareja tiene su nodo', () => {
    const [, diecisiete] = deDiecisiete;
    expect(diecisiete).toEqual({ ramas: 17, clase: 'array', bytes: 296, nuevos: 18 });
    expect(nodosEnVerde(elPaso('diecisiete-ramas', 2))).toBe(18);
  });

  it('al quitar ramas, la clase de la raíz es la que dice CPython con cada número de ellas', () => {
    const suyas = pasosDe('volver-a-quince').map((estado) => ({
      ramas: estado.ahora.huecos.length,
      clase: hay(estado, 'ahora/tabla') ? 'bitmap' : 'array',
    }));
    expect(suyas).toEqual(deDiecisiete.slice(1).map(({ ramas, clase }) => ({ ramas, clase })));
    const [, conDieciseis] = pasosDe('volver-a-quince');
    expect(conDieciseis && completoLeido(conDieciseis)).toEqual(numeros(16));
  });

  it('si solo se busca, no hay nada nuevo', () => {
    for (const [id, { antes }] of Object.entries(CASOS))
      if (antes === null) for (const estado of pasosDe(id)) expect(verdes(estado)).toEqual([]);
  });
});

describe('al buscar', () => {
  const BUSQUEDAS = Object.entries(CASOS).filter(([id]) => id.startsWith('buscar-'));

  it.each(TODOS)('$donde: la regla abarca las ramas de la derecha, y sus unos dan el hueco', ({ estado }) => {
    for (const sitio of ['ahora', 'antes', 'hijo', 'nieto']) {
      if (!hay(estado, `${sitio}/mira`)) continue;
      const mira = elSolido(estado, `${sitio}/mira`);
      const bits = numerados(estado, `${sitio}/bit/`);
      const rama = [...bits].find(([, uno]) => Math.abs(uno.en[0] - mira.en[0]) < 0.01)?.[0] ?? NaN;
      if (!hay(estado, `${sitio}/regla`)) continue;
      const regla = elSolido(estado, `${sitio}/regla`);
      const mitad = 'mide' in regla ? regla.mide[0] / 2 : NaN;
      const debajo = [...bits].flatMap(([cual, uno]) =>
        Math.abs(uno.en[0] - regla.en[0]) < mitad ? [cual] : [],
      );
      expect(debajo.toSorted((a, b) => a - b)).toEqual(Array.from({ length: rama }, (_, i) => i));
      const unos = levantados(bits).filter((uno) => debajo.includes(uno)).length;
      const encendido = encendidos(estado).flatMap((id) => {
        const suyo = new RegExp(`^${sitio}/hueco/(\\d+)$`, 'u').exec(id)?.[1];
        return suyo === undefined ? [] : [Number(suyo)];
      });
      if (encendido.length > 0) expect(encendido).toEqual([unos]);
    }
  });

  it.each(BUSQUEDAS)('%s: se mira la rama que toca en cada nodo del camino', (id, { palabra, ahora }) => {
    const { camino } = busca(ahora, palabra);
    const miradas = new Map(
      pasosDe(id).flatMap(({ mira }) => (mira === null ? [] : [[mira.en, mira.rama] as const])),
    );
    expect([...miradas]).toEqual(camino.map(({ rama }, i) => [['ahora', 'hijo', 'nieto'][i], rama]));
    // Del hash solo están escritos los grupos que han hecho falta.
    const escritos = [...numerados(elPaso(id, -1), 'grupo/', '/numero').values()].map(textoDe);
    expect(escritos.filter(Boolean)).toEqual(camino.map(({ rama }) => String(rama)));
  });

  it.each([...BUSQUEDAS.map(([id]) => id), 'mismo-hash', 'el-mismo-para-todas'])(
    '%s: la palabra solo se pone al lado de las claves con las que se compara',
    (id) => {
      const { palabra, ahora, hashDe = crc32 } = CASOS[id] ?? { palabra: '', ahora: VACIO };
      const { comparadas } = busca(ahora, palabra, hashDe);
      const alLado = pasosDe(id).flatMap((estado) => {
        const suya = elSolido(estado, 'palabra');
        if (suya.pieza === 'hash') return [];
        // Las dos de la muestra de delante no son del árbol en el que se busca.
        const claves = solidosDe(estado).filter(
          (uno) => uno.id.endsWith('/clave') && (uno.pieza === 'pareja' || estado.ahora.huecos.some(esFila)),
        );
        const lejos = (uno: Solido): number =>
          Math.hypot(uno.en[0] - suya.en[0], uno.en[1] - suya.en[1], uno.en[2] - suya.en[2]);
        const [cerca] = claves.toSorted((a, b) => lejos(a) - lejos(b));
        expect(encendidos(estado)).toContain(cerca?.id);
        return [cerca === undefined ? '' : textoDe(cerca)];
      });
      // De la fila larga se ve la primera comparación y la última.
      const deLaFila = [comparadas[0], comparadas.at(-1)];
      expect(alLado).toEqual(id === 'el-mismo-para-todas' ? deLaFila : comparadas);
    },
  );

  it('con «silla» se enciende primero todo el hash y después solo lo que toca', () => {
    const [uno, dos, tres, cuatro, cinco] = pasosDe('buscar-silla').map(encendidos);
    expect(uno?.filter((id) => id.startsWith('grupo/')).length).toBe(32 + 7);
    expect(dos?.every((id) => id.startsWith('grupo/0/'))).toBe(true);
    expect(tres).toEqual(expect.arrayContaining(['grupo/0/numero', 'ahora/bit/10', 'ahora/bit/10/numero']));
    expect(tres?.filter((id) => /hueco|pareja/u.test(id))).toEqual([]);
    expect(cuatro?.filter((id) => /bit\/\d+$/u.test(id))).toEqual(['ahora/bit/2']);
    expect(cuatro).toContain('ahora/hueco/1');
    expect(cinco).toEqual(
      expect.arrayContaining(['palabra', 'pareja/silla/5/clave', 'pareja/silla/5/valor']),
    );
  });

  it('las dos del mismo hash llenan la tira igual, bit por bit', () => {
    const bits = (cual: number): readonly number[] =>
      solidosDe(elPaso('mismo-hash', cual)).flatMap((uno) =>
        /^grupo\/\d\/bit/u.test(uno.id) ? [alto(uno)] : [],
      );
    expect(bits(1)).toHaveLength(32);
    expect(bits(2)).toEqual(bits(1));
    expect(textoDe(elSolido(elPaso('mismo-hash', 1), 'palabra'))).toBe('descosido');
  });
});

describe('lo que se guarda y lo que se suelta', () => {
  const nodosY = (estado: Estado): readonly string[] =>
    solidosDe(estado).flatMap(({ id }) =>
      /^(?:ahora|antes|hijo|nieto)\/tabla$|^pareja\/(?!descosido|limosnador).+\/clave$/u.test(id) ? [id] : [],
    );

  it('a las parejas compartidas les llega un hilo de cada raíz', () => {
    const final = elPaso('meter-taza', 3);
    const suyas = (sitio: string): readonly string[] =>
      leido(final, sitio)
        .huecos.filter(esPareja)
        .map(({ clave }) => clave);
    expect(suyas('ahora')).toEqual(['cama', 'silla', 'lámpara']);
    expect(suyas('antes')).toEqual(['cama', 'silla', 'lámpara', 'mesa']);
    expect(leido(final, 'ahora').huecos.filter(esNodo)).toHaveLength(1);
  });

  it('al soltar la de antes se va lo que solo usaba ella', () => {
    const [, dos, tres] = pasosDe('quitar-taza');
    if (dos === undefined || tres === undefined) throw new RangeError('Faltan pasos');
    const sobran = nodosY(dos).filter((id) => !nodosY(tres).includes(id));
    expect(sobran.toSorted((a, b) => a.localeCompare(b))).toEqual([
      'antes/tabla',
      'hijo/tabla',
      'pareja/taza/4/clave',
    ]);
  });

  it('y si nadie guarda la nueva, se va todo lo que se había hecho para ella', () => {
    const [uno, dos] = pasosDe('no-guardar-la-nueva');
    if (uno === undefined || dos === undefined) throw new RangeError('Faltan pasos');
    const sobran = nodosY(uno).filter((id) => !nodosY(dos).includes(id));
    expect(sobran).toHaveLength(3);
    expect(leido(dos, 'antes')).toEqual(CUATRO);
    expect(hay(dos, 'ahora/nombre')).toBe(false);
  });

  it('poner lo que ya había deja una sola raíz con los dos nombres', () => {
    const final = elPaso('poner-lo-mismo', 2);
    expect(['ahora/nombre', 'antes/nombre'].map((id) => textoDe(elSolido(final, id)))).toEqual([
      'ahora',
      'antes',
    ]);
    expect(hay(final, 'antes/tabla')).toBe(false);
  });
});

/* ---- Lo que se dice ---- */

/** Un texto sin las marcas de los enlaces y con los números sin separar. */
const llano = (texto: string): string =>
  texto
    .replaceAll(/\{[^}]+\}/gu, '')
    .replaceAll(/\[([^\]]+)\]\([^)]+\)/gu, '$1')
    .replaceAll('\u202F', '');
const seDice = (pieza: string): string =>
  llano((RELATOS[pieza]?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join(' '));
const rama = (palabra: string, nivel = 0): string => String(ramaDe(crc32(palabra), nivel));

describe('los números de los textos', () => {
  const textos = lamina.recorridos.flatMap(({ id, pasos }) => pasos.map(({ texto }) => ({ id, texto })));

  it('donde se leen cinco cifras, dan lo que se dice', () => {
    const leidas = textos.flatMap(({ id, texto }) =>
      [...texto.matchAll(/([01]{5}), que es un (\d+)/gu)].map(([, bits = '', vale]) => ({ id, bits, vale })),
    );
    expect(leidas.map(({ id }) => id)).toEqual(['buscar-silla', 'buscar-taza', 'buscar-alfombra']);
    for (const { id, bits, vale } of leidas) {
      expect(String(parseInt(bits, 2))).toBe(vale);
      expect(vale).toBe(rama(CASOS[id]?.palabra ?? ''));
    }
    expect(rama('pantalla')).toBe(rama('silla'));
  });

  it('la ficha dice las ramas que son', () => {
    const queEs = (cual: string): string => lamina.piezas.find(({ id }) => id === cual)?.queEs ?? '';
    expect(queEs('primeros')).toContain(`El de «silla» es el ${rama('silla')}.`);
    expect(queEs('segundos')).toContain(`Para «silla» sería la ${rama('silla', 1)}.`);
    expect(lamina.piezas.find(({ id }) => id === 'hijo')?.porQue).toContain(
      `por la rama ${rama('mesa')} van`,
    );
    expect(rama('taza')).toBe(rama('mesa'));
  });

  it('del hash', () => {
    expect(seDice('hash')).toContain(
      `«silla» empieza por la rama ${rama('silla')}, «sella» por la ${rama('sella')} y «villa» por la ${rama('villa')}`,
    );
    expect(seDice('hash')).toContain(`«silla» da ${String(crc32('silla'))} en cualquier ordenador`);
    expect(seDice('hash')).toContain('son unas diecisiete comparaciones');
    expect(Math.ceil(Math.log2(100_000))).toBe(17);
  });

  it('de los niveles que salen con grupos de cuatro, de cinco y de seis bits', () => {
    const conGrupos = (bits: number) => {
      const niveles = Math.ceil(Math.log2(100_000) / bits);
      return { niveles, huecos: niveles * 2 ** bits };
    };
    expect([5, 4, 6].map(conGrupos)).toEqual([
      { niveles: 4, huecos: 128 },
      { niveles: 5, huecos: 80 },
      { niveles: 3, huecos: 192 },
    ]);
    expect(seDice('primeros')).toMatch(
      /cuatro niveles .+ 128 huecos\. .+ cinco niveles .+ 80 huecos, .+ tres niveles .+ 192 huecos/u,
    );
  });

  it('de lo fácil que es coincidir con siete palabras', () => {
    const distintas = (cuantas: number, entre: number): number =>
      Array.from({ length: cuantas }, (_, i) => (entre - i) / entre).reduce((va, una) => va * una, 1);
    expect(distintas(6, 32)).toBeGreaterThan(0.5);
    expect(distintas(7, 32)).toBeLessThan(0.5);
    expect(distintas(22, 365)).toBeGreaterThan(0.5);
    expect(distintas(23, 365)).toBeLessThan(0.5);
    expect(seDice('primeros')).toMatch(
      /clase de veintitrés personas .+ 365 días, y basta con siete palabras/u,
    );
  });

  it('de las búsquedas a las que les basta con cuatro grupos', () => {
    // Que ninguna de las otras 99 999 tenga iguales los veinte primeros bits.
    expect((1 - 2 ** -20) ** 99_999).toBeCloseTo(0.9, 1);
    expect(seDice('segundos')).toContain('con cuatro grupos basta en nueve de cada diez búsquedas');
  });

  it('de «mesa», «taza» y «mancha» en cada grupo', () => {
    expect(seDice('segundos')).toContain(
      `un ${rama('mesa')} en los de la derecha, y aquí la primera tiene un ${rama('mesa', 1)} y la segunda un ${rama('taza', 1)}`,
    );
    expect(seDice('segundos')).toContain(
      `por la ${rama('mancha')} y luego por la ${rama('mancha', 1)}, y en el tercer grupo una tiene un ${rama('mesa', 2)} y la otra un ${rama('mancha', 2)}`,
    );
    expect(seDice('segundos')).toContain(
      `una de cada ${String(32 ** 2)}, y los tres primeros, una de cada ${String(32 ** 3)}`,
    );
  });

  it('de los bytes, que son los de CPython', () => {
    const bytesDe = (que: string): readonly number[] =>
      (DICHOS.get(que)?.nodos ?? []).map((uno) => Number(/de (\d+) bytes/u.exec(uno)?.[1]));
    const [vacio = 0] = bytesDe('un árbol vacío');
    const [cuatro = 0] = bytesDe('cuatro palabras');
    const [conPlato = 0] = bytesDe('se pone plato');
    const [raiz = 0, abajo = 0] = bytesDe('se pone taza');
    expect(seDice('raiz')).toContain(`son ${String(vacio)} bytes.`);
    expect(seDice('raiz')).toContain(
      `cada uno añade ${String((cuatro - vacio) / 4)}. Con cuatro palabras son ${String(cuatro)}, y con «plato», ${String(conPlato)}.`,
    );
    expect(seDice('hijo')).toContain(`de ${String(abajo)} bytes`);
    expect(seDice('antes')).toContain(`suman ${String(raiz + abajo)} bytes`);
    expect(seDice('completo')).toMatch(/ocupa siempre 296 bytes\. .+ son 112, .+ ya ocupan 304\./u);
    const deRaiz = [...salidaDe(medido.pasos, 'diecisiete').matchAll(/_node de (\d+) bytes/gu)].map(
      ([, uno]) => uno,
    );
    expect(deRaiz).toEqual(['304', '296', '296', '288']);
  });

  it('del mapa y de lo que ahorra', () => {
    expect(seDice('mapa')).toContain(`el ${String(CINCO.mapa)}.`);
    const faltan = 32 - CINCO.huecos.length;
    expect(faltan).toBe(28);
    expect(seDice('mapa')).toContain(`serían ${String(faltan * 16)} bytes más`);
  });

  it('de las ramas de las que tienen el mismo hash', () => {
    const [primera, ...demas] = gruposDe(crc32('descosido')).map(String);
    expect(gruposDe(crc32('limosnador')).map(String)).toEqual([primera, ...demas]);
    expect(seDice('iguales')).toContain(
      `por la rama ${primera ?? ''}, la ${demas.slice(0, -1).join(', la ')} y la ${demas.at(-1) ?? ''}`,
    );
    expect(seDice('iguales')).toContain(`puede dar ${String(2 ** 32)} números`);
    expect((10_000 * 9999) / 2 / 1e6).toBeCloseTo(50, 1);
    expect(seDice('iguales')).toMatch(/recibir diez mil .+ casi 50 millones de comparaciones/u);
  });

  it('de lo que contesta CPython cuando se vuelve a poner lo mismo, o no se guarda', () => {
    const cambiar = salidaDe(medido.pasos, 'cambiar');
    expect(cambiar).toContain('con otra lista igual: False');
    expect(cambiar).toContain('sin guardar lo que devuelve, las palabras siguen siendo 4');
    expect(salidaDe(medido.pasos, 'diecisiete')).toContain('los dos árboles de 16 son iguales: True');
  });
});
