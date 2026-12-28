/**
 * Al fondo, las seis maneras de escribirlo. De cada una sale un hilo a la regla que pone en marcha, y las que llevan llaves
 * pasan antes por debajo de «sin estrechar». De cada regla baja una columna con lo que queda en cada uno de los cuatro
 * tipos. En un recorrido solo hay un tipo, y sus casillas se van llenando al seguir cada forma hasta su regla.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

const COLUMNAS = [
  { id: 'por-defecto', nombre: 'por defecto', x: -11.95 },
  { id: 'por-valor', nombre: 'por valor', x: -5.45 },
  { id: 'directa', nombre: 'directa', x: 1.05 },
  { id: 'por-copia', nombre: 'por copia', x: 7.55 },
  { id: 'de-agregado', nombre: 'de agregado', x: 14.05 },
  { id: 'lista', nombre: 'con lista', x: 20.55 },
] as const;
type Regla = (typeof COLUMNAS)[number]['id'];

const FORMAS = [
  { id: 'nada', texto: 'T x;', x: -14.8, ancho: 4.4 },
  { id: 'vacias', texto: 'T x{};', x: -9.4, ancho: 5.6 },
  { id: 'parentesis', texto: 'T x(a);', x: -3, ancho: 6.4 },
  { id: 'igual', texto: 'T x = a;', x: 4.2, ancho: 7.2 },
  { id: 'llaves', texto: 'T x{a};', x: 11.4, ancho: 6.4 },
  { id: 'igual-llaves', texto: 'T x = {a};', x: 19.45, ancho: 8.9 },
] as const;
type Forma = (typeof FORMAS)[number]['id'];

/** Los seis de arriba abajo, y los tres que se cruzan. `sale` y `entra`, para que dos hilos no se junten en una tarjeta. */
const HILOS = [
  { forma: 'nada', regla: 'por-defecto', sale: 0, entra: 0 },
  { forma: 'vacias', regla: 'por-valor', sale: -0.8, entra: -0.8 },
  { forma: 'vacias', regla: 'de-agregado', sale: 1.2, entra: -2.1 },
  { forma: 'parentesis', regla: 'directa', sale: -0.8, entra: -0.8 },
  { forma: 'parentesis', regla: 'de-agregado', sale: 1.2, entra: -1 },
  { forma: 'igual', regla: 'por-copia', sale: 0, entra: 0 },
  { forma: 'llaves', regla: 'de-agregado', sale: -0.4, entra: 0.6 },
  { forma: 'llaves', regla: 'lista', sale: 1.4, entra: -1.2 },
  { forma: 'igual-llaves', regla: 'lista', sale: 0, entra: 0.6 },
] as const satisfies readonly { forma: Forma; regla: Regla; sale: number; entra: number }[];

const NO_COMPILA = 'no compila';
const LOS_CEROS = '65 ceros';
/** Lo que hay dentro al acabar la línea, con `a` igual a 65. Un «?» es un entero al que nadie ha dado valor. */
const TIPOS = [
  {
    id: 'numero',
    nombre: ['int'],
    z: -1.5,
    fondo: 2.3,
    queda: { 'por-defecto': ['?'], 'por-valor': ['0'], directa: ['65'], 'por-copia': ['65'], lista: ['65'] },
  },
  {
    id: 'agregado',
    nombre: ['Punto'],
    z: 1.1,
    fondo: 2.3,
    queda: { 'por-defecto': ['?', '?'], 'por-copia': [NO_COMPILA], 'de-agregado': ['65', '0'] },
  },
  {
    id: 'texto',
    nombre: ['std::string'],
    z: 3.7,
    fondo: 2.3,
    queda: {
      'por-defecto': ['""'],
      'por-valor': ['""'],
      directa: [NO_COMPILA],
      'por-copia': [NO_COMPILA],
      lista: ['"A"'],
    },
  },
  {
    id: 'vector',
    nombre: ['std::vector', '<int>'],
    z: 7.1,
    fondo: 4,
    queda: {
      'por-defecto': ['{}'],
      'por-valor': ['{}'],
      directa: [LOS_CEROS],
      'por-copia': [NO_COMPILA],
      lista: ['65'],
    },
  },
] as const satisfies readonly {
  id: string;
  nombre: readonly string[];
  z: number;
  fondo: number;
  queda: Partial<Record<Regla, readonly string[]>>;
}[];
type Tipo = (typeof TIPOS)[number]['id'];

export interface Estado {
  /** El tipo del que se habla. Sin él están los cuatro, con todo lo que dan. */
  readonly tipo?: Tipo;
  /** Cuántas formas se han seguido hasta su regla. */
  readonly seguidas: number;
  readonly mira?: string;
}

