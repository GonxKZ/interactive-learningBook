/**
 * Las cajas son los ámbitos, unas dentro de otras como en el texto. En medio de cada función va su fila de ranuras.
 * Detrás está lo que se declara primero, encima de la ranura que le toca, y delante, lo que viene después en el texto.
 * Un uso busca saliendo de caja en caja.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enFila, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Lo que hay apuntado en cada ranura de `principal`. */
  readonly ranuras: readonly string[];
  /** Los nombres de `principal` que ya tienen ranura. */
  readonly puestos: readonly string[];
  readonly capturada: boolean;
  readonly halla: boolean;
  readonly mira?: string;
}

const LIBRE = '';
export const REPOSO: Estado = {
  ranuras: ['portada', 'n', LIBRE, LIBRE, LIBRE],
  puestos: ['portada', 'n-de-principal'],
  capturada: true,
  halla: true,
};
const NUMERAR = [
  ['portada', ['portada'], ['portada']],
  ['ocultas', ['portada', 'va por', 'hasta'], ['portada', 'ocultas']],
  ['i', ['portada', 'va por', 'hasta', 'i'], ['portada', 'ocultas', 'i']],
  ['frase', ['portada', 'va por', 'hasta', 'i', 'frase'], ['portada', 'ocultas', 'i', 'frase']],
  ['para', ['portada'], ['portada']],
  ['n-de-principal', ['portada', 'n'], ['portada', 'n-de-principal']],
] as const;
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'buscar-la-n-de-dentro': [
    { ...REPOSO, capturada: false, halla: false, mira: 'usos-de-n' },
    { ...REPOSO, capturada: false, halla: false, mira: 'la-de-dentro' },
    { ...REPOSO, mira: 'n-de-contador' },
  ],
  'numerar-principal': NUMERAR.map(([mira, ranuras, puestos]) => ({ ...REPOSO, mira, ranuras, puestos })),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const PISO = 0.6;
const GROSOR = 0.5;
const SUBE: Mas = { aparte: [0, 1.6, 0], turno: 0.5 };
/** De detrás adelante: lo declarado, las ranuras y lo que viene después. */
const [DETRAS, RANURAS, DELANTE] = [-5.95, -0.5, 5.85];
const FONDO = 16.8;
/** Lo que ocupa una ranura, con el hueco hasta la siguiente. */
const PASO = 5.4;
const Y = SUELO + PISO;

const CUERPO = 1.25;

interface Nombre {
  readonly id: string;
  /** Lo que lleva escrito, y dónde: cuánto a la derecha y en qué renglón. */
  readonly escrito: readonly (readonly [texto: string, x: number, renglon: number])[];
  readonly en: V3;
  readonly ancho: number;
  readonly uso?: boolean;
}
/** Uno o dos renglones centrados. */
const centrados = (...renglones: readonly string[]): Nombre['escrito'] =>
  renglones.map((texto, i) => [texto, 0, i - (renglones.length - 1) / 2] as const);

const ficha = ({ id, escrito, en, ancho, uso = false }: Nombre, luz: number): Solido =>
  caja(id, id, en, [ancho, GROSOR, 3.3], uso ? 'papel' : 'carton', {
    ...SUBE,
    luz,
    // Lo declarado, en cartón claro, y lo que lo usa, en papel.
    tono: uso ? 0 : 0.35,
    impresos: escrito.map(([texto, x, renglon]) => letra(texto, CUERPO, [x, renglon * 1.45])),
  });

/** Las ranuras de una función, con su número delante. */
const ranurasDe = (
  funcion: 'contador' | 'principal',
  x: number,
  suyas: readonly { readonly texto: string; readonly luz: number }[],
): readonly Solido[] => {
  const mas: Mas = { aparte: [0, 0.6, 0], turno: 0.2 };
  const sitios = enFila(suyas.length, PASO, [x, Y, RANURAS]);
  return suyas.flatMap(({ texto, luz }, i) => {
    const [centro] = sitios[i] ?? [x];
    return [
      caja(
        `ranura-de-${funcion}-${String(i)}`,
        funcion,
        [centro, Y, RANURAS],
        [PASO - 0.15, 0.6, 1.9],
        'papel',
        {
          ...mas,
          luz,
          tono: texto === LIBRE ? -0.3 : 0,
          impresos: texto === LIBRE ? [] : [letra(texto, 1.18)],
        },
      ),
      caja(
        `numero-de-${funcion}-${String(i)}`,
        funcion,
        [centro, Y, RANURAS + 1.7],
        [1.8, 0.05, 1.3],
        'papel',
        {
          ...mas,
          impresos: [letra(String(i), 1.2)],
        },
      ),
    ];
  });
};

