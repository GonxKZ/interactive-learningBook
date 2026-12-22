/**
 * Una matriz de tres filas y cuatro columnas, como se dibuja y como está en la memoria.
 *
 * Son tres tiras de cartón, una por fila. Puestas una debajo de otra se ven las filas y las columnas. Al deslizarlas
 * se quedan en una sola tira de 48 bytes, que es lo que hay de verdad, y se ve que el final de la fila 0 y el
 * principio de la 1 son el mismo sitio. Las expresiones son fichas de papel con un hilo hasta el byte que calculan.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const INT = 4;
const COLUMNAS = [0, 1, 2, 3] as const;
const FILAS = [0, 1, 2] as const;
/** Lo que ocupa una fila, en bytes. */
const FILA = COLUMNAS.length * INT;

interface Expresion {
  readonly id: string;
  readonly codigo: string;
  /** La fila de la que sale. El final de la 0 y el principio de la 1 son el mismo byte y no la misma fila. */
  readonly fila: number;
  /** Bytes desde el principio de esa fila. */
  readonly desplaza: number;
  /** Cuántos bytes abarca lo que señala, sin salirse de la fila. */
  readonly abarca: number;
}

export const EXPRESIONES = [
  { id: 'm', codigo: 'm', fila: 0, desplaza: 0, abarca: FILA },
  { id: 'm-mas-uno', codigo: 'm + 1', fila: 1, desplaza: 0, abarca: FILA },
  { id: 'fila-uno', codigo: 'm[1]', fila: 1, desplaza: 0, abarca: INT },
  { id: 'fila-uno-mas-dos', codigo: 'm[1] + 2', fila: 1, desplaza: 2 * INT, abarca: INT },
  { id: 'final-de-la-fila-cero', codigo: 'm[0] + 4', fila: 0, desplaza: FILA, abarca: 0 },
] as const satisfies readonly Expresion[];

export type Mirada = (typeof EXPRESIONES)[number]['id'];

export interface Estado {
  readonly mirada: Mirada | null;
  /** De 0, tres filas una debajo de otra, a 1, una sola tira. */
  readonly desplegada: number;
  /** Si se lee lo que hay donde señala la expresión. Hasta entonces solo se han calculado direcciones. */
  readonly leida: boolean;
}

export const REPOSO: Estado = { mirada: null, desplegada: 0, leida: false };

/** El byte de la matriz que está a tantos bytes del principio de una fila. */
export const byteDe = (fila: number, desplaza: number): number => fila * FILA + desplaza;

/* ---- Medidas. Una unidad, un centímetro de papel ---- */

const BYTE = 0.36;
const ANCHO_DE_FILA = FILA * BYTE;
const ENTRE_FILAS = 2.5;
const TARJETA = { alto: 0.14, fondo: 1.1 } as const;
const PLANCHA = 0.15;
const TIRA = 0.25;
const SUELO = PLANCHA + TIRA;
const ATRIL = { z: -6.4, paso: 3.1 } as const;
/** Lo que sube la tarjeta de un entero cuando se lee. */
const AL_LEER = 0.9;
const TURNOS = { fichas: 0, elementos: 0.4, filas: 0.7 } as const;

const entre = (en0: number, en1: number, cuanto: number): number => en0 + (en1 - en0) * cuanto;

/** Dónde queda un byte de una fila, según lo desplegada que esté la matriz. */
export const sitioDe = (
  fila: number,
  desplaza: number,
  desplegada: number,
): readonly [x: number, z: number] => [
  entre(0, (fila - 1) * ANCHO_DE_FILA, desplegada) + (desplaza - FILA / 2) * BYTE,
  entre((fila - 1) * ENTRE_FILAS, 0, desplegada),
];

const plancha = (desplegada: number): Solido => ({
  id: 'plancha',
  pieza: 'matriz',
  forma: 'caja',
  en: [0, 0, 0.1],
  mide: [
    entre(ANCHO_DE_FILA + 0.8, FILAS.length * ANCHO_DE_FILA + 0.6, desplegada),
    PLANCHA,
    entre(FILAS.length * ENTRE_FILAS + 0.2, 2.4, desplegada),
  ],
  material: 'carton',
  tono: -0.4,
});

