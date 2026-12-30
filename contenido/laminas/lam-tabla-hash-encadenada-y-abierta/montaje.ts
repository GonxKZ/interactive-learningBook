/**
 * Las mismas cuatro claves, guardadas dos veces. Al fondo, en nodos sueltos: para llegar a uno hay que leer una
 * dirección, ir a donde diga, leer otra… Delante, en un solo array en el que la casilla siguiente está al lado. En medio
 * va la clave que se busca, con las dos cuentas que dicen por dónde empezar.
 *
 * Un estado dice qué hay en las dos tablas y cuánto se ha leído de ellas. A dónde lleva cada dirección, por dónde pasa
 * una búsqueda y qué es para ella cada casilla se calcula con las reglas de los programas del capítulo.
 *
 * Todo lo que mide 8 bytes tiene el mismo ancho.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  bandeja,
  caja,
  conCamara,
  dePie,
  flecha,
  flechaConCodos,
  letra,
  pasosDe,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Las cuatro del dibujo, en el orden en que entran. */
const CLAVES = [17, 24, 29, 30] as const;
/** El valor de cada una es cualquiera. */
const VALORES: Readonly<Record<number, number>> = {
  ...{ 17: 52, 24: 90, 29: 36, 30: 75 },
  ...{ 10: 41, 11: 28, 13: 0, 18: 87, 35: 63, 44: 59 },
};

/** La casilla de una clave en la tabla con listas: el resto de la división, como en libstdc++. */
const cuboDe = (clave: number, cubos: number): number => clave % cubos;
const CUBOS = 5;
/** Las que pide libstdc++ cuando cinco se le quedan cortas. */
const MAS_CUBOS = 11;

/** Una clave de una casilla vacía entra la primera de todas, y si no, delante de las de la suya. */
const enlazar =
  (cubos: number) =>
  (lista: readonly number[], clave: number): readonly number[] => {
    const suya = lista.findIndex((otra) => cuboDe(otra, cubos) === cuboDe(clave, cubos));
    return lista.toSpliced(Math.max(suya, 0), 0, clave);
  };
const LISTA = CLAVES.reduce(enlazar(CUBOS), []);
/** Al crecer se recorre la lista vieja y se va enlazando la nueva. */
const LISTA_CRECIDA = LISTA.reduce(enlazar(MAS_CUBOS), []);

type Nodo = number | 'cabeza';
/** El que va delante del primero de una casilla, o nada si está vacía. */
function delanteDe(cubo: number, lista: readonly number[], cubos: number): Nodo | null {
  const primero = lista.findIndex((clave) => cuboDe(clave, cubos) === cubo);
  return primero < 0 ? null : (lista[primero - 1] ?? 'cabeza');
}
/** Los nodos por los que se pasa buscando una clave, hasta ella o hasta el primero que ya es de otra casilla. */
function porDonde(clave: number, lista: readonly number[], cubos: number): readonly Nodo[] {
  const cubo = cuboDe(clave, cubos);
  const delante = delanteDe(cubo, lista, cubos);
  if (delante === null) return [];
  const suyos = lista.slice(delante === 'cabeza' ? 0 : lista.indexOf(delante) + 1);
  const ultimo = suyos.findIndex((una) => una === clave || cuboDe(una, cubos) !== cubo);
  return [delante, ...suyos.slice(0, ultimo < 0 ? suyos.length : ultimo + 1)];
}

/** Lo que hay en una casilla de la tabla abierta. */
type Casilla = number | 'lápida' | null;
const CASILLAS = 8;
const POR_LINEA = 4;
/** Los tres bits de arriba de la multiplicación, con el impar de los programas del capítulo. */
const casillaDe = (clave: number): number =>
  Number(BigInt.asUintN(64, BigInt(clave) * 0xb7d35a1e9c46f02bn) >> 61n);
/** Sondeo lineal: la suya o la primera vacía que venga detrás. */
function entrar(casillas: readonly Casilla[], clave: number): readonly Casilla[] {
  const libre = casillas.findIndex((_, i) => casillas[(casillaDe(clave) + i) % CASILLAS] === null);
  if (libre < 0) throw new RangeError(`La ${String(clave)} no cabe`);
  return casillas.with((casillaDe(clave) + libre) % CASILLAS, clave);
}
const VACIA: readonly Casilla[] = Array.from({ length: CASILLAS }, () => null);
const ABIERTA = CLAVES.reduce(entrar, VACIA);
const enLugarDeLa17 = (que: Casilla): readonly Casilla[] => ABIERTA.map((una) => (una === 17 ? que : una));
const CON_LA_10 = entrar(ABIERTA, 10);
const SIETE = [35, 11].reduce(entrar, CON_LA_10);
const LLENA = entrar(SIETE, 18);
/** Cerrar el hueco deja la tabla como si la 17 no hubiera entrado nunca. */
const CERRADA = CLAVES.filter((clave) => clave !== 17).reduce(entrar, VACIA);

