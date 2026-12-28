/**
 * Cuatro pisos, de atrás adelante: la línea en L, su nodo del árbol, el IR y las instrucciones. Cada trozo cae al piso de
 * delante por su hilo, así que se ve en qué se ha convertido. El 2 y el 16, que son la línea y la columna del `*`, llegan
 * hasta abajo sin cambiar.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, flechaConCodos, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** En el orden en que se van haciendo. */
const PIEZAS = [
  'texto',
  'nodo-producto',
  'cargas',
  'intrinseca',
  'bifurca',
  'resultado',
  'falla',
  'imulq',
  'jo',
  'vuelve',
  'mensaje',
] as const;
type Pieza = (typeof PIEZAS)[number];

export interface Estado {
  /** Las que ya están hechas. */
  readonly hechas: readonly Pieza[];
  readonly mira?: readonly string[];
  /** Los hilos que se tienden. */
  readonly hilos: readonly string[];
}

/** De un piso al siguiente. */
const BAJAN = [
  'texto-nodo',
  'nodo-cargas-0',
  'nodo-cargas-1',
  'nodo-intrinseca',
  'intrinseca-imulq',
  'bifurca-jo',
  'resultado-vuelve',
  'falla-mensaje',
] as const;
export const REPOSO: Estado = { hechas: PIEZAS, hilos: BAJAN };