/** De una declaración a la ranura que le ha tocado, que está justo delante. */
const toca = (id: string, i: number, [de, y]: readonly [x: number, y: number], a: number, luce: boolean) =>
  flecha(
    `toca-${id}-${String(i)}`,
    id,
    [de, y + GROSOR / 2, DETRAS + 1.65],
    [a, Y + 0.6, RANURAS - 0.6],
    { arco: 0.4, radio: 0.08 },
    { ...SUBE, luz: luce ? 1 : 0 },
  );

const CONTADOR_X = -10.9;
const CONTADOR_ANCHO = 16.4;

function contador({ capturada, halla, mira }: Estado): readonly Solido[] {
  const luz = (id: string): number => (mira === id ? 1 : 0);
  const declarados: readonly Nombre[] = [
    {
      id: 'nombre',
      escrito: centrados('1 nombre', 'capturada'),
      en: [CONTADOR_X - 3.95, Y, DETRAS],
      ancho: 7.6,
    },
    {
      id: 'n-de-contador',
      escrito: centrados('2 var n', capturada ? 'capturada' : 'sin usar'),
      en: [CONTADOR_X + 3.95, Y, DETRAS],
      ancho: 7.6,
    },
  ];
  const usos: readonly Nombre[] = [
    {
      id: 'uso-de-nombre',
      escrito: centrados('5', 'nombre ++'),
      en: [CONTADOR_X - 4.35, Y + PISO, DELANTE],
      ancho: 6.9,
      uso: true,
    },
    {
      id: 'usos-de-n',
      escrito: centrados('4 n = n + 1', '5 texto(n)'),
      en: [CONTADOR_X + 3.55, Y + PISO, DELANTE],
      ancho: 8.5,
      uso: true,
    },
  ];
  // Por fuera de las ranuras, para no pasar por encima de ninguna letra.
  const busca = (id: string, lado: -1 | 1, tendida: boolean, luce: boolean): readonly Solido[] =>
    flecha(
      `busca-${id}`,
      id,
      [CONTADOR_X + lado * 6.8, Y + PISO + GROSOR, DELANTE - 1.1],
      [CONTADOR_X + lado * 6.8, Y + GROSOR, DETRAS + 1.1],
      { tendida, arco: 0.7 },
      { ...SUBE, luz: luce ? 1 : 0 },
    );
  return [
    caja('piso-de-contador', 'contador', [CONTADOR_X, SUELO, 0], [CONTADOR_ANCHO, PISO, FONDO], 'papel', {
      aparte: [0, 0.4, 0],
      turno: 0,
    }),
    ...declarados.map((uno) => ficha(uno, luz(uno.id))),
    ...ranurasDe('contador', CONTADOR_X, [
      { texto: 'nombre', luz: mira === 'nombre' ? 1 : 0 },
      { texto: 'n', luz: mira === 'n-de-contador' ? 0.6 : 0 },
    ]),
    ...toca('nombre', 0, [CONTADOR_X - 2.7, Y], CONTADOR_X - PASO / 2, luz('nombre') > 0),
    ...toca('n-de-contador', 1, [CONTADOR_X + 2.7, Y], CONTADOR_X + PASO / 2, luz('n-de-contador') > 0),
    caja('piso-de-dentro', 'la-de-dentro', [CONTADOR_X, Y, DELANTE], [16, PISO, 4], 'carton', {
      luz: luz('la-de-dentro'),
      aparte: [0, 1, 0],
      turno: 0.4,
    }),
    ...usos.map((uno) => ficha(uno, luz(uno.id))),
    ...busca('uso-de-nombre', -1, true, false),
    ...busca('usos-de-n', 1, halla, mira === 'n-de-contador'),
  ];
}

const PRINCIPAL_X = 12.1;
const PRINCIPAL_ANCHO = 29.2;
/** El centro de la ranura `i`. Lo que se declara va detrás, a la misma altura. */
const enRanura = (i: number): number => PRINCIPAL_X + (i - 2) * PASO;

