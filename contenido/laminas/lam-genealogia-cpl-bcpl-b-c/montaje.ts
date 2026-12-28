/**
 * De izquierda a derecha, los cinco lenguajes, cada uno con los tipos que tiene. Delante de cada uno, lo que escribe su
 * compilador, y más cerca, la máquina que lo ha apretado, con su palabra a escala: dieciocho bits de una pieza en la
 * PDP-7, y dos bytes en la PDP-11.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Las mesas y las tarjetas de las que se habla. */
  readonly mira: readonly string[];
  /** Si se tiende el hilo de las celdas a `++`. */
  readonly idea?: boolean;
}
export const REPOSO: Estado = { mira: [] };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'los-tipos': [
    { mira: ['cpl'] },
    { mira: ['bcpl', 'bcpl/palabra'] },
    { mira: ['b/palabra', 'pdp-7/palabra'] },
    { mira: ['pdp-11', 'pdp-11/palabra'] },
    { mira: ['nb/int', 'nb/char'] },
    { mira: ['c'] },
  ],
  'el-mas-mas': [
    { mira: ['autoincremento'] },
    { mira: ['b/++', 'autoincremento'], idea: true },
    { mira: ['pdp-11'] },
    { mira: ['c/++'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.5;
const DE_TITULO = 1.6;

/* — Las columnas, una por lenguaje ———————————————————————————————————————————————— */

const ENTRE = 1.3;
const ANCHOS = { cpl: 11.8, bcpl: 11.8, b: 11.8, nb: 6, c: 11.8 } as const;
type Lenguaje = keyof typeof ANCHOS;
const LENGUAJES = ['cpl', 'bcpl', 'b', 'nb', 'c'] as const satisfies readonly Lenguaje[];
const TOTAL = LENGUAJES.reduce((suma, uno) => suma + ANCHOS[uno], 0) + ENTRE * (LENGUAJES.length - 1);
const izquierda = (cual: Lenguaje): number =>
  LENGUAJES.slice(0, LENGUAJES.indexOf(cual)).reduce((suma, uno) => suma + ANCHOS[uno] + ENTRE, -TOTAL / 2);
const centro = (cual: Lenguaje): number => izquierda(cual) + ANCHOS[cual] / 2;

/* — Una mesa: un rótulo y debajo sus tarjetas en cuadrícula ———————————————————————— */

interface Tarjeta {
  readonly id: string;
  readonly texto: string;
  readonly pieza?: string;
  /** Su columna y su renglón. */
  readonly en: readonly [columna: number, renglon: number];
}
interface Mesa {
  readonly id: string;
  readonly pieza: string;
  readonly rotulo: string;
  readonly x: number;
  readonly ancho: number;
  /** Su borde de detrás, y cuántos renglones de tarjetas le caben. */
  readonly z: number;
  readonly renglones: number;
  readonly columnas: number;
  readonly tarjetas: readonly Tarjeta[];
}
const ALTO_DE_ROTULO = 2;
const RENGLON = 1.9;
const MARGEN = 0.35;
const fondoDe = ({ renglones }: Pick<Mesa, 'renglones'>): number =>
  ALTO_DE_ROTULO + renglones * RENGLON + 2 * MARGEN;
/** El centro de una tarjeta. */
const sitioDe = ({ x, ancho, z, columnas }: Mesa, [columna, renglon]: Tarjeta['en']): V3 => {
  const mide = (ancho - 2 * MARGEN) / columnas;
  return [
    x - ancho / 2 + MARGEN + (columna + 0.5) * mide,
    SUELO,
    z + MARGEN + ALTO_DE_ROTULO + (renglon + 0.5) * RENGLON,
  ];
};

function mesa(una: Mesa, turno: number, { mira }: Estado): readonly Solido[] {
  const { id, pieza, rotulo, x, ancho, z, columnas, tarjetas } = una;
  const fondo = fondoDe(una);
  const mas: Mas = { aparte: [0, 1.1, 0], turno };
  const luz = mira.includes(id) ? 1 : 0;
  return [
    caja(id, pieza, [x, 0, z + fondo / 2], [ancho, SUELO, fondo], 'carton', { luz: luz * 0.4 }),
    caja(
      `rotulo-${id}`,
      pieza,
      [x, SUELO, z + MARGEN + ALTO_DE_ROTULO / 2 - 0.1],
      [ancho - 2 * MARGEN, 0.12, ALTO_DE_ROTULO - 0.2],
      'carton',
      { ...mas, tono: CLARO, luz, impresos: [letra(rotulo, DE_TITULO)] },
    ),
    ...tarjetas.map((tarjeta) =>
      caja(
        tarjeta.id,
        tarjeta.pieza ?? pieza,
        sitioDe(una, tarjeta.en),
        [(ancho - 2 * MARGEN) / columnas - 0.16, 0.5, RENGLON - 0.16],
        // `++` está en la mesa, pero no es ningún tipo.
        tarjeta.texto === '++' ? 'carton' : 'papel',
        {
          ...mas,
          luz: mira.includes(tarjeta.id) || mira.includes(tarjeta.pieza ?? '') ? 1 : luz * 0.7,
          impresos: [letra(tarjeta.texto, CUERPO)],
        },
      ),
    ),
  ];
}

/* — Los tipos de cada uno ————————————————————————————————————————————————————————— */

const TIPOS_Z = -11.4;
const deTipos = (
  cual: Lenguaje,
  rotulo: string,
  tarjetas: readonly (readonly [texto: string, columna: number, renglon: number, pieza?: string])[],
): Mesa => ({
  id: cual,
  pieza: cual,
  rotulo,
  x: centro(cual),
  ancho: ANCHOS[cual],
  z: TIPOS_Z,
  renglones: 3,
  columnas: cual === 'nb' ? 1 : 2,
  tarjetas: tarjetas.map(([texto, columna, renglon, pieza]) => ({
    id: `${cual}/${texto}`,
    texto,
    en: [columna, renglon],
    ...(pieza !== undefined && { pieza }),
  })),
});
const LOS_TIPOS: readonly Mesa[] = [
  // Las cinco clases de datos que nombra Richards.
  deTipos('cpl', 'CPL', [
    ['cadenas', 0, 0],
    ['bits', 1, 0],
    ['listas', 0, 1],
    ['árboles', 1, 1],
    ['grafos', 0, 2],
  ]),
  deTipos('bcpl', 'BCPL', [['palabra', 0, 0]]),
  deTipos('b', 'B', [
    ['palabra', 0, 0],
    ['++', 1, 2, 'mas-mas'],
  ]),
  deTipos('nb', 'NB', [
    ['int', 0, 0],
    ['char', 0, 1],
  ]),
  deTipos('c', 'C', [
    ['int', 0, 0],
    ['char', 1, 0],
    ['struct', 0, 1],
    ['[ ]', 1, 1],
    ['*', 0, 2],
    ['++', 1, 2],
  ]),
];
const FIN_DE_TIPOS = TIPOS_Z + fondoDe({ renglones: 3 });

/* — Lo que escribe su compilador —————————————————————————————————————————————————— */

const ESCRIBE_Z = FIN_DE_TIPOS + ENTRE;
const queEscribe = (id: string, cual: Lenguaje, rotulo: string, textos: readonly string[]): Mesa => ({
  id,
  pieza: id,
  rotulo,
  x: centro(cual),
  ancho: ANCHOS[cual],
  z: ESCRIBE_Z,
  renglones: 2,
  columnas: 3,
  tarjetas: textos.map((texto, i) => ({
    id: `${id}/${String(i)}`,
    texto,
    en: [i % 3, Math.floor(i / 3)],
  })),
});
const LO_ESCRITO: readonly Mesa[] = [
  queEscribe('ocode', 'bcpl', 'OCODE', ['LP 3', 'LN 1', 'SUB', 'SP 3']),
  // La suma y la asignación de la p. 12 del manual de Thompson: tres direcciones de datos y dos de operaciones.
  queEscribe('hilo', 'b', 'direcciones', ['va', 'x', 'c', 'b12', 'b1']),
  queEscribe('instrucciones', 'c', 'instrucciones', ['mov', 'add', 'mov']),
];
const FIN_DE_LO_ESCRITO = ESCRIBE_Z + fondoDe({ renglones: 2 });

/* — Las máquinas, con su palabra a escala ————————————————————————————————————————— */

const MAQUINA_Z = FIN_DE_LO_ESCRITO + ENTRE;
const BIT = 0.58;
/** Tan ancha como los dos lenguajes que se hicieron para ella. */
const PDP_11 = {
  x: (izquierda('nb') + izquierda('c') + ANCHOS.c) / 2,
  ancho: ANCHOS.nb + ENTRE + ANCHOS.c,
} as const;
const MAQUINAS: readonly Mesa[] = [
  {
    id: 'pdp-7',
    pieza: 'pdp-7',
    rotulo: 'PDP-7, 18 bits',
    x: centro('b'),
    ancho: ANCHOS.b,
    z: MAQUINA_Z,
    renglones: 2,
    columnas: 3,
    tarjetas: [0, 1, 2].map((i) => ({
      id: `autoincremento/${String(i)}`,
      texto: '+1',
      pieza: 'autoincremento',
      en: [i, 1],
    })),
  },
  {
    id: 'pdp-11',
    pieza: 'pdp-11',
    rotulo: 'PDP-11, 16 bits',
    ...PDP_11,
    z: MAQUINA_Z,
    renglones: 2,
    columnas: 1,
    tarjetas: [],
  },
];

/** Una palabra, bit a bit. Los de un byte van juntos. */
function palabra(id: 'pdp-7' | 'pdp-11', x: number, bits: number, { mira }: Estado): readonly Solido[] {
  const hueco = 0.7;
  const bytes = id === 'pdp-11' ? 2 : 1;
  const ancho = bits * BIT + (bytes - 1) * hueco;
  const luz = mira.includes(`${id}/palabra`) || mira.includes(id) ? 1 : 0;
  return Array.from({ length: bits }, (_, i) =>
    caja(
      `${id}/bit-${String(i)}`,
      id,
      [
        x - ancho / 2 + (i + 0.5) * BIT + Math.floor((i * bytes) / bits) * hueco,
        SUELO,
        MAQUINA_Z + MARGEN + ALTO_DE_ROTULO + RENGLON / 2,
      ],
      [BIT - 0.08, 0.6, RENGLON - 0.3],
      'papel',
      { aparte: [0, 1.1, 0], turno: 1.1, luz, tono: i % 2 === 0 ? 0 : -0.14 },
    ),
  );
}

/* — Los rótulos de los renglones y lo que va de unos a otros ——————————————————————— */

const nombreDeRenglon = (id: string, cual: Lenguaje, z: number, renglones: readonly string[]): Solido =>
  caja(id, null, [centro(cual) + 0.4, 0, z], [10.6, 0.3, 4.2], 'carton', {
    tono: CLARO,
    impresos: renglones.map((texto, i) => letra(texto, CUERPO, [0, (i - (renglones.length - 1) / 2) * 1.8])),
  });

const todas = [...LOS_TIPOS, ...LO_ESCRITO, ...MAQUINAS];
const tarjetaDe = (id: string): V3 => {
  for (const una of todas) {
    const hallada = una.tarjetas.find((tarjeta) => tarjeta.id === id);
    if (hallada !== undefined) return sitioDe(una, hallada.en);
  }
  return [0, 0, 0];
};

function flechas({ mira, idea = false }: Estado): readonly Solido[] {
  const z = TIPOS_Z + MARGEN + ALTO_DE_ROTULO / 2;
  const [deX, , deZ] = tarjetaDe('autoincremento/2');
  const [aX, , aZ] = tarjetaDe('b/++');
  return [
    ...LENGUAJES.slice(1).flatMap((cual, i) => {
      const antes = LENGUAJES[i] ?? 'cpl';
      return flecha(
        `de-${antes}-a-${cual}`,
        antes,
        [izquierda(antes) + ANCHOS[antes] - 0.6, SUELO + 0.12, z],
        [izquierda(cual) + 0.6, SUELO + 0.12, z],
        { arco: 0.7, radio: 0.11 },
        { luz: mira.includes(antes) ? 1 : 0 },
      );
    }),
    // Por el borde de la mesa de en medio, que ahí no hay nada escrito. Es de `++` para que se vean las dos puntas.
    ...(idea
      ? flecha(
          'da-la-idea',
          'mas-mas',
          [deX + 1.5, SUELO + 0.45, deZ - 0.4],
          [aX + 2.2, SUELO + 0.5, aZ + 0.4],
          { arco: 0.6, radio: 0.13 },
          { luz: 1 },
        )
      : []),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...todas.flatMap((una, i) => mesa(una, i * 0.1, estado)),
  ...palabra('pdp-7', centro('b'), 18, estado),
  ...palabra('pdp-11', PDP_11.x, 16, estado),
  nombreDeRenglon('nombre-escribe', 'cpl', ESCRIBE_Z + 3.2, ['lo que escribe', 'su compilador']),
  nombreDeRenglon('nombre-maquina', 'bcpl', MAQUINA_Z + 3.2, ['la palabra de', 'su máquina']),
  ...flechas(estado),
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 57 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