interface Tramo {
  readonly forma: Forma;
  readonly regla: Regla;
}
const CAMINOS: Readonly<Record<Tipo, readonly Tramo[]>> = {
  numero: [
    { forma: 'nada', regla: 'por-defecto' },
    { forma: 'vacias', regla: 'por-valor' },
    { forma: 'igual', regla: 'por-copia' },
  ],
  agregado: [
    { forma: 'nada', regla: 'por-defecto' },
    { forma: 'llaves', regla: 'de-agregado' },
    { forma: 'igual', regla: 'por-copia' },
  ],
  texto: [
    { forma: 'nada', regla: 'por-defecto' },
    { forma: 'parentesis', regla: 'directa' },
    { forma: 'llaves', regla: 'lista' },
  ],
  vector: [
    { forma: 'parentesis', regla: 'directa' },
    { forma: 'llaves', regla: 'lista' },
    { forma: 'igual', regla: 'por-copia' },
  ],
};
const seguirlas = (tipo: Tipo): readonly Estado[] => [
  { tipo, seguidas: 0, mira: `tipos/${tipo}` },
  ...CAMINOS[tipo].flatMap(({ forma, regla }, i) => [
    { tipo, seguidas: i, mira: `formas/${forma}` },
    { tipo, seguidas: i + 1, mira: `reglas/${regla}` },
  ]),
];

export const REPOSO: Estado = { seguidas: 0 };
export const estadoDelPaso = pasosDe<Estado>({
  'un-numero': seguirlas('numero'),
  'un-agregado': seguirlas('agregado'),
  'un-texto': seguirlas('texto'),
  'un-vector': seguirlas('vector'),
}) satisfies EstadoDelPaso<Estado>;

const seguido = ({ tipo, seguidas }: Estado): readonly Tramo[] =>
  tipo === undefined ? HILOS : CAMINOS[tipo].slice(0, seguidas);

const SUBE: Mas = { aparte: [0, 1.3, 0], turno: 0.3 };
const luzDe = (mira: string | undefined, pieza: string): number => (mira === pieza ? 1 : 0);

const Z = { formas: -10.4, estrecho: -7.5, reglas: -4.2 } as const;
const FONDO = 2.2;
const ANCHO_DE_COLUMNA = 6.1;

function loEscrito({ mira }: Estado): readonly Solido[] {
  return FORMAS.map(({ id, texto, x, ancho }) =>
    caja(`forma-${id}`, `formas/${id}`, [x, 0, Z.formas], [ancho, 0.8, FONDO], 'laca', {
      ...SUBE,
      luz: luzDe(mira, `formas/${id}`),
      impresos: [letra(texto, 1.35, [0, 0], { tinta: 'claro' })],
    }),
  );
}

/** Un paso con techo: por debajo van los hilos de las dos formas que llevan llaves. */
const ESTRECHO = { x: 17.6, ancho: 12.8, alto: 1 } as const;
function sinEstrechar({ mira }: Estado): readonly Solido[] {
  const comun = { ...SUBE, luz: luzDe(mira, 'reglas/sin-perder') };
  return [
    ...[-1, 1].map((lado) =>
      caja(
        `estrecho-pie-${String(lado)}`,
        'reglas/sin-perder',
        [ESTRECHO.x + (lado * (ESTRECHO.ancho - 0.5)) / 2, 0, Z.estrecho],
        [0.5, ESTRECHO.alto, 1.8],
        'aluminio',
        comun,
      ),
    ),
    caja(
      'estrecho-techo',
      'reglas/sin-perder',
      [ESTRECHO.x, ESTRECHO.alto, Z.estrecho],
      [ESTRECHO.ancho, 0.25, 1.8],
      'papel',
      { ...comun, impresos: [letra('sin estrechar', 1.3, [0, 0], { letra: 'interfaz' })] },
    ),
  ];
}

function lasReglas({ mira }: Estado): readonly Solido[] {
  return COLUMNAS.map(({ id, nombre, x }) =>
    caja(`regla-${id}`, `reglas/${id}`, [x, 0, Z.reglas], [ANCHO_DE_COLUMNA, 0.8, FONDO], 'papel', {
      ...SUBE,
      luz: luzDe(mira, `reglas/${id}`),
      impresos: [letra(nombre, 1.22, [0, 0], { letra: 'interfaz' })],
    }),
  );
}

/** Son de su forma: al tocarla se ve a qué reglas puede llevar. */
function lasIdas(estado: Estado): readonly Solido[] {
  const vistas = seguido(estado);
  return HILOS.flatMap(({ forma, regla, sale, entra }) => {
    const tendida = vistas.some((una) => una.forma === forma && una.regla === regla);
    const de = FORMAS.find(({ id }) => id === forma)?.x ?? 0;
    const a = COLUMNAS.find(({ id }) => id === regla)?.x ?? 0;
    return flecha(
      `lleva-${forma}-a-${regla}`,
      `formas/${forma}`,
      [de + sale, 0.5, Z.formas + FONDO / 2],
      [a + entra, 0.6, Z.reglas - FONDO / 2],
      { radio: 0.13, arco: 0.1, tendida },
      { ...SUBE, luz: tendida && estado.mira === `reglas/${regla}` ? 1 : 0 },
    );
  });
}