export interface Estado {
  /** La que se busca, se mete o se quita. */
  readonly clave: number;
  readonly en: 'las-dos' | 'listas' | 'abierta';
  /** Las claves de la tabla con listas, en el orden en que están enlazadas. */
  readonly lista: readonly number[];
  /** Las direcciones que hay en las casillas son las de esta lista: al quitar una clave se escriben antes. */
  readonly segun: readonly number[];
  /** Un nodo recién pedido, que ya lleva a otro y al que no lleva ninguno. */
  readonly suelto: { readonly clave: number; readonly siguiente: number } | null;
  /** La clave de un nodo que ya se ha liberado. */
  readonly liberado: number | null;
  /** Lecturas hechas en la tabla con listas: la casilla, el nodo de delante y los que se vayan comparando. */
  readonly lecturas: number;
  /** El array de once casillas: si se ha pedido, si ya se sabe a cuál va cada clave y si ya se ha dejado el de cinco. */
  readonly crece: 'va-a-crecer' | 'pedido' | 'repartido' | 'hecho' | null;
  readonly casillas: readonly Casilla[];
  /** Casillas miradas en la abierta. */
  readonly miradas: number;
  /** Una clave que se ha sacado de la abierta. */
  readonly fuera: number | null;
  /** Los valores que hay guardados, por su clave. */
  readonly valores: Readonly<Record<number, number>>;
  /** Solo se ve lo que la búsqueda ha leído ya. Lo demás está en blanco, porque el programa no sabe qué hay. */
  readonly aCiegas: boolean;
  /** Lo que se señala, por el nombre de sus sólidos. */
  readonly enciende: readonly string[];
}

export const REPOSO: Estado = {
  clave: 17,
  en: 'las-dos',
  lista: LISTA,
  segun: LISTA,
  suelto: null,
  liberado: null,
  lecturas: 3,
  crece: null,
  casillas: ABIERTA,
  miradas: 1,
  fuera: null,
  valores: VALORES,
  aCiegas: false,
  enciende: [],
};
const enListas = (clave: number, lecturas: number, enciende: string, mas: Partial<Estado> = {}): Estado => ({
  ...{ ...REPOSO, en: 'listas', miradas: 0, clave, lecturas, enciende: [enciende] },
  ...mas,
});
const enAbierta = (clave: number, miradas: number, enciende: string, mas: Partial<Estado> = {}): Estado => ({
  ...{ ...REPOSO, en: 'abierta', lecturas: 0, clave, miradas, enciende: [enciende] },
  ...mas,
});

const buscando = (estado: Estado): Estado => ({ ...estado, aCiegas: true });