function principal({ ranuras, puestos, mira }: Estado): readonly Solido[] {
  const luz = (id: string): number => (mira === id ? 1 : 0);
  const yPara = Y + PISO;
  const nombres: readonly (Nombre & { readonly ranura: readonly number[] })[] = [
    {
      id: 'portada',
      escrito: centrados('9 sea', 'portada'),
      en: [enRanura(0) - 0.3, Y, DETRAS],
      ancho: 5.3,
      ranura: [0],
    },
    {
      id: 'ocultas',
      // Debajo de `sin nombre`, cada una encima de su ranura.
      escrito: [
        ['sin nombre', 0, -0.5],
        ['va por\u00a0\u00a0\u00a0hasta', -0.1, 0.5],
      ],
      en: [enRanura(1.5), yPara, DETRAS],
      ancho: 10.8,
      ranura: [1, 2],
    },
    {
      id: 'i',
      escrito: centrados('10 para', 'i'),
      en: [enRanura(3), yPara, DETRAS],
      ancho: 5.3,
      ranura: [3],
    },
    {
      id: 'frase',
      escrito: centrados('11 sea', 'frase'),
      en: [enRanura(4), yPara, DETRAS],
      ancho: 5.3,
      ranura: [4],
    },
  ];
  const laN: Nombre = {
    id: 'n-de-principal',
    escrito: centrados('14 sea', 'n = 7'),
    en: [enRanura(1), Y, DELANTE],
    ancho: 5.3,
  };
  const uso: Nombre = {
    id: 'uso-de-n',
    escrito: centrados('15 texto(n)'),
    en: [enRanura(3), Y, DELANTE],
    ancho: 8.4,
    uso: true,
  };
  const todos = [...nombres, { ...laN, ranura: [1] }];
  return [
    caja('piso-de-principal', 'principal', [PRINCIPAL_X, SUELO, 0], [PRINCIPAL_ANCHO, PISO, FONDO], 'papel', {
      aparte: [0, 0.4, 0],
      turno: 0,
    }),
    caja('piso-del-para', 'para', [enRanura(2.5), Y, DETRAS], [4 * PASO + 0.2, PISO, 4], 'carton', {
      luz: luz('para'),
      aparte: [0, 1, 0],
      turno: 0.4,
    }),
    ...[...nombres, laN, uso].map((uno) => ficha(uno, luz(uno.id))),
    ...ranurasDe(
      'principal',
      PRINCIPAL_X,
      Array.from({ length: 5 }, (_, i) => ({
        texto: ranuras[i] ?? LIBRE,
        luz: todos.some(({ id, ranura }) => id === mira && ranura.includes(i)) ? 1 : 0,
      })),
    ),
    ...nombres
      .filter(({ id }) => puestos.includes(id))
      .flatMap(({ id, en, ranura }) =>
        ranura.flatMap((i) => toca(id, i, [enRanura(i), en[1]], enRanura(i), id === mira)),
      ),
    // Esta llega por delante, y a un lado del número de la ranura.
    ...flecha(
      'toca-n-de-principal-1',
      'n-de-principal',
      [enRanura(1) + 1.7, Y + GROSOR / 2, DELANTE - 1.65],
      [enRanura(1) + 1.7, Y + 0.6, RANURAS + 0.6],
      { tendida: puestos.includes('n-de-principal'), arco: 0.4, radio: 0.08 },
      { ...SUBE, luz: luz('n-de-principal') },
    ),
    ...flecha(
      'busca-uso-de-n',
      'uso-de-n',
      [enRanura(3) - 4, Y + GROSOR, DELANTE],
      [enRanura(1) + 2.1, Y + GROSOR, DELANTE],
      { arco: 0.8 },
      { ...SUBE, luz: 0 },
    ),
  ];
}

/** El ámbito de fuera de todos, con lo que trae L escrito antes que el programa. Los demás están dentro. */
const PROGRAMA_X = 3.8;
const PROGRAMA_ANCHO = 46.6;
const deL = (): readonly Solido[] => {
  const [detras, delante] = [-FONDO / 2 - 4.2, FONDO / 2 + 1];
  return [
    caja(
      'mesa-de-l',
      'de-l',
      [PROGRAMA_X, 0, (detras + delante) / 2],
      [PROGRAMA_ANCHO + 1.2, SUELO, delante - detras],
      'carton',
      { tono: -0.3 },
    ),
    ...['escribe', 'texto'].map((suyo, i) =>
      caja(
        `de-l-${suyo}`,
        'de-l',
        [CONTADOR_X + (i * 2 - 1) * 3.95, SUELO, detras + 1.9],
        [7.6, GROSOR, 2.6],
        'papel',
        {
          aparte: [0, 1, 0],
          turno: 0.8,
          impresos: [letra(suyo, CUERPO)],
        },
      ),
    ),
  ];
};

const solidos = (estado: Estado): readonly Solido[] => [
  ...deL(),
  caja('mesa-del-programa', 'programa', [PROGRAMA_X, SUELO, 0], [PROGRAMA_ANCHO, 0.2, FONDO + 0.8], 'carton'),
  ...contador(estado),
  ...principal(estado),
];
const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 56 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