/** Los sesenta y cinco, uno a uno, delante de un solo elemento que vale 65. */
const CERO = { paso: 0.44, mide: 0.33, columnas: 13, filas: 5 } as const;

/** Lo que queda en una casilla. Mientras no se sabe, su huella. */
function casilla(
  id: string,
  pieza: string,
  x: number,
  z: number,
  dice: string,
  hay: boolean,
  luz: number,
): readonly Solido[] {
  const comun = { ...SUBE, luz: hay ? luz : 0 };
  if (dice === LOS_CEROS) {
    return [
      caja(id, pieza, [x, 0.3, z], [ANCHO_DE_COLUMNA, hay ? 0.15 : 0.05, 3.7], 'papel', {
        ...comun,
        impresos: hay ? [letra(dice, 1.15, [0, 1.15], { letra: 'interfaz' })] : [],
      }),
      ...(hay
        ? [
            {
              ...caja(
                `${id}-uno-a-uno`,
                pieza,
                [
                  x - ((CERO.columnas - 1) * CERO.paso) / 2,
                  0.45,
                  z - 0.6 - ((CERO.filas - 1) * CERO.paso) / 2,
                ],
                [CERO.mide, CERO.mide, CERO.mide],
                'laca',
                comun,
              ),
              copias: {
                cuantas: [CERO.columnas, 1, CERO.filas] as const,
                paso: [CERO.paso, 0, CERO.paso] as const,
              },
            },
          ]
        : []),
    ];
  }
  if (dice === NO_COMPILA) {
    return [
      caja(id, pieza, [x, 0.3, z], [ANCHO_DE_COLUMNA, hay ? 0.15 : 0.05, 1.9], hay ? 'carton' : 'papel', {
        ...comun,
        tono: hay ? -0.25 : 0,
        impresos: hay ? [letra(dice, 1.15, [0, 0], { letra: 'interfaz' })] : [],
      }),
    ];
  }
  const alto = dice === '?' ? 0.15 : dice === '""' || dice === '{}' ? 0.35 : 0.9;
  return [
    caja(id, pieza, [x, 0.3, z], [2.7, hay ? alto : 0.05, 1.9], hay && dice !== '?' ? 'laca' : 'papel', {
      ...comun,
      impresos: hay ? [letra(dice, 1.3, [0, 0], dice === '?' ? {} : { tinta: 'claro' })] : [],
    }),
  ];
}

function losTipos(estado: Estado): readonly Solido[] {
  const { tipo, mira } = estado;
  const vistas = seguido(estado);
  return TIPOS.flatMap(({ id, nombre, z, fondo, queda }) => {
    const suyo = tipo === undefined || tipo === id;
    const lleva: Partial<Record<Regla, readonly string[]>> = queda;
    // Un entero con paréntesis o con llaves da lo mismo que con el signo igual, y se dice a la vez.
    const seSabe = (regla: Regla): boolean =>
      tipo === undefined ||
      vistas.some(
        (una) =>
          una.regla === regla ||
          (id === 'numero' && una.regla === 'por-copia' && (regla === 'directa' || regla === 'lista')),
      );
    return [
      caja(`fila-${id}`, 'tipos', [4.45, 0, z], [39, 0.3, fondo], 'carton', { tono: suyo ? 0.05 : -0.15 }),
      caja(`tipo-${id}`, `tipos/${id}`, [-19.6, 0, z], [8.5, 0.6, fondo], 'aluminio', {
        ...SUBE,
        luz: luzDe(mira, `tipos/${id}`),
        impresos: nombre.map((renglon, i) => letra(renglon, 1.15, [0, (i - (nombre.length - 1) / 2) * 1.6])),
      }),
      ...COLUMNAS.flatMap(({ id: regla, x }) => {
        // En un recorrido, las otras tres filas no llevan nada: solo se habla de una.
        const cosas = suyo ? (lleva[regla] ?? []) : [];
        return cosas.flatMap((dice, i) =>
          casilla(
            `queda-${id}-${regla}-${String(i)}`,
            `reglas/${regla}`,
            x + (i - (cosas.length - 1) / 2) * 2.9,
            // La fila del vector es más honda, por los sesenta y cinco. Lo demás se queda arriba, cerca de su regla.
            dice === LOS_CEROS ? z : z - (fondo - 2.3) * 0.4,
            dice,
            seSabe(regla),
            tipo === id ? luzDe(mira, `reglas/${regla}`) : 0,
          ),
        );
      }),
    ];
  });
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...loEscrito(estado),
  ...sinEstrechar(estado),
  ...lasReglas(estado),
  ...lasIdas(estado),
  ...losTipos(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
