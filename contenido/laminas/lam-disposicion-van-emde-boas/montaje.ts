/**
 * El árbol, al fondo, y delante los tres arrays en los que se guarda. Cada nodo es una ficha con su número, y las de los
 * arrays son copias que salen de él. Al cortar, la mitad de arriba se levanta y las cuatro de abajo se quedan en la mesa.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const PISOS = 4;
const NODOS = Array.from({ length: 2 ** PISOS - 1 }, (_, i) => i + 1);
const pisoDe = (nodo: number): number => Math.floor(Math.log2(nodo));

/** Se corta por la mitad de la altura, se guarda el trozo de arriba y después, uno a uno, los de abajo. */
function vanEmdeBoas(raiz: number, pisos: number): readonly number[] {
  if (pisos === 1) return [raiz];
  const arriba = Math.floor(pisos / 2);
  const cuantos = 2 ** arriba;
  return [
    ...vanEmdeBoas(raiz, arriba),
    ...Array.from({ length: cuantos }, (_, i) => vanEmdeBoas(raiz * cuantos + i, pisos - arriba)).flat(),
  ];
}
const porClaves = (nodo: number): readonly number[] =>
  nodo > NODOS.length ? [] : [...porClaves(2 * nodo), nodo, ...porClaves(2 * nodo + 1)];

const ORDENES = { pisos: NODOS, emde: vanEmdeBoas(1, PISOS), claves: porClaves(1) } as const;
type Orden = keyof typeof ORDENES;
const NOMBRES: Readonly<Record<Orden, string>> = {
  pisos: 'por pisos',
  emde: 'Emde Boas',
  claves: 'por claves',
};
/** Lo que cabe en un bloque. */
const BLOQUE = 4;
const CAMINO: readonly number[] = [1, 3, 6, 13];

type Encendido = 'arbol/arriba' | 'arbol/abajo' | 'arbol/camino' | 'bloque' | Orden;
export interface Estado {
  /** Con el árbol cortado, la mitad de arriba está levantada. */
  readonly cortado: boolean;
  /** Los arrays en los que ya están las copias. En los demás no hay nada todavía. */
  readonly guardados: readonly Orden[];
  /** Si se está buscando el 13. */
  readonly busca: boolean;
  readonly enciende: Encendido | null;
}

const TODOS: readonly Orden[] = ['pisos', 'emde', 'claves'];
export const REPOSO: Estado = { cortado: false, guardados: TODOS, busca: false, enciende: null };

const buscando = (enciende: Encendido): Estado => ({ ...REPOSO, busca: true, enciende });
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'cortar-y-guardar': [
    { cortado: true, guardados: ['pisos', 'claves'], busca: false, enciende: 'arbol/arriba' },
    { cortado: true, guardados: ['pisos', 'claves'], busca: false, enciende: 'arbol/abajo' },
    { cortado: true, guardados: TODOS, busca: false, enciende: 'emde' },
    { cortado: true, guardados: TODOS, busca: false, enciende: 'bloque' },
  ],
  'buscar-el-trece': [buscando('arbol/camino'), buscando('pisos'), buscando('emde'), buscando('claves')],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const FILAS = [-13.4, -10.2, -5.6, -2.4] as const;
/** Lo que hay de una fila a la siguiente. Cada una está un escalón más arriba que la de delante, y así ninguna tapa. */
const FONDO = 4.4;
const ESCALON = 0.9;
const Z: Readonly<Record<Orden, number>> = { pisos: 1.6, emde: 1.6 + FONDO, claves: 1.6 + 2 * FONDO };
const Y: Readonly<Record<Orden, number>> = { pisos: 2 * ESCALON, emde: ESCALON, claves: 0 };
const TARIMA = 3 * ESCALON;
const LADO = 1.95;
const HUECO = 0.7;

/** El centro de una casilla: entre bloque y bloque queda un hueco. */
const enCasilla = (i: number): number =>
  (i - (NODOS.length - 1) / 2) * (LADO + 0.1) + (Math.floor(i / BLOQUE) - 1.5) * HUECO;
/** Lo que se levanta la mitad de arriba al cortar. */
const ALZA = 1.8;

function enElArbol(nodo: number, cortado: boolean): V3 {
  const piso = pisoDe(nodo);
  const enSuPiso = 2 ** piso;
  const x = ((nodo - enSuPiso + 0.5) / enSuPiso - 0.5) * 30.4;
  return [x, TARIMA + SUELO + (cortado && piso < 2 ? ALZA : 0), FILAS[piso] ?? 0];
}

/** Los cinco trozos en los que queda el árbol: el de arriba, y uno por cada nodo del tercer piso. */
const TROZOS: readonly (readonly number[])[] = [[1, 2, 3], ...[4, 5, 6, 7].map((n) => [n, 2 * n, 2 * n + 1])];
const piezaDelTrozo = (trozo: number): string =>
  trozo === 0 ? 'arbol/arriba' : trozo === 3 ? 'arbol/abajo' : 'arbol';