const hasta = (cual: Pieza): readonly Pieza[] => PIEZAS.slice(0, PIEZAS.indexOf(cual) + 1);
const todo = (mira: readonly string[], hilos: readonly string[]): Estado => ({ hechas: PIEZAS, mira, hilos });
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  bajar: [
    { hechas: ['texto'], mira: ['texto'], hilos: [] },
    { hechas: hasta('nodo-producto'), mira: ['nodo-producto'], hilos: ['texto-nodo'] },
    { hechas: hasta('cargas'), mira: ['cargas'], hilos: ['nodo-cargas-0', 'nodo-cargas-1'] },
    { hechas: hasta('intrinseca'), mira: ['intrinseca'], hilos: ['nodo-intrinseca'] },
    { hechas: hasta('falla'), mira: ['bifurca'], hilos: ['bifurca-resultado', 'bifurca-falla'] },
    { hechas: hasta('imulq'), mira: ['imulq', 'cargas', 'intrinseca'], hilos: ['intrinseca-imulq'] },
    { hechas: PIEZAS, mira: ['jo'], hilos: ['bifurca-jo'] },
  ],
  'no-cabe': [
    todo(['imulq'], []),
    todo(['jo'], ['jo-mensaje']),
    todo(['mensaje'], ['jo-mensaje']),
    todo(['falla/1', 'falla/2', 'falla/16', 'mensaje/1', 'mensaje/2', 'mensaje/16'], ['falla-mensaje']),
    todo(['donde', 'falla/2', 'falla/16'], ['nodo-falla']),
    todo(['texto/*', 'donde'], ['texto-nodo']),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.6;
/** La línea en L es lo que queda más lejos, y necesita más letra para leerse igual. */
const DE_LINEA = 1.75;
/** Lo que ocupa una letra a lo ancho. */
const LETRA = CUERPO * 0.45;
const RENGLON = 2.1;
const ALTO = 0.5;

/* — Los pisos: mesas con su rótulo y sus tarjetas ————————————————————————————————— */

interface Tarjeta {
  readonly id: string;
  readonly pieza: Pieza;
  readonly texto: string;
  /** Desde el borde izquierdo de la mesa, y en qué renglón. */
  readonly x: number;
  readonly ancho: number;
  readonly renglon: number;
  /** Lo que se corre la letra, si por el medio pasa un hilo. */
  readonly corre?: number;
}
interface Mesa {
  readonly id: string;
  readonly pieza: Pieza | 'ir' | 'x86';
  readonly rotulo: string;
  /** Dónde empieza el rótulo, si no es en la esquina. */
  readonly rotuloX?: number;
  readonly x: number;
  readonly ancho: number;
  readonly z: number;
  readonly renglones: number;
  readonly tarjetas: readonly Tarjeta[];
}
const MARGEN = 0.4;
const ROTULO = 1.9;
const fondoDe = (renglones: number): number => ROTULO + renglones * RENGLON + 2 * MARGEN;
const de = (texto: string): number => texto.length * LETRA + 0.9;

const IZQUIERDA = -30.4;
const ENTRE = 1.2;

/** Lo que mide cada columna. Las dos lecturas y la multiplicación comparten la primera. */
const COLUMNAS = { cuenta: 16.6, bifurca: 13.2, resultado: 13.2, falla: 13.4 } as const;
const CUENTA = IZQUIERDA + MARGEN;
const BIFURCA = CUENTA + COLUMNAS.cuenta;
const FIN_DEL_PRIMERO = BIFURCA + COLUMNAS.bifurca + MARGEN;
const SIGUE = FIN_DEL_PRIMERO + ENTRE;
const FIN_DE_SIGUE = SIGUE + COLUMNAS.resultado + 2 * MARGEN;
const FALLA = FIN_DE_SIGUE + ENTRE;

/* De atrás adelante: la línea, el nodo, sus hojas, el IR y las instrucciones. */
const ARRIBA_Z = -15.2;
const NODO_Z = ARRIBA_Z + fondoDe(1) + 2.7;
const HOJA_Z = NODO_Z + 3.2;
const IR_Z = HOJA_Z + 2.5;
/** Por aquí se va a los bloques a los que se salta, que en medio hay letra. */
const PASILLO = 2.4;
const X86_Z = IR_Z + fondoDe(2) + PASILLO;

/** Los tres números del error, que son los mismos en los dos pisos. */
const NUMEROS = ['1', '2', '16'] as const;

const MESAS: readonly Mesa[] = [
  {
    id: 'bloque-entrada',
    pieza: 'ir',
    rotulo: 'IR de LLVM',
    // En la esquina caen los hilos de las hojas.
    rotuloX: BIFURCA,
    x: IZQUIERDA,
    ancho: FIN_DEL_PRIMERO - IZQUIERDA,
    z: IR_Z,
    renglones: 2,
    tarjetas: [
      ...(['%1 = load', '%2 = load'] as const).map((texto, i) => ({
        id: `cargas/${String(i)}`,
        pieza: 'cargas' as const,
        texto,
        x: CUENTA + (i * COLUMNAS.cuenta) / 2,
        ancho: COLUMNAS.cuenta / 2,
        renglon: 0,
        corre: i === 0 ? -0.8 : 0.8,
      })),
      {
        id: 'intrinseca/0',
        pieza: 'intrinseca',
        texto: '%3 = smul.with.overflow',
        x: CUENTA,
        ancho: COLUMNAS.cuenta,
        renglon: 1,
      },
      ...(['extractvalue %3, 1', 'br'] as const).map((texto, renglon) => ({
        id: `bifurca/${String(renglon)}`,
        pieza: 'bifurca' as const,
        texto,
        x: BIFURCA,
        ancho: COLUMNAS.bifurca,
        renglon,
      })),
    ],
  },
  {
    id: 'bloque-sigue',
    pieza: 'resultado',
    rotulo: 'sigue.1',
    x: SIGUE,
    ancho: COLUMNAS.resultado + 2 * MARGEN,
    z: IR_Z,
    renglones: 2,
    tarjetas: (['extractvalue %3, 0', 'ret %5'] as const).map((texto, renglon) => ({
      id: `resultado/${String(renglon)}`,
      pieza: 'resultado' as const,
      texto,
      x: SIGUE + MARGEN,
      ancho: COLUMNAS.resultado,
      renglon,
    })),
  },
  {
    id: 'bloque-falla',
    pieza: 'falla',
    rotulo: 'falla.1',
    x: FALLA,
    ancho: COLUMNAS.falla + 2 * MARGEN,
    z: IR_Z,
    renglones: 2,
    tarjetas: [
      { id: 'falla/llama', pieza: 'falla', texto: 'l_error', x: FALLA + MARGEN, ancho: 6.2, renglon: 0 },
      ...NUMEROS.map((texto, i) => ({
        id: `falla/${texto}`,
        pieza: 'falla' as const,
        texto,
        x: FALLA + MARGEN + 6.2 + i * 2.4,
        ancho: 2.4,
        renglon: 0,
      })),
      {
        id: 'falla/acaba',
        pieza: 'falla',
        texto: 'unreachable',
        x: FALLA + MARGEN,
        ancho: COLUMNAS.falla,
        renglon: 1,
      },
    ],
  },
  {
    id: 'bloque-x86',
    pieza: 'x86',
    rotulo: 'x86-64',
    x: IZQUIERDA,
    ancho: FIN_DE_SIGUE - IZQUIERDA,
    z: X86_Z,
    renglones: 2,
    tarjetas: [
      {
        id: 'imulq/0',
        pieza: 'imulq',
        texto: 'imulq %rsi, %rsi',
        x: CUENTA,
        ancho: COLUMNAS.cuenta,
        renglon: 0,
      },
      {
        id: 'jo/0',
        pieza: 'jo',
        texto: 'jo .LBB0_2',
        x: BIFURCA,
        ancho: COLUMNAS.bifurca,
        renglon: 0,
      },
      ...(['movq %rsi, %rax', 'retq'] as const).map((texto, renglon) => ({
        id: `vuelve/${String(renglon)}`,
        pieza: 'vuelve' as const,
        texto,
        x: SIGUE + MARGEN,
        ancho: COLUMNAS.resultado,
        renglon,
      })),
    ],
  },
  {
    id: 'bloque-lbb',
    pieza: 'mensaje',
    rotulo: '.LBB0_2',
    x: FALLA,
    ancho: COLUMNAS.falla + 2 * MARGEN,
    z: X86_Z,
    renglones: 2,
    tarjetas: [
      ...NUMEROS.map((texto, i) => ({
        id: `mensaje/${texto}`,
        pieza: 'mensaje' as const,
        texto: `$${texto}`,
        x: FALLA + MARGEN + (i * COLUMNAS.falla) / 3,
        ancho: COLUMNAS.falla / 3,
        renglon: 0,
      })),
      {
        id: 'mensaje/llama',
        pieza: 'mensaje',
        texto: 'callq l_error',
        x: FALLA + MARGEN,
        ancho: COLUMNAS.falla,
        renglon: 1,
      },
    ],
  },
];

const renglonZ = (z: number, renglon: number): number => z + MARGEN + ROTULO + (renglon + 0.5) * RENGLON;

function mesa(una: Mesa, turno: number, { hechas, mira = [] }: Estado): readonly Solido[] {
  const { id, pieza, rotulo, x, rotuloX = x + MARGEN, ancho, z, renglones, tarjetas } = una;
  const fondo = fondoDe(renglones);
  const mas: Mas = { aparte: [0, 1.1, 0], turno };
  const deAncho = de(rotulo);
  return [
    caja(id, pieza, [x + ancho / 2, 0, z + fondo / 2], [ancho, SUELO, fondo], 'carton'),
    caja(
      `rotulo-${id}`,
      pieza,
      [rotuloX + deAncho / 2, SUELO, z + MARGEN + ROTULO / 2 - 0.1],
      [deAncho, 0.1, ROTULO - 0.2],
      'carton',
      { ...mas, tono: CLARO, impresos: [letra(rotulo, CUERPO)] },
    ),
    ...tarjetas
      .filter((una) => hechas.includes(una.pieza))
      .map((tarjeta) =>
        caja(
          tarjeta.id,
          tarjeta.pieza,
          [tarjeta.x + tarjeta.ancho / 2, SUELO, renglonZ(z, tarjeta.renglon)],
          [tarjeta.ancho - 0.2, ALTO, RENGLON - 0.2],
          'papel',
          {
            ...mas,
            luz: mira.includes(tarjeta.id) || mira.includes(tarjeta.pieza) ? 1 : 0,
            impresos: [letra(tarjeta.texto, CUERPO, [tarjeta.corre ?? 0, 0])],
          },
        ),
      ),
  ];
}

/* — Arriba, la línea y su nodo ———————————————————————————————————————————————————— */

/** El nodo cae encima de la multiplicación, y sus hojas, cada una encima de su lectura. */
const NODO_X = CUENTA + COLUMNAS.cuenta / 2;
const HOJAS = [NODO_X - COLUMNAS.cuenta / 4, NODO_X + COLUMNAS.cuenta / 4] as const;

const LINEA_Z = ARRIBA_Z + MARGEN + ROTULO + RENGLON / 2;
const PALABRAS = [
  { id: 'texto/devuelve', texto: 'devuelve', ancho: 7 },
  { id: 'texto/n-0', texto: 'n', ancho: 2 },
  { id: 'texto/*', texto: '*', ancho: 2 },
  { id: 'texto/n-1', texto: 'n', ancho: 2 },
  { id: 'texto/;', texto: ';', ancho: 1.6 },
] as const;
/** El `*` de la línea, justo encima del suyo en el árbol. */
const LINEA_X = NODO_X - 10;
const palabraX = (i: number): number =>
  LINEA_X + PALABRAS.slice(0, i).reduce((suma, { ancho }) => suma + ancho, 0) + (PALABRAS[i]?.ancho ?? 0) / 2;
const ANCHO_DE_LINEA = PALABRAS.reduce((suma, { ancho }) => suma + ancho, 0);
const DONDE_X = NODO_X + 9.4;

function arriba({ hechas, mira = [] }: Estado): readonly Solido[] {
  const linea: Mas = { aparte: [0, 1.1, 0], turno: 0 };
  const arbol: Mas = { aparte: [0, 1.1, 0], turno: 0.1 };
  const luz = (id: string, pieza: Pieza): number => (mira.includes(id) || mira.includes(pieza) ? 1 : 0);
  return [
    caja(
      'mesa-de-la-linea',
      'texto',
      [LINEA_X + ANCHO_DE_LINEA / 2, 0, ARRIBA_Z + fondoDe(1) / 2],
      [ANCHO_DE_LINEA + 2 * MARGEN, SUELO, fondoDe(1)],
      'carton',
    ),
    caja(
      'rotulo-de-la-linea',
      'texto',
      [LINEA_X + de('en L') / 2, SUELO, ARRIBA_Z + MARGEN + ROTULO / 2 - 0.1],
      [de('en L'), 0.1, ROTULO - 0.2],
      'carton',
      { ...linea, tono: CLARO, impresos: [letra('en L', DE_LINEA, [0, -0.18])] },
    ),
    ...PALABRAS.map(({ id, texto, ancho }, i) =>
      caja(id, 'texto', [palabraX(i), SUELO, LINEA_Z], [ancho - 0.1, ALTO, RENGLON - 0.2], 'papel', {
        ...linea,
        luz: luz(id, 'texto'),
        impresos: [letra(texto, DE_LINEA)],
      }),
    ),
    ...(hechas.includes('nodo-producto')
      ? [
          caja('nodo', 'nodo-producto', [NODO_X, 0, NODO_Z], [3, 1, 2.6], 'papel', {
            ...arbol,
            luz: luz('nodo', 'nodo-producto'),
            impresos: [letra('*', 2)],
          }),
          // El nodo lleva apuntado de dónde salió.
          caja('donde', 'nodo-producto', [DONDE_X, 0, NODO_Z - 0.4], [8, 0.6, 3.6], 'carton', {
            ...arbol,
            tono: CLARO,
            luz: luz('donde', 'nodo-producto'),
            impresos: [letra('línea 2', CUERPO, [0, -0.9]), letra('columna 16', CUERPO, [0, 0.9])],
          }),
          {
            id: 'apuntado',
            pieza: 'nodo-producto',
            forma: 'hilo',
            material: 'cobre',
            en: [NODO_X + 1.4, 0.8, NODO_Z - 0.4],
            hasta: [DONDE_X - 3.9, 0.45, NODO_Z - 0.4],
            radio: 0.1,
            arco: 0,
            ...arbol,
          },
          ...HOJAS.flatMap((x, i): readonly Solido[] => [
            caja(`hoja-${String(i)}`, 'nodo-producto', [x, 0, HOJA_Z], [2.6, 0.8, 2.2], 'papel', {
              ...arbol,
              luz: luz(`hoja-${String(i)}`, 'nodo-producto'),
              impresos: [letra('n', CUERPO)],
            }),
            {
              id: `rama-${String(i)}`,
              pieza: 'nodo-producto',
              forma: 'hilo',
              material: 'cobre',
              en: [NODO_X + (i === 0 ? -1.2 : 1.2), 0.8, NODO_Z + 1],
              hasta: [x + (i === 0 ? 1 : -1), 0.6, HOJA_Z - 1],
              radio: 0.1,
              arco: 0,
              ...arbol,
            },
          ]),
        ]
      : []),
  ];
}

/* — Los hilos ————————————————————————————————————————————————————————————————————— */

const sitioDe = (id: string): V3 => {
  for (const una of MESAS) {
    const hallada = una.tarjetas.find((tarjeta) => tarjeta.id === id);
    if (hallada !== undefined)
      return [hallada.x + hallada.ancho / 2, SUELO + ALTO, renglonZ(una.z, hallada.renglon)];
  }
  return [0, 0, 0];
};
const corrido = ([x, y, z]: V3, dx: number, dz: number): V3 => [x + dx, y, z + dz];

interface Hilo {
  readonly id: string;
  /** Si es de la pieza del paso, el marco se abre hasta que se ven las dos puntas. */
  readonly pieza?: Pieza;
  /** Si son más de dos, dobla en los de en medio. */
  readonly puntos: readonly V3[];
  readonly arco?: number;
}
const enElSuelo = ([x]: V3, z: number): V3 => [x, 0.2, z];
/** Sale por delante, va por el pasillo y entra por delante. */
const porDelante = (de: V3, a: V3, z: number): readonly V3[] => [de, enElSuelo(de, z), enElSuelo(a, z), a];

const HILOS: readonly Hilo[] = [
  {
    id: 'texto-nodo',
    puntos: [
      [NODO_X, SUELO + ALTO, LINEA_Z + 0.9],
      [NODO_X, 1.1, NODO_Z - 1.1],
    ],
    arco: 0.7,
  },
  ...HOJAS.map((x, i): Hilo => ({
    id: `nodo-cargas-${String(i)}`,
    puntos: [[x, 0.8, HOJA_Z + 1], corrido(sitioDe(`cargas/${String(i)}`), 0, -0.9)],
    arco: 0.8,
  })),
  {
    // Entre las dos hojas y entre las dos lecturas, que ahí no hay letra.
    id: 'nodo-intrinseca',
    puntos: [[NODO_X, 1, NODO_Z + 1.2], corrido(sitioDe('intrinseca/0'), 0, -0.9)],
    arco: 0.5,
  },
  {
    // Por el hueco de arriba, y baja derecho para no pasar por encima del rótulo.
    id: 'nodo-falla',
    pieza: 'nodo-producto',
    puntos: [
      [DONDE_X + 3.8, 0.6, NODO_Z],
      enElSuelo(corrido(sitioDe('falla/2'), 1.2, 0), NODO_Z),
      enElSuelo(corrido(sitioDe('falla/2'), 1.2, 0), IR_Z - 0.4),
      corrido(sitioDe('falla/2'), 1.2, -0.95),
    ],
  },
  {
    id: 'bifurca-resultado',
    puntos: porDelante(
      corrido(sitioDe('bifurca/1'), 4.6, 0.9),
      corrido(sitioDe('resultado/1'), -4.4, 0.9),
      IR_Z + fondoDe(2) + 0.8,
    ),
  },
  {
    id: 'bifurca-falla',
    pieza: 'bifurca',
    puntos: porDelante(
      corrido(sitioDe('bifurca/1'), 3.4, 0.9),
      corrido(sitioDe('falla/acaba'), -5, 0.9),
      IR_Z + fondoDe(2) + 1.6,
    ),
  },
  {
    id: 'intrinseca-imulq',
    puntos: [corrido(sitioDe('intrinseca/0'), 0, 0.95), corrido(sitioDe('imulq/0'), 0, -0.95)],
    arco: 0.8,
  },
  {
    id: 'bifurca-jo',
    puntos: [corrido(sitioDe('bifurca/1'), 0, 0.95), corrido(sitioDe('jo/0'), 0, -0.95)],
    arco: 0.8,
  },
  {
    id: 'resultado-vuelve',
    puntos: [corrido(sitioDe('resultado/1'), 0, 0.95), corrido(sitioDe('vuelve/0'), 0, -0.95)],
    arco: 0.8,
  },
  {
    id: 'falla-mensaje',
    puntos: [corrido(sitioDe('falla/acaba'), 2.2, 0.95), corrido(sitioDe('mensaje/2'), 2.2, -0.95)],
    arco: 0.8,
  },
  {
    id: 'jo-mensaje',
    pieza: 'jo',
    puntos: porDelante(
      corrido(sitioDe('jo/0'), 4.6, 0.9),
      corrido(sitioDe('mensaje/llama'), -5.4, 0.9),
      X86_Z + fondoDe(2) + 0.9,
    ),
  },
];

const hilos = ({ hilos: tendidos, mira = [] }: Estado): readonly Solido[] =>
  HILOS.filter(({ id }) => tendidos.includes(id)).flatMap(({ id, pieza = null, puntos, arco = 0 }) => {
    const luz = mira.length > 0 ? 1 : 0;
    const [de, a, ...mas] = puntos;
    if (de === undefined || a === undefined) return [];
    return mas.length === 0
      ? flecha(`hilo-${id}`, pieza, de, a, { arco, radio: 0.12 }, { luz })
      : flechaConCodos(`hilo-${id}`, pieza, puntos, { radio: 0.12 }, { luz });
  });

const solidos = (estado: Estado): readonly Solido[] => [
  ...arriba(estado),
  ...MESAS.flatMap((una, i) => mesa(una, 0.25 + i * 0.12, estado)),
  ...hilos(estado),
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 57 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