function fila(i: number, { mirada, desplegada, leida }: Estado): readonly Solido[] {
  const [x, z] = sitioDe(i, FILA / 2, desplegada);
  const cogida = EXPRESIONES.find(({ id }) => id === mirada);
  const cubierto = (desplaza: number): boolean =>
    cogida?.fila === i && desplaza >= cogida.desplaza && desplaza < cogida.desplaza + cogida.abarca;
  // Al separarse, las filas se abren hacia delante. Si no, las tarjetas de una taparían los bytes de la de encima.
  const abre = i * 0.9 * (1 - desplegada);
  return [
    {
      id: `fila-${i}`,
      pieza: `matriz/fila-${i}`,
      forma: 'caja',
      en: [x, PLANCHA, z + 0.12],
      mide: [ANCHO_DE_FILA, TIRA, 1.9],
      material: 'carton',
      tono: i % 2 === 0 ? 0 : 0.35,
      canto: 0.02,
      aparte: [0, 0.5, abre],
      turno: TURNOS.filas,
      impresos: COLUMNAS.map((j) => ({
        texto: String(byteDe(i, INT * j)),
        en: [(INT * j - FILA / 2) * BYTE + 0.22, 0.72],
        cuerpo: 0.24,
        letra: 'codigo',
      })),
    },
    ...COLUMNAS.map((j): Solido => ({
      id: `elemento-${i}-${j}`,
      pieza: `matriz/fila-${i}/elemento-${j}`,
      forma: 'caja',
      en: [
        sitioDe(i, INT * j + INT / 2, desplegada)[0],
        SUELO + (leida && cubierto(INT * j) ? AL_LEER : 0),
        z - 0.08,
      ],
      mide: [INT * BYTE - 0.08, TARJETA.alto, TARJETA.fondo],
      material: 'papel',
      tono: 0.2,
      luz: cubierto(INT * j) ? 1 : 0.1,
      aparte: [0, 1.6, abre],
      turno: TURNOS.elementos,
      impresos: [{ texto: String(10 * i + j), en: [0, 0], cuerpo: 0.5, letra: 'codigo' }],
    })),
  ];
}

function ficha(una: Expresion, lugar: number, { mirada, desplegada }: Estado): readonly Solido[] {
  const { id, codigo } = una;
  const cogida = mirada === id;
  const pieza = `expresiones/${id}`;
  const x = (lugar - (EXPRESIONES.length - 1) / 2) * ATRIL.paso;
  const [y, z] = cogida ? [2.4, ATRIL.z + 1.2] : [0.55, ATRIL.z];
  const [pieX, pieZ] = sitioDe(una.fila, una.desplaza, desplegada);
  const pie: V3 = [pieX, SUELO + TARJETA.alto, pieZ - 0.4];
  return [
    {
      id: `ficha-${id}`,
      pieza,
      forma: 'caja',
      en: [x, y, z],
      mide: [2.9, 0.05, 1],
      giro: [58, 0, 0],
      material: 'papel',
      tono: 0.3,
      // La que se coge se enciende. El hilo alumbra a las de al lado, y sin esto parecerían escogidas ellas.
      luz: cogida ? 1 : 0,
      // La cogida no se aparta, que su hilo se quedaría sin llegar a ella.
      aparte: cogida ? [0, 0, 0] : [0, 1.2, -1.2],
      turno: TURNOS.fichas,
      impresos: [{ texto: codigo, en: [0, 0], cuerpo: 0.44, letra: 'codigo' }],
    },
    {
      id: `hilo-${id}`,
      pieza,
      forma: 'hilo',
      en: pie,
      // Sale del canto de abajo de la ficha, para no tachar lo que pone.
      hasta: cogida ? [x, y - 0.42, z + 0.27] : [pie[0], pie[1] + 0.01, pie[2]],
      radio: cogida ? 0.035 : 0.001,
      // Salta por encima de las filas que tenga delante en vez de atravesarlas.
      arco: cogida ? 1.2 : 0,
      material: 'papel',
      luz: cogida ? 0.35 : 0,
      turno: TURNOS.fichas,
    },
  ];
}

const ATRIL_DE_PAPEL: Solido = {
  id: 'atril',
  pieza: 'expresiones',
  forma: 'caja',
  en: [0, 0, ATRIL.z],
  mide: [EXPRESIONES.length * ATRIL.paso + 0.4, 0.1, 1.3],
  material: 'papel',
  tono: -0.2,
};

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: { mira: [-0.5, 0.4, 0.6], distancia: 30.5, grados: -14, altura: 46 },
  solidos: [
    plancha(estado.desplegada),
    ...FILAS.flatMap((i) => fila(i, estado)),
    ATRIL_DE_PAPEL,
    ...EXPRESIONES.flatMap((una, lugar) => ficha(una, lugar, estado)),
  ],
});

const en = (mirada: Mirada | null, resto: Partial<Estado> = {}): Estado => ({ ...REPOSO, mirada, ...resto });

const PASOS = {
  'del-nombre-al-numero': [
    en('m'),
    en('m-mas-uno'),
    en('fila-uno'),
    en('fila-uno-mas-dos'),
    en('fila-uno-mas-dos', { leida: true }),
  ],
  // Las filas se juntan en el segundo, que es cuando se cuenta.
  'por-filas': [
    en('m'),
    en('final-de-la-fila-cero', { desplegada: 1 }),
    en('fila-uno'),
    en(null, { desplegada: 1 }),
  ],
} satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