const SIN_LA_30 = LISTA.filter((clave) => clave !== 30);
const [CON_LA_44, CON_LA_13] = [enlazar(CUBOS)(LISTA, 44), enlazar(CUBOS)(LISTA, 13)];
const CRECIDA = { lista: LISTA_CRECIDA, segun: LISTA_CRECIDA, crece: 'hecho' } as const;
const FUERA_LA_17 = { fuera: 17 } as const;

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'acierto-con-listas': [
    enListas(17, 0, 'cuenta'),
    enListas(17, 1, 'cubo-2'),
    enListas(17, 2, '24-siguiente'),
    enListas(17, 3, '17-clave'),
  ].map(buscando),
  'casilla-vacia-con-listas': [enListas(13, 0, 'cuenta'), enListas(13, 1, 'cubo-3')].map(buscando),
  'fallo-con-listas': [
    enListas(34, 0, 'cuenta'),
    enListas(34, 1, 'cubo-4'),
    enListas(34, 2, '30-siguiente'),
    enListas(34, 3, '29-clave'),
    enListas(34, 4, '24-clave'),
    enListas(34, 5, '17-clave'),
  ].map(buscando),
  'cambiar-un-valor': [
    enListas(17, 3, '17-valor'),
    enListas(17, 3, '17-valor', { valores: { ...VALORES, 17: 60 } }),
  ],
  'meter-con-listas': [
    enListas(44, 1, 'cubo-4'),
    enListas(44, 2, '44', { suelto: { clave: 44, siguiente: 29 } }),
    enListas(44, 3, '30-siguiente', { lista: CON_LA_44, segun: CON_LA_44 }),
  ],
  'estrenar-una-casilla': [
    enListas(13, 1, 'cubo-3'),
    enListas(13, 1, '13', { suelto: { clave: 13, siguiente: 30 } }),
    {
      ...enListas(13, 1, 'cubo-3', { lista: CON_LA_13, segun: CON_LA_13 }),
      enciende: ['cubo-0', 'cubo-3', 'cabeza'],
    },
  ],
  'quitar-con-listas': [
    enListas(30, 3, '30-clave'),
    enListas(30, 0, 'cubo-4', { segun: SIN_LA_30 }),
    enListas(30, 0, 'cabeza', { segun: SIN_LA_30, lista: SIN_LA_30, liberado: 30 }),
  ],
  'crecer-con-listas': [
    enListas(17, 0, 'array', { crece: 'va-a-crecer' }),
    enListas(17, 0, 'array-nuevo', { crece: 'pedido' }),
    enListas(17, 0, 'cuenta', { crece: 'repartido' }),
    { ...enListas(17, 0, '', CRECIDA), enciende: CLAVES.map(String) },
  ],
  'acierto-en-la-abierta': [
    enAbierta(24, 0, 'cuenta'),
    enAbierta(24, 1, 'casilla-1'),
    enAbierta(24, 2, 'casilla-2'),
  ].map(buscando),
  'fallo-en-la-abierta': [
    enAbierta(10, 0, 'cuenta'),
    enAbierta(10, 1, 'casilla-1'),
    enAbierta(10, 2, 'casilla-2'),
    enAbierta(10, 3, 'casilla-3'),
  ].map(buscando),
  'juntar-dos-tramos': [
    enAbierta(10, 3, 'casilla-3'),
    {
      ...enAbierta(10, 0, '', { casillas: CON_LA_10 }),
      enciende: ['casilla-1', 'casilla-2', 'casilla-3', 'casilla-4'],
    },
    enAbierta(35, 5, 'casilla-5', { casillas: CON_LA_10 }),
  ],
  'llenar-la-abierta': [
    enAbierta(18, 1, 'casilla-7', { casillas: SIETE }),
    enAbierta(18, 2, 'casilla-0', { casillas: LLENA }),
    enAbierta(42, 9, 'casilla-1', { casillas: LLENA }),
  ],
  'vaciar-sin-mas': [
    enAbierta(17, 1, 'casilla-1'),
    enAbierta(24, 1, 'casilla-1', { casillas: enLugarDeLa17(null), ...FUERA_LA_17 }),
    enAbierta(24, 1, 'casilla-1', { casillas: enLugarDeLa17(24), ...FUERA_LA_17 }),
  ],
  'dejar-una-lapida': [
    enAbierta(17, 1, 'casilla-1', { casillas: enLugarDeLa17('lápida'), ...FUERA_LA_17 }),
    enAbierta(24, 2, 'casilla-2', { casillas: enLugarDeLa17('lápida'), ...FUERA_LA_17 }),
    enAbierta(10, 3, 'casilla-3', { casillas: enLugarDeLa17('lápida') }),
    enAbierta(10, 1, 'casilla-1', { casillas: enLugarDeLa17(10) }),
  ],
  'borrar-en-la-abierta': [
    enAbierta(17, 1, 'casilla-1'),
    enAbierta(17, 2, 'casilla-2', { casillas: enLugarDeLa17(null), ...FUERA_LA_17 }),
    enAbierta(17, 0, 'linea-0', { casillas: CERRADA, ...FUERA_LA_17 }),
    enAbierta(24, 1, 'casilla-1', { casillas: CERRADA }),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Lo que miden 8 bytes. */
const W = 2.3;
const CELDA: V3 = [W - 0.1, 0.8, 2.3];
const SUELO = 0.4;
const Z = { atras: -13, delante: -8.4, nueva: -3.1, cuentas: -1.9, abierta: 4.2 } as const;
const IZQUIERDA = -18.9;

const LUZ = 1;
const luzDe = ({ enciende }: Estado, ...nombres: readonly string[]): number =>
  nombres.some((nombre) => enciende.includes(nombre)) ? LUZ : 0;
/** Una dirección que ya se ha leído se queda a media luz. */
const seguida = (si: boolean, luz: number): number => (si ? Math.max(0.3, luz) : luz);

const enCubo = (i: number): number => IZQUIERDA + 1.6 + (i + 0.5) * W;
/** Dónde está cada nodo. El asignador los deja donde quiere, así que no van en fila. */
const NODOS: Readonly<Record<number, readonly [x: number, z: number]>> = {
  30: [-6.4, Z.atras],
  29: [4.4, Z.atras - 0.7],
  24: [3.4, Z.delante],
  17: [14.6, Z.delante - 0.8],
  44: [-1.2, Z.atras - 4.6],
  13: [-9.5, Z.atras - 4.6],
};
const sitioDe = (clave: number): readonly [number, number] => NODOS[clave] ?? [0, 0];
const CABEZA: V3 = [enCubo(0), 0, Z.atras];
const ENCIMA = CELDA[1];

/** Por dónde sale la dirección que lleva un nodo, y por dónde llega a otro: a su primer campo, el del siguiente. */
const salida = (de: Nodo, haciaDelante: boolean): V3 => {
  if (de === 'cabeza') return [CABEZA[0] + 0.6, ENCIMA, CABEZA[2] - 0.4];
  const [x, z] = sitioDe(de);
  return [x - W, ENCIMA, z + (haciaDelante ? 0.6 : -0.5)];
};
function llegada(a: number, [desdeX, , desdeZ]: V3): V3 {
  const [x, z] = sitioDe(a);
  if (desdeX < x - 1.5 * W) return [x - 1.5 * W, ENCIMA, z - 0.6];
  return [x - W + (desdeZ > z ? -0.6 : 0), ENCIMA, z + (desdeZ > z + 2 ? 0.8 : -0.6)];
}

/** La dirección que lleva un nodo, o la cabeza, hasta el siguiente. */
function enlace(de: Nodo, a: number, pieza: string, luz: number, mas: Mas): readonly Solido[] {
  const [, z] = de === 'cabeza' ? [0, CABEZA[2]] : sitioDe(de);
  const desde = salida(de, sitioDe(a)[1] > z);
  const hasta = llegada(a, desde);
  const id = `${String(de)}-lleva`;
  const gruesa = { radio: luz > 0 ? 0.14 : 0.09 };
  // Con la tabla ya crecida, la cabeza lleva al nodo más lejano: va por el pasillo que hay entre las dos filas.
  if (de === 'cabeza' && a === 17)
    return flechaConCodos(
      id,
      pieza,
      [
        [CABEZA[0] + 0.7, ENCIMA, CABEZA[2] + 0.6],
        [CABEZA[0] + 1.8, 0.3, Z.atras + 2],
        [9.4, 0.3, Z.atras + 2],
        [hasta[0], ENCIMA, hasta[2]],
      ],
      gruesa,
      { ...mas, luz },
    );
  const arco = de === 'cabeza' ? (a === 30 ? 0.8 : 2.2) : a === 44 || de === 44 ? 0.5 : 1.3;
  return flecha(id, pieza, desde, hasta, { ...gruesa, arco }, { ...mas, luz });
}

/** Lo que ha leído ya una búsqueda en la tabla con listas: la casilla y, uno a uno, los nodos. */
const leidos = ({ clave, lista, lecturas }: Estado): readonly string[] =>
  [`cubo-${String(cuboDe(clave, CUBOS))}`, ...porDonde(clave, lista, CUBOS).map(String)].slice(0, lecturas);
const seSabe = (estado: Estado, que: string): boolean =>
  !estado.aCiegas || estado.en !== 'listas' || leidos(estado).includes(que);
/** Cómo se dibuja lo que todavía no ha llegado de la memoria: su sitio, en blanco. */
const SIN_LEER = ['oxido', { tono: -0.35 }] as const;

/** Un array de direcciones, con su bandeja y sus números. */
function array(
  nombre: 'cubo' | 'nuevo',
  z: number,
  lleva: readonly (Nodo | null)[],
  estado: Estado,
): readonly Solido[] {
  const mas = { aparte: [0, 0.8, 0], turno: 0.4 } as const;
  const suelo = nombre === 'cubo' ? 'array' : 'array-nuevo';
  const vacio = nombre === 'nuevo' && estado.crece !== 'hecho';
  const celdas = lleva.map((nodo, i) => {
    if (nombre === 'cubo' && !seSabe(estado, `cubo-${String(i)}`))
      return caja(`cubo-${String(i)}`, 'casillas', [enCubo(i), SUELO, z], CELDA, ...SIN_LEER);
    const llena = nodo !== null;
    const pieza = vacio ? 'casillas' : llena ? 'casillas/llena' : 'casillas/vacia';
    return caja(
      `${nombre}-${String(i)}`,
      pieza,
      [enCubo(i), SUELO, z],
      [CELDA[0], llena ? CELDA[1] : 0.2, CELDA[2]],
      llena ? 'cobre' : 'aluminio',
      { ...mas, luz: luzDe(estado, `${nombre}-${String(i)}`), tono: llena ? 0 : -0.3 },
    );
  });
  return [
    {
      ...bandeja(`suelo-del-${suelo}`, 'casillas', celdas, { margen: 0.3, grosor: SUELO }),
      luz: luzDe(estado, suelo),
    },
    ...celdas,
    ...celdas.map((_, i) =>
      caja(`${nombre}-${String(i)}/numero`, 'casillas', [enCubo(i), 0, z + 2.2], [1.7, 0.15, 1.6], 'papel', {
        ...mas,
        impresos: [letra(String(i), 1.4)],
        tono: -0.1,
      }),
    ),
  ];
}

/** Las direcciones que hay en las casillas. */
function llevan(
  nombre: 'cubo' | 'nuevo',
  lleva: readonly (Nodo | null)[],
  estado: Estado,
): readonly Solido[] {
  const { clave, en, lecturas } = estado;
  return lleva.flatMap((nodo, i): readonly Solido[] => {
    if (nodo === null || (nombre === 'cubo' && !seSabe(estado, `cubo-${String(i)}`))) return [];
    const suya = nombre === 'cubo' && i === cuboDe(clave, CUBOS) && en !== 'abierta' && lecturas > 0;
    const luz = seguida(suya, luzDe(estado, `${nombre}-${String(i)}`));
    const mas = { aparte: [0, 0.8, 0], turno: 0.4, luz } as const;
    const gruesa = { radio: luz > 0 ? 0.14 : 0.09 };
    const id = `${nombre}-${String(i)}-lleva`;
    if (nombre === 'cubo') {
      const desde: V3 = [enCubo(i), SUELO + ENCIMA, Z.delante - 0.3];
      if (nodo === 'cabeza') {
        const hasta: V3 = [CABEZA[0] + (i === 0 ? 0 : 0.8), ENCIMA, CABEZA[2] + 0.9];
        return flecha(id, 'casillas/llena', desde, hasta, { ...gruesa, arco: 0.8 }, mas);
      }
      const [x, z] = sitioDe(nodo);
      const deLado = x - 1.5 * W > enCubo(i);
      const hasta: V3 = deLado ? [x - 1.5 * W, ENCIMA, z + 0.5] : [x - W, ENCIMA, z + 0.9];
      return flecha(id, 'casillas/llena', desde, hasta, { ...gruesa, arco: deLado ? 1.6 : 0.8 }, mas);
    }
    return desdeElNuevo(id, enCubo(i), nodo, gruesa.radio, mas);
  });
}

/** Desde el array de once, cada una por un camino que no pasa por encima de ninguna letra. */
function desdeElNuevo(id: string, x: number, nodo: Nodo, radio: number, mas: Mas): readonly Solido[] {
  const desde: V3 = [x, SUELO + ENCIMA, Z.nueva - 0.4];
  if (nodo === 24)
    return flecha(id, 'casillas/llena', desde, [1.1, ENCIMA, Z.delante + 0.9], { radio, arco: 0.6 }, mas);
  if (nodo === 29)
    return flecha(
      id,
      'casillas/llena',
      [x - 0.4, desde[1], desde[2]],
      [2.2, ENCIMA, Z.atras + 0.2],
      { radio, arco: 1.6 },
      mas,
    );
  const pasillo = nodo === 'cabeza' ? Z.nueva - 3.4 : Z.nueva - 2.2;
  const porSuelo: readonly V3[] =
    nodo === 'cabeza'
      ? [
          [CABEZA[0], 0.4, pasillo],
          [CABEZA[0], ENCIMA, CABEZA[2] + 1],
        ]
      : [
          [8.1, 0.4, pasillo],
          [8.1, 0.4, sitioDe(nodo)[1] + 0.5],
          [sitioDe(nodo)[0] - 1.5 * W, ENCIMA, sitioDe(nodo)[1] + 0.5],
        ];
  return flechaConCodos(id, 'casillas/llena', [desde, [x, 0.4, pasillo], ...porSuelo], { radio }, mas);
}

/** Las casillas, la cabeza de la lista y las direcciones que guardan. */
function casillasConListas(estado: Estado): readonly Solido[] {
  const { lista, segun, crece } = estado;
  const mas = { aparte: [0, 0.8, 0], turno: 0.4 } as const;
  const deCinco = Array.from({ length: CUBOS }, (_, i) => delanteDe(i, segun, CUBOS));
  const deOnce = Array.from({ length: MAS_CUBOS }, (_, i) =>
    crece === 'hecho' ? delanteDe(i, segun, MAS_CUBOS) : null,
  );
  const [primero] = lista;
  return [
    ...(crece === 'hecho'
      ? []
      : [...array('cubo', Z.delante, deCinco, estado), ...llevan('cubo', deCinco, estado)]),
    ...(crece !== null && crece !== 'va-a-crecer'
      ? [...array('nuevo', Z.nueva, deOnce, estado), ...llevan('nuevo', deOnce, estado)]
      : []),
    ...(seSabe(estado, 'cabeza')
      ? [
          caja('cabeza', 'cabeza', CABEZA, CELDA, 'cobre', { ...mas, luz: luzDe(estado, 'cabeza') }),
          ...(primero === undefined ? [] : enlace('cabeza', primero, 'cabeza', luzDe(estado, 'cabeza'), mas)),
        ]
      : [caja('cabeza', 'cabeza', CABEZA, CELDA, ...SIN_LEER)]),
  ];
}

/** Cada nodo son tres campos de 8 bytes. */
const CAMPOS = ['siguiente', 'clave', 'valor'] as const;
function nodos(estado: Estado): readonly Solido[] {
  const { clave: buscada, en, lista, lecturas, suelto, liberado, crece, valores } = estado;
  const camino = crece === null ? porDonde(buscada, lista, CUBOS) : [];
  /** El que se está comparando, y el que lleva a él. Antes de llegar, los que tocarán. */
  const cual = Math.max(1, lecturas - 2);
  const [anterior, comparado] = [suelto?.clave ?? camino[cual - 1], suelto?.clave ?? camino[cual]];
  /** De los que ya se ha leído a cuál llevan. */
  const seguidos = en === 'abierta' ? [] : camino.slice(0, -1).slice(0, Math.max(0, lecturas - 1));
  const mas = { aparte: [0, 1.6, 0], turno: 0.2 } as const;
  const deUno = (clave: number, siguiente: number | null): readonly Solido[] => {
    const [x, z] = sitioDe(clave);
    const nombre = String(clave);
    if (!seSabe(estado, nombre))
      return CAMPOS.map((campo, i) =>
        caja(`${nombre}-${campo}`, 'nodo', [x + (i - 1) * W, 0, z], CELDA, ...SIN_LEER),
      );
    const campos = [
      ['siguiente', 'cobre', 0, '', anterior],
      ['clave', 'papel', 0.2, nombre, comparado],
      ['valor', 'oro', 0.25, String(valores[clave] ?? 0), comparado],
    ] as const;
    return [
      ...campos.map(([campo, material, tono, texto, deQuien], i) =>
        caja(
          `${nombre}-${campo}`,
          deQuien === clave ? `nodo/${campo}` : 'nodo',
          [x + (i - 1) * W, 0, z],
          CELDA,
          material,
          {
            ...{ ...mas, tono, luz: luzDe(estado, `${nombre}-${campo}`, nombre) },
            impresos: texto === '' ? [] : [letra(texto, 1.6)],
          },
        ),
      ),
      ...(siguiente === null
        ? []
        : enlace(
            clave,
            siguiente,
            anterior === clave ? 'nodo/siguiente' : 'nodo',
            seguida(seguidos.includes(clave), luzDe(estado, `${nombre}-siguiente`, nombre)),
            mas,
          )),
    ];
  };
  return [
    ...lista.flatMap((clave, i) => deUno(clave, lista[i + 1] ?? null)),
    ...(suelto === null ? [] : deUno(suelto.clave, suelto.siguiente)),
    // Lo que queda de un nodo liberado es su sitio, vacío.
    ...(liberado === null
      ? []
      : CAMPOS.map((campo, i) => {
          const [x, z] = sitioDe(liberado);
          const en: V3 = [x + (i - 1) * W, 0, z];
          return caja(`${String(liberado)}-${campo}`, 'nodo', en, [CELDA[0], 0.12, CELDA[2]], 'aluminio', {
            ...{ ...mas, tono: -0.3 },
          });
        })),
  ];
}

/** La clave y las dos cuentas. Cada una lleva a su tabla, y en un caso solo está la que hace falta. */
function cuentas(estado: Estado): readonly Solido[] {
  const { clave, en, crece, casillas } = estado;
  const luz = luzDe(estado, 'cuenta');
  const mas = { luz, aparte: [0, 1.2, 0], turno: 0 } as const;
  if (crece !== null)
    return crece !== 'hecho' && crece !== 'repartido'
      ? []
      : [
          tarjeta(
            'divisiones',
            'eleccion',
            [14, 0, Z.nueva - 0.5],
            {
              renglones: CLAVES.map(
                (una) => `${String(una)} % ${String(MAS_CUBOS)} = ${String(cuboDe(una, MAS_CUBOS))}`,
              ),
              ...{ cuerpo: 1.35, material: 'aluminio', grosor: 0.5 },
            },
            { ...mas, tono: 0.3 },
          ),
        ];
  const cuenta = (id: string, texto: string, ancho: number, z: number): Solido =>
    caja(id, 'eleccion', [IZQUIERDA + 7 + ancho / 2, 0, z], [ancho, 0.5, 2.2], 'aluminio', {
      ...mas,
      tono: 0.3,
      impresos: [letra(texto, 1.5)],
    });
  const cubo = cuboDe(clave, CUBOS);
  const casilla = casillaDe(clave);
  const aLaCasilla = enLaAbierta(casilla) - 0.6;
  return [
    caja('buscada', 'clave', [IZQUIERDA + 3.2, 0, Z.cuentas], [6.2, 0.5, 4.6], 'papel', {
      ...mas,
      luz: luz * 0.4,
      impresos: [letra('clave', 1.5, [0, -0.95], { letra: 'interfaz' }), letra(String(clave), 1.8, [0, 1])],
    }),
    ...(en === 'abierta'
      ? []
      : [
          cuenta('division', `${String(clave)} % ${String(CUBOS)} = ${String(cubo)}`, 11.4, Z.cuentas - 1.2),
          ...flecha(
            'al-cubo',
            'eleccion',
            [enCubo(cubo), 0.4, Z.cuentas - 2.2],
            [enCubo(cubo), 0.1, Z.delante + 3.3],
            { arco: 0.15, radio: 0.12 },
            { ...mas, luz: Math.max(0.3, luz), aparte: [0, 1, 0] },
          ),
        ]),
    ...(en === 'listas'
      ? []
      : [
          cuenta('producto', `${String(clave)} × impar >> 61 = ${String(casilla)}`, 20.4, Z.cuentas + 1.2),
          ...flecha(
            'a-la-casilla',
            'eleccion',
            // Al lado está la leyenda: a las últimas casillas se sale del final de la cuenta.
            [Math.min(aLaCasilla, IZQUIERDA + 26.8), 0.5, Z.cuentas + 2.2],
            [aLaCasilla, altoDe(casillas[casilla]), Z.abierta - (casillas[casilla] === null ? 0.5 : 1)],
            { arco: 0.6, radio: 0.14 },
            { ...mas, luz: Math.max(0.3, luz) },
          ),
        ]),
  ];
}

/** El de una clave que se mete por segunda vez, sin saber que ya estaba. */
const OTRO_VALOR = 12;
const lineaDe = (casilla: number): number => Math.floor(casilla / POR_LINEA);
const HUECO = 0.9;
/** El centro de una casilla de la tabla abierta, que son 16 bytes. Entre línea y línea queda un hueco. */
const enLaAbierta = (i: number): number => (i - (CASILLAS - 1) / 2) * 2 * W + (lineaDe(i) - 0.5) * HUECO;

/** Hasta dónde sube lo que hay en una casilla de la abierta. */
const altoDe = (que: Casilla | undefined): number => SUELO + (que === null ? 0.2 : CELDA[1]);

/** Las casillas que se miran buscando una clave: hasta ella, o hasta la primera vacía. */
function sondeo(clave: number, casillas: readonly Casilla[]): readonly number[] {
  const camino = casillas.map((_, i) => (casillaDe(clave) + i) % CASILLAS);
  const ultima = camino.findIndex((i) => casillas[i] === null || casillas[i] === clave);
  return ultima < 0 ? camino : camino.slice(0, ultima + 1);
}

function abierta(estado: Estado): readonly Solido[] {
  const { clave: buscada, en: donde, casillas, miradas, fuera, aCiegas, enciende } = estado;
  const camino = sondeo(buscada, casillas);
  const suya = casillaDe(buscada);
  const suLinea = lineaDe(suya);
  const traidas = aCiegas && donde === 'abierta' ? camino.slice(0, miradas).map(lineaDe) : [0, 1];
  const piezaDe = (casilla: number, que: Casilla): string => {
    // En un caso, la vacía que importa es la que para la búsqueda. En el papel, todas.
    if (que === null && (enciende.length === 0 || camino.includes(casilla))) return 'abierta/vacia';
    if (casilla === suya) return 'abierta/suya';
    if (typeof que === 'number' && casillaDe(que) !== casilla) return 'abierta/ajena';
    return lineaDe(casilla) === suLinea ? 'abierta/linea' : 'abierta';
  };
  const mas = { aparte: [0, 1.6, 0], turno: 0.6 } as const;
  /** Un poco hacia delante, porque por detrás llegan los hilos. */
  const cifra = (de: number) => letra(String(de), 1.6, [0, 0.2]);
  const pareja = (
    [clave, valor]: readonly [clave: number, valor: number],
    [x, y, z]: V3,
    pieza: string,
    luz: number,
  ): readonly Solido[] => {
    const id = `abierta-${String(clave)}${valor === VALORES[clave] ? '' : '-otra'}`;
    return [
      caja(id, pieza, [x - W / 2, y, z], CELDA, 'papel', {
        ...{ ...mas, tono: 0.2, luz },
        impresos: [cifra(clave)],
      }),
      caja(`${id}-valor`, pieza, [x + W / 2, y, z], CELDA, 'oro', {
        ...{ ...mas, tono: 0.25, luz },
        impresos: [cifra(valor)],
      }),
    ];
  };
  return [
    ...[0, 1].map((linea) => {
      const primera = linea * POR_LINEA;
      const centro = (enLaAbierta(primera) + enLaAbierta(primera + POR_LINEA - 1)) / 2;
      return caja(
        `linea-${String(linea)}`,
        linea === suLinea ? 'abierta/linea' : 'abierta',
        [centro, 0, Z.abierta + 1.6],
        [2 * W * POR_LINEA + 0.6, SUELO, 6.2],
        'carton',
        {
          luz: luzDe(estado, `linea-${String(linea)}`),
          tono: -0.1,
          impresos: [
            ...Array.from({ length: POR_LINEA }, (_, i) =>
              letra(String(primera + i), 1.4, [enLaAbierta(primera + i) - centro, 0.35]),
            ),
            letra('una línea, 64 bytes', 1.4, [0, 2.15], { letra: 'interfaz' }),
          ],
        },
      );
    }),
    ...casillas.flatMap((que, i): readonly Solido[] => {
      const pieza = piezaDe(i, que);
      const luz = luzDe(estado, `casilla-${String(i)}`);
      const en: V3 = [enLaAbierta(i), SUELO, Z.abierta];
      if (!traidas.includes(lineaDe(i)))
        return [caja(`sin-leer-${String(i)}`, 'abierta', en, [2 * W - 0.1, CELDA[1], CELDA[2]], ...SIN_LEER)];
      if (typeof que === 'number') {
        // Si una clave está dos veces, la primera es la que ha entrado después, con otro valor.
        const repetida = casillas.lastIndexOf(que) !== i;
        return pareja([que, repetida ? OTRO_VALOR : (VALORES[que] ?? 0)], en, pieza, luz);
      }
      const fondo = caja(`vacia-${String(i)}`, pieza, en, [2 * W - 0.1, 0.12, CELDA[2]], 'aluminio', {
        tono: -0.3,
        luz,
      });
      if (que === null) return [fondo];
      return [
        fondo,
        dePie('lapida', pieza, [en[0], SUELO + 0.12, en[2] + 0.7], [4, 1.9, 0.4], 'ceramica', {
          ...{ ...mas, luz, echada: 42 },
          ...{ renglones: [que], cuerpo: 1.2, letra: 'interfaz' },
        }),
      ];
    }),
    // La que se quita queda delante de su línea.
    ...(fuera === null
      ? []
      : pareja(
          [fuera, VALORES[fuera] ?? 0],
          [enLaAbierta(casillaDe(fuera)), 0, Z.abierta + 6.4],
          'abierta',
          0,
        )),
    // De una casilla a la siguiente, sin salir del array. De la última se vuelve a la primera.
    ...Array.from({ length: Math.max(0, miradas - 1) }, (_, i): readonly Solido[] => {
      const [de, a] = [(suya + i) % CASILLAS, (suya + i + 1) % CASILLAS];
      const id = `mira-${String(i + 1)}`;
      const como = { ...mas, luz: 0.7 };
      if (a !== 0)
        return flecha(
          id,
          null,
          [enLaAbierta(de) + 0.9, altoDe(casillas[de]), Z.abierta - 0.9],
          [enLaAbierta(a) - 0.9, altoDe(casillas[a]), Z.abierta - 0.9],
          { arco: 1, radio: 0.13 },
          como,
        );
      const [derecha, izquierda, delante] = [enLaAbierta(de) + 1.6, enLaAbierta(a) - 1.6, Z.abierta + 5.6];
      return flechaConCodos(
        id,
        null,
        [
          [derecha, altoDe(casillas[de]), Z.abierta + 1.12],
          [derecha, SUELO + 0.2, delante],
          [izquierda, SUELO + 0.2, delante],
          [izquierda, altoDe(casillas[a]), Z.abierta + 1.12],
        ],
        { radio: 0.13 },
        como,
      );
    }).flat(),
  ];
}

/** Qué hay en cada sitio de 8 bytes. */
const LEYENDA: readonly Solido[] = (
  [
    ['siguiente', 'cobre', 13.6, -1.2, 9.6],
    ['clave', 'papel', 11.4, 1.2, 5.2],
    ['valor', 'oro', 16.6, 1.2, 5.2],
  ] as const
).map(([texto, material, x, z, ancho]) =>
  caja(`leyenda-${texto}`, null, [x, 0, Z.cuentas + z], [ancho, 0.4, 2.2], material, {
    tono: material === 'cobre' ? 0 : 0.2,
    impresos: [letra(texto, 1.45, [0, 0], { letra: 'interfaz' })],
  }),
);

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...casillasConListas(estado),
  ...nodos(estado),
  ...cuentas(estado),
  ...abierta(estado),
  ...(estado.crece === null ? LEYENDA : []),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 46 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
