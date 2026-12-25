/**
 * Las mismas cuatro claves, guardadas dos veces. Al fondo, en nodos sueltos: para llegar a uno hay que leer una
 * dirección, ir a donde diga, leer otra… Delante, en un solo array en el que la casilla siguiente está al lado. En medio
 * va la clave que se busca, con las dos cuentas que dicen por dónde empezar.
 *
 * Todo lo que mide 8 bytes tiene el mismo ancho.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** En el orden en que entran. El valor de cada una es cualquiera. */
const PAREJAS = [
  { clave: 17, valor: 52 },
  { clave: 24, valor: 90 },
  { clave: 29, valor: 36 },
  { clave: 30, valor: 75 },
] as const;
const ESTA = 17;
/** No está, y le toca la misma casilla que a la 17. */
const NO_ESTA = 10;

/** Las cinco casillas de la tabla con listas: el resto de la división, como en libstdc++. */
const CUBOS = 5;
const cuboDe = (clave: number): number => clave % CUBOS;
/** Las ocho de la abierta: los tres bits de arriba de la multiplicación, con el impar de los programas del capítulo. */
const CASILLAS = 8;
const POR_LINEA = 4;
const casillaDe = (clave: number): number =>
  Number(BigInt.asUintN(64, BigInt(clave) * 0xb7d35a1e9c46f02bn) >> 61n);

/** La lista de libstdc++: una clave de una casilla nueva entra la primera, y si no, delante de las de la suya. */
const LISTA = PAREJAS.reduce<readonly number[]>((lista, { clave }) => {
  const suya = lista.findIndex((otra) => cuboDe(otra) === cuboDe(clave));
  return lista.toSpliced(Math.max(suya, 0), 0, clave);
}, []);
/** El nodo que va delante del primero de una casilla, o nada si la casilla está vacía o es la primera de la lista. */
const delanteDe = (cubo: number): number | undefined =>
  LISTA[LISTA.findIndex((clave) => cuboDe(clave) === cubo) - 1];

/** Sondeo lineal: la suya o la primera libre que venga detrás. */
const ABIERTA = PAREJAS.reduce<ReadonlyMap<number, number>>((puestas, { clave }) => {
  const usadas = new Set(puestas.values());
  let casilla = casillaDe(clave);
  while (usadas.has(casilla)) casilla = (casilla + 1) % CASILLAS;
  return new Map([...puestas, [clave, casilla]]);
}, new Map());
const SUYA = casillaDe(ESTA);

type Encendido =
  | 'eleccion'
  | 'casillas/llena'
  | 'nodo/siguiente'
  | 'nodo/clave'
  | 'nodo/valor'
  | 'abierta/suya'
  | 'abierta/ajena'
  | 'abierta/linea'
  | 'abierta/vacia';
export interface Estado {
  readonly clave: number;
  /** En qué tabla se está buscando. */
  readonly en: 'las-dos' | 'listas' | 'abierta';
  /** Lecturas hechas en la de listas: la casilla, el nodo de delante y el suyo. */
  readonly lecturas: 0 | 1 | 2 | 3;
  /** Casillas miradas en la abierta. */
  readonly miradas: 0 | 1 | 2 | 3;
  /** La 17 se ha quitado de la abierta, y la que venía detrás ocupa su sitio. */
  readonly quitada: boolean;
  readonly enciende: Encendido | null;
}