function arbol({ cortado, busca, enciende }: Estado): readonly Solido[] {
  const separa: Mas = { aparte: [0, 1.2, 0], turno: 0.4 };
  return [
    ...TROZOS.flatMap((suyos, trozo): readonly Solido[] => {
      const pieza = piezaDelTrozo(trozo);
      const luz =
        (enciende === 'arbol/arriba' && trozo === 0) || (enciende === 'arbol/abajo' && trozo > 0) ? 1 : 0;
      const fichas = suyos.map((nodo): Solido => {
        const delCamino = CAMINO.includes(nodo);
        return {
          id: `nodo-${String(nodo)}`,
          pieza: delCamino && nodo !== 1 && nodo !== 3 ? 'arbol/camino' : pieza,
          forma: 'cilindro',
          en: enElArbol(nodo, cortado),
          mide: [2.3, 0.7, 2.3],
          material: 'papel',
          luz: Math.max(luz * 0.7, busca && delCamino ? 1 : 0),
          impresos: [letra(String(nodo), pisoDe(nodo) < 2 ? 1.8 : 1.65)],
          ...separa,
        };
      });
      return [
        bandeja(`trozo-${String(trozo)}`, pieza, fichas, { margen: 0.35, grosor: SUELO }, { luz, ...separa }),
        ...fichas,
      ];
    }),
    // De cada nodo a sus dos hijos. Las que cruzan el corte se estiran.
    ...NODOS.filter((nodo) => nodo > 1).map((nodo): Solido => {
      const padre = Math.floor(nodo / 2);
      const [x0, y0, z0] = enElArbol(padre, cortado);
      const [x1, y1, z1] = enElArbol(nodo, cortado);
      const va = CAMINO.includes(nodo);
      return {
        id: `rama-${String(nodo)}`,
        pieza: va ? 'arbol/camino' : 'arbol',
        forma: 'hilo',
        en: [x0 + Math.sign(x1 - x0) * 0.7, y0 + 0.35, z0 + 0.95],
        hasta: [x1, y1 + 0.35, z1 - 1.15],
        radio: va ? 0.17 : 0.1,
        arco: 0,
        material: va ? 'oro' : 'cobre',
        luz: va && busca ? 1 : 0,
        ...separa,
      };
    }),
  ];
}

/** Los bloques de un array que toca la búsqueda del 13. */
const tocados = (orden: Orden): ReadonlySet<number> =>
  new Set(CAMINO.map((nodo) => Math.floor(ORDENES[orden].indexOf(nodo) / BLOQUE)));

function array(orden: Orden, { cortado, guardados, busca, enciende }: Estado): readonly Solido[] {
  const [y, z] = [Y[orden], Z[orden]];
  const luz = enciende === orden ? 1 : 0;
  const buscado = busca && enciende === orden;
  const bloques = Array.from({ length: 4 }, (_, b) => {
    const [desde, hasta] = [enCasilla(b * BLOQUE), enCasilla(b * BLOQUE + BLOQUE - 1)];
    const toca = busca && enciende === orden && tocados(orden).has(b);
    return caja(
      `bloque-${orden}-${String(b)}`,
      b === 2 && orden === 'emde' ? 'bloque' : orden,
      [(desde + hasta) / 2, y, z],
      [hasta - desde + LADO + 0.4, SUELO + (toca ? 0.7 : 0), LADO + 0.6],
      'carton',
      { luz: enciende === 'bloque' ? 1 : toca ? 0.8 : 0, tono: b % 2 === 0 ? 0 : -0.1 },
    );
  });
  const casillas = ORDENES[orden].map((nodo, i) => {
    const guardado = guardados.includes(orden);
    const alza = busca && enciende === orden && tocados(orden).has(Math.floor(i / BLOQUE)) ? 0.7 : 0;
    const [x, alto, zDelNodo] = enElArbol(nodo, cortado);
    return caja(
      `copia-${orden}-${String(nodo)}`,
      orden,
      // Lo que no se ha guardado sigue dentro de su nodo.
      guardado ? [enCasilla(i), y + SUELO + alza, z] : [x, alto + 0.1, zDelNodo],
      guardado ? [LADO, 0.6, LADO] : [1.2, 0.4, 1.2],
      'papel',
      {
        luz: guardado ? (buscado && CAMINO.includes(nodo) ? 1 : luz * (busca ? 0 : 0.6)) : 0,
        impresos: guardado ? [letra(String(nodo), 1.55)] : [],
        aparte: guardado ? [0, 0.8, 0] : [0, 0, 0],
        turno: 0,
      },
    );
  });
  return [
    ...bloques,
    ...casillas,
    // El nombre va en un atril, delante del primer bloque: al lado, la fila entera no se leería en un teléfono.
    caja(`nombre-${orden}`, orden, [enCasilla(1.5) + 0.35, y + 0.6, z + 2.1], [8.2, 0.25, 1.9], 'papel', {
      luz,
      giro: [35, 0, 0],
      impresos: [letra(NOMBRES[orden], 1.5, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

/** La grada: el árbol en lo alto y un escalón por cada array. */
const GRADA: readonly Solido[] = [
  caja('tarima', null, [0, 0, -7.6], [37, TARIMA, 14.2], 'carton', { tono: -0.4 }),
  ...(['pisos', 'emde'] as const).map((orden) =>
    caja(`escalon-${orden}`, null, [0, 0, Z[orden] + 0.85], [37, Y[orden], FONDO], 'carton', {
      tono: -0.4,
    }),
  ),
];

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...GRADA,
  ...arbol(estado),
  ...array('pisos', estado),
  ...array('emde', estado),
  ...array('claves', estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 48 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