export const REPOSO: Estado = {
  clave: ESTA,
  en: 'las-dos',
  lecturas: 3,
  miradas: 1,
  quitada: false,
  enciende: null,
};
const EN_LISTAS: Estado = { ...REPOSO, en: 'listas', miradas: 0 };
const EN_ABIERTA: Estado = { ...REPOSO, clave: NO_ESTA, en: 'abierta', lecturas: 0 };
const QUITAR: Estado = { ...EN_ABIERTA, clave: ESTA };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'acierto-con-listas': [
    { ...EN_LISTAS, lecturas: 0, enciende: 'eleccion' },
    { ...EN_LISTAS, lecturas: 1, enciende: 'casillas/llena' },
    { ...EN_LISTAS, lecturas: 2, enciende: 'nodo/siguiente' },
    { ...EN_LISTAS, enciende: 'nodo/clave' },
    { ...EN_LISTAS, enciende: 'nodo/valor' },
  ],
  'fallo-en-la-abierta': [
    { ...EN_ABIERTA, miradas: 0, enciende: 'eleccion' },
    { ...EN_ABIERTA, enciende: 'abierta/suya' },
    { ...EN_ABIERTA, miradas: 2, enciende: 'abierta/ajena' },
    { ...EN_ABIERTA, miradas: 3, enciende: 'abierta/vacia' },
  ],
  'borrar-en-la-abierta': [
    { ...QUITAR, enciende: 'abierta/suya' },
    { ...QUITAR, miradas: 2, enciende: 'abierta/ajena' },
    { ...QUITAR, quitada: true, enciende: 'abierta/linea' },
    { ...QUITAR, quitada: true, enciende: 'abierta/vacia' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Lo que miden 8 bytes. */
const W = 2.3;
const CELDA: V3 = [W - 0.1, 0.8, 2.3];
const SUELO = 0.4;
const Z = { atras: -13, delante: -8.4, cuentas: -1.9, abierta: 4.2 } as const;
const IZQUIERDA = -18.9;

const celda = (
  id: string,
  pieza: string,
  en: V3,
  texto: string,
  mas: Mas & { readonly es: 'clave' | 'valor' },
) => {
  const { es, ...otras } = mas;
  return caja(id, pieza, en, CELDA, es === 'clave' ? 'papel' : 'oro', {
    tono: es === 'clave' ? 0.2 : 0.25,
    impresos: [letra(texto, 1.6)],
    ...otras,
  });
};

const enCubo = (i: number): number => IZQUIERDA + 1.6 + (i + 0.5) * W;
/** Dónde está cada nodo. El asignador los deja donde quiere, así que no van en fila. */
const NODOS: Readonly<Record<number, readonly [x: number, z: number]>> = {
  30: [-6.4, Z.atras],
  29: [4.4, Z.atras - 0.7],
  24: [3.4, Z.delante],
  17: [14.6, Z.delante - 0.8],
};
const sitioDe = (clave: number): readonly [number, number] => NODOS[clave] ?? [0, 0];

const encendida = ({ enciende }: Estado, cual: Encendido): number => (enciende === cual ? 1 : 0);

/** El array de direcciones, y la cabeza de la lista, que es la que va delante de su primer nodo. */
function cubos(estado: Estado): readonly Solido[] {
  const { en, lecturas } = estado;
  const suyo = cuboDe(ESTA);
  const mas = { aparte: [0, 0.8, 0], turno: 0.4 } as const;
  const celdas = Array.from({ length: CUBOS }, (_, i) => {
    const llena = LISTA.some((clave) => cuboDe(clave) === i);
    return caja(
      `cubo-${String(i)}`,
      llena ? 'casillas/llena' : 'casillas/vacia',
      [enCubo(i), SUELO, Z.delante],
      [CELDA[0], llena ? CELDA[1] : 0.2, CELDA[2]],
      llena ? 'cobre' : 'aluminio',
      { ...mas, luz: i === suyo ? encendida(estado, 'casillas/llena') : 0, tono: llena ? 0 : -0.3 },
    );
  });
  const cabeza: V3 = [enCubo(0), 0, Z.atras];
  return [
    bandeja('suelo-de-las-casillas', 'casillas', celdas, { margen: 0.3, grosor: SUELO }),
    ...celdas,
    ...celdas.map((_, i) =>
      caja(`numero-${String(i)}`, 'casillas', [enCubo(i), 0, Z.delante + 2.2], [1.7, 0.15, 1.6], 'papel', {
        ...mas,
        impresos: [letra(String(i), 1.4)],
        tono: -0.1,
      }),
    ),
    caja('cabeza', 'casillas', cabeza, CELDA, 'cobre', mas),
    ...celdas.flatMap((_, i): readonly Solido[] => {
      if (!LISTA.some((clave) => cuboDe(clave) === i)) return [];
      const antes = delanteDe(i);
      const [x, z] = antes === undefined ? [cabeza[0], cabeza[2]] : sitioDe(antes);
      const suya = i === suyo;
      const luz =
        suya && en !== 'abierta' && lecturas > 0 ? Math.max(0.3, encendida(estado, 'casillas/llena')) : 0;
      return flecha(
        `cubo-${String(i)}-lleva`,
        'casillas/llena',
        [enCubo(i), SUELO + CELDA[1], Z.delante - 0.3],
        antes === undefined
          ? [x, CELDA[1], z + 0.9]
          : [x - (suya ? 1.5 * W : W), CELDA[1], z + (suya ? 0.5 : 0.9)],
        { arco: suya ? 1.6 : 0.8, radio: suya ? 0.14 : 0.09 },
        { ...mas, luz },
      );
    }),
    ...flecha(
      'cabeza-lleva',
      'casillas',
      [cabeza[0] + 0.6, CELDA[1], cabeza[2] - 0.4],
      [sitioDe(LISTA[0] ?? 0)[0] - 1.5 * W, CELDA[1], sitioDe(LISTA[0] ?? 0)[1] - 0.3],
      { arco: 0.8, radio: 0.09 },
      { ...mas, luz: 0 },
    ),
  ];
}

/** Cuatro trozos de 24 bytes: el siguiente, la clave y el valor. */
function nodos(estado: Estado): readonly Solido[] {
  const { en, lecturas } = estado;
  const delante = delanteDe(cuboDe(ESTA));
  return LISTA.flatMap((clave, i): readonly Solido[] => {
    const [x, z] = sitioDe(clave);
    const mas = { aparte: [0, 1.6, 0], turno: 0.2 } as const;
    const esLaBuscada = clave === ESTA;
    const esDelante = clave === delante;
    const siguiente = LISTA[i + 1];
    const [haciaX, haciaZ] = siguiente === undefined ? [0, 0] : sitioDe(siguiente);
    const valor = PAREJAS.find((una) => una.clave === clave)?.valor ?? 0;
    const sigue = en !== 'abierta' && esDelante && lecturas > 1;
    return [
      caja(
        `${String(clave)}-siguiente`,
        esDelante ? 'nodo/siguiente' : 'nodo',
        [x - W, 0, z],
        CELDA,
        'cobre',
        {
          ...mas,
          luz: esDelante ? encendida(estado, 'nodo/siguiente') : 0,
        },
      ),
      celda(`${String(clave)}-clave`, esLaBuscada ? 'nodo/clave' : 'nodo', [x, 0, z], String(clave), {
        ...mas,
        es: 'clave',
        luz: esLaBuscada ? encendida(estado, 'nodo/clave') : 0,
      }),
      celda(`${String(clave)}-valor`, esLaBuscada ? 'nodo/valor' : 'nodo', [x + W, 0, z], String(valor), {
        ...mas,
        es: 'valor',
        luz: esLaBuscada ? encendida(estado, 'nodo/valor') : 0,
      }),
      ...(siguiente === undefined
        ? []
        : flecha(
            `${String(clave)}-lleva`,
            esDelante ? 'nodo/siguiente' : 'nodo',
            [x - W, CELDA[1], z + (haciaZ > z ? 0.6 : -0.5)],
            [haciaX - (haciaZ > z + 2 ? W : 1.5 * W), CELDA[1], haciaZ - 0.6],
            { arco: 1.3, radio: esDelante ? 0.14 : 0.09 },
            { ...mas, luz: sigue ? Math.max(0.3, encendida(estado, 'nodo/siguiente')) : 0 },
          )),
    ];
  });
}

/** La clave y las dos cuentas. Cada una lleva a su tabla, y en un recorrido solo está la que hace falta. */
function cuentas(estado: Estado): readonly Solido[] {
  const { clave, en } = estado;
  const luz = encendida(estado, 'eleccion');
  const mas = { luz, aparte: [0, 1.2, 0], turno: 0 } as const;
  const cuenta = (id: string, texto: string, ancho: number, z: number): Solido =>
    caja(id, 'eleccion', [IZQUIERDA + 7 + ancho / 2, 0, z], [ancho, 0.5, 2.2], 'aluminio', {
      ...mas,
      tono: 0.3,
      impresos: [letra(texto, 1.5)],
    });
  return [
    caja('buscada', 'clave', [IZQUIERDA + 3.2, 0, Z.cuentas], [6.2, 0.5, 4.6], 'papel', {
      ...mas,
      luz: luz * 0.4,
      impresos: [letra('clave', 1.5, [0, -0.95], { letra: 'interfaz' }), letra(String(clave), 1.8, [0, 1])],
    }),
    ...(en === 'abierta'
      ? []
      : [
          cuenta(
            'division',
            `${String(clave)} % ${String(CUBOS)} = ${String(cuboDe(clave))}`,
            11.4,
            Z.cuentas - 1.2,
          ),
          ...flecha(
            'al-cubo',
            'eleccion',
            [enCubo(cuboDe(clave)), 0.4, Z.cuentas - 2.2],
            [enCubo(cuboDe(clave)), 0.1, Z.delante + 3.3],
            { arco: 0.15, radio: 0.12 },
            { ...mas, luz: Math.max(0.3, luz), aparte: [0, 1, 0] },
          ),
        ]),
    ...(en === 'listas'
      ? []
      : [
          cuenta(
            'producto',
            `${String(clave)} × impar >> 61 = ${String(casillaDe(clave))}`,
            20.4,
            Z.cuentas + 1.2,
          ),
          ...flecha(
            'a-la-casilla',
            'eleccion',
            [enAbierta(casillaDe(clave)) - 0.6, 0.5, Z.cuentas + 2.2],
            [enAbierta(casillaDe(clave)) - 0.6, SUELO + CELDA[1] + 0.1, Z.abierta - 1],
            { arco: 0.6, radio: 0.14 },
            { ...mas, luz: Math.max(0.3, luz) },
          ),
        ]),
  ];
}

const HUECO = 0.9;
/** El centro de una casilla de la tabla abierta, que son 16 bytes. Entre línea y línea queda un hueco. */
const enAbierta = (i: number): number =>
  (i - (CASILLAS - 1) / 2) * 2 * W + (Math.floor(i / POR_LINEA) - 0.5) * HUECO;

function abierta(estado: Estado): readonly Solido[] {
  const { quitada, miradas, enciende } = estado;
  const donde = (clave: number): number => {
    const casilla = ABIERTA.get(clave) ?? 0;
    // Al quitar la 17, la 24 vuelve a la casilla que le tocaba.
    return quitada && casilla === SUYA + 1 ? SUYA : casilla;
  };
  const ocupadas = new Map(
    PAREJAS.filter(({ clave }) => !(quitada && clave === ESTA)).map((una) => [donde(una.clave), una]),
  );
  const piezaDe = (casilla: number): string => {
    if (casilla === SUYA) return 'abierta/suya';
    if (casilla === SUYA + 1 && !quitada) return 'abierta/ajena';
    if (casilla === SUYA + 2 || (casilla === SUYA + 1 && quitada)) return 'abierta/vacia';
    return casilla < POR_LINEA ? 'abierta/linea' : 'abierta';
  };
  const mas = { aparte: [0, 1.6, 0], turno: 0.6 } as const;
  const pareja = (
    clave: number,
    valor: number,
    [x, y, z]: V3,
    pieza: string,
    luz: number,
  ): readonly Solido[] => [
    celda(`abierta-${String(clave)}`, pieza, [x - W / 2, y, z], String(clave), { ...mas, es: 'clave', luz }),
    celda(`abierta-${String(clave)}-valor`, pieza, [x + W / 2, y, z], String(valor), {
      ...mas,
      es: 'valor',
      luz,
    }),
  ];
  const [quitar] = PAREJAS;
  return [
    ...[0, 1].map((linea) => {
      const primera = linea * POR_LINEA;
      const centro = (enAbierta(primera) + enAbierta(primera + POR_LINEA - 1)) / 2;
      const deLaClave = Math.floor(SUYA / POR_LINEA) === linea;
      return caja(
        `linea-${String(linea)}`,
        deLaClave ? 'abierta/linea' : 'abierta',
        [centro, 0, Z.abierta + 1.6],
        [2 * W * POR_LINEA + 0.6, SUELO, 6.2],
        'carton',
        {
          luz: deLaClave && enciende === 'abierta/linea' ? 1 : 0,
          tono: -0.1,
          impresos: [
            ...Array.from({ length: POR_LINEA }, (_, i) =>
              letra(String(primera + i), 1.4, [enAbierta(primera + i) - centro, 0.35]),
            ),
            letra('una línea, 64 bytes', 1.4, [0, 2.15], { letra: 'interfaz' }),
          ],
        },
      );
    }),
    ...Array.from({ length: CASILLAS }, (_, i): readonly Solido[] => {
      const una = ocupadas.get(i);
      const pieza = piezaDe(i);
      const luz = enciende === pieza && pieza !== 'abierta/linea' ? 1 : 0;
      if (una !== undefined)
        return pareja(una.clave, una.valor, [enAbierta(i), SUELO, Z.abierta], pieza, luz);
      return [
        caja(
          `vacia-${String(i)}`,
          pieza,
          [enAbierta(i), SUELO, Z.abierta],
          [2 * W - 0.1, 0.12, CELDA[2]],
          'aluminio',
          {
            tono: -0.3,
            luz,
          },
        ),
      ];
    }).flat(),
    // La que se quita queda fuera, delante de su línea.
    ...(quitada
      ? pareja(quitar.clave, quitar.valor, [enAbierta(SUYA), 0, Z.abierta + 6.4], 'abierta', 0)
      : []),
    // De una casilla a la siguiente, sin salir del array.
    ...Array.from({ length: Math.max(0, miradas - 1) }, (_, i) =>
      flecha(
        `mira-${String(i + 1)}`,
        null,
        [enAbierta(SUYA + i) + 0.9, SUELO + CELDA[1], Z.abierta - 0.9],
        [
          enAbierta(SUYA + i + 1) - 0.9,
          SUELO + (ocupadas.has(SUYA + i + 1) ? CELDA[1] : 0.2),
          Z.abierta - 0.9,
        ],
        { arco: 1, radio: 0.13 },
        { ...mas, luz: 0.7 },
      ),
    ).flat(),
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
  ...cubos(estado),
  ...nodos(estado),
  ...cuentas(estado),
  ...abierta(estado),
  ...LEYENDA,
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 46 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
