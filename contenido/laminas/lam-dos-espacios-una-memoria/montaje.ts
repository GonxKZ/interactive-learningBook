/**
 * Los dos espacios, sus dos tablas y la memoria, en sólidos.
 *
 * Los espacios, las tablas y el núcleo no tienen cuerpo: van de papel. La MMU y la RAM, de silicio. La única luz es
 * la del dato, y es la de las dos `x`. Los tamaños no están a escala, y la lámina lo dice.
 *
 * Se levanta en el orden en que se explica: primero los dos espacios, después el núcleo, las tablas, la MMU y la
 * memoria. Lo que está atado por un hilo no se aparta; se aparta lo que lo tapa, y así ningún hilo se suelta.
 */
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Quien = 'padre' | 'hijo';

export interface EstadoDeEspacios {
  /** De quién es la tabla que tiene puesta la MMU. */
  readonly turno: Quien;
  /** `false` es justo después de `fork`: las dos líneas de `x` llevan al mismo marco. */
  readonly copiada: boolean;
  /** Por dónde va la dirección: 0, en el espacio; 1, en la MMU; 2, en la tabla; 3, en el marco. */
  readonly paso: 0 | 1 | 2 | 3;
}

export const DESPUES_DE_ESCRIBIR: EstadoDeEspacios = { turno: 'padre', copiada: true, paso: 0 };

/** Una hoja tumbada se pone de pie, con la letra mirando a quien lee. */
const DE_PIE: V3 = [90, 0, 0];

const LADOS: Readonly<
  Record<Quien, { readonly tira: number; readonly tabla: number; readonly fuera: number }>
> = {
  padre: { tira: -21, tabla: -9.5, fuera: -1 },
  hijo: { tira: 21, tabla: 9.5, fuera: 1 },
};

/** Zonas de la tira, de abajo arriba, como las direcciones. */
const ZONAS = [
  { id: 'codigo', alto: 6, mide: 2.4, texto: 'main', tono: 0.1 },
  { id: 'x', alto: 9, mide: 2.4, texto: 'x', tono: 0.4 },
  { id: 'hueco', alto: 16, mide: 10.4, texto: '', tono: -0.7 },
  { id: 'biblioteca', alto: 23, mide: 2.4, texto: 'printf', tono: 0.1 },
  { id: 'pila', alto: 26, mide: 2.4, texto: 'pila', tono: 0.1 },
  { id: 'mitad-del-nucleo', alto: 31, mide: 5.6, texto: 'ffff8000…', tono: -0.35 },
] as const;

const LINEAS = [
  { id: 'linea-codigo', alto: 9, texto: '555555555' },
  { id: 'linea-x', alto: 12, texto: '555555558' },
  { id: 'linea-vacia', alto: 16, texto: 'vacía' },
] as const;

const MARCO: V3 = [3.4, 0.7, 3.4];
const SUELO = 1;
/** Centro de la base de cada marco con nombre. Están salteados a propósito. */
const MARCOS = {
  'marco-codigo': [0, SUELO, 11],
  'marco-x-padre': [-12, SUELO, 15],
  'marco-x-hijo': [8, SUELO, 15],
  'marco-biblioteca': [16, SUELO, 11],
  'marco-libre': [-4, SUELO, 15],
  'marcos-de-tablas': [-16, SUELO, 11],
} as const satisfies Readonly<Record<string, V3>>;

const arriba = ([x, y, z]: V3): V3 => [x, y + MARCO[1], z];

const hilo = (id: string, pieza: string, en: V3, hasta: V3, tono = 0): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.09,
  arco: 2.5,
  material: 'papel',
  tono,
});

function espacio(quien: Quien): readonly Solido[] {
  const { tira, fuera } = LADOS[quien];
  return [
    {
      id: quien,
      pieza: quien,
      forma: 'caja',
      en: [tira, 19.6, 0],
      mide: [9, 0.25, 34],
      giro: DE_PIE,
      material: 'papel',
      aparte: [fuera * 2, 0, -2],
      turno: 0,
      impresos: [{ texto: quien, en: [0, -15.5], cuerpo: 1.7 }],
    },
    ...ZONAS.map(({ id, alto, mide, texto, tono }, i): Solido => ({
      id: `${quien}/${id}`,
      pieza: `${quien}/${id}`,
      forma: 'caja',
      en: [tira, alto, 0.25],
      mide: [8, id === 'hueco' ? 0.04 : 0.3, mide],
      giro: DE_PIE,
      material: 'papel',
      tono,
      aparte: [fuera * 2, 0, id === 'hueco' ? -1 : 2],
      turno: 0.1 + i * 0.03,
      ...(texto === ''
        ? {}
        : { impresos: [{ texto, en: [0, 0] as const, cuerpo: 1, letra: 'codigo' as const }] }),
    })),
  ];
}

function tabla(quien: Quien): readonly Solido[] {
  const { tabla: x } = LADOS[quien];
  const nombre = `tabla-${quien}`;
  return [
    {
      id: nombre,
      pieza: nombre,
      forma: 'caja',
      en: [x, 13, 3],
      mide: [8.4, 0.25, 13],
      giro: DE_PIE,
      material: 'carton',
      impresos: [{ texto: `tabla del ${quien}`, en: [0, -5.4], cuerpo: 1 }],
    },
    ...LINEAS.map(({ id, alto, texto }): Solido => ({
      id: `${nombre}/${id}`,
      pieza: `${nombre}/${id}`,
      forma: 'caja',
      en: [x, alto, 3.25],
      mide: [7.6, 0.2, 2.2],
      giro: DE_PIE,
      material: 'papel',
      tono: id === 'linea-vacia' ? -0.5 : 0.2,
      impresos: [{ texto, en: [-1.4, 0], cuerpo: 0.75, letra: 'codigo' }],
    })),
    {
      id: `${nombre}/linea-x/marco`,
      pieza: `${nombre}/linea-x/marco`,
      forma: 'caja',
      en: [x + 1.9, 12, 3.45],
      mide: [1.6, 0.2, 1.6],
      giro: DE_PIE,
      material: 'papel',
      tono: 0.6,
    },
    {
      id: `${nombre}/linea-x/permisos`,
      pieza: `${nombre}/linea-x/permisos`,
      forma: 'caja',
      en: [x + 3.2, 12, 3.45],
      mide: [0.7, 0.2, 1.6],
      giro: DE_PIE,
      material: 'papel',
      tono: -0.2,
      aparte: [1.8, 0, 1.2],
      turno: 0.55,
    },
    hilo(`${nombre}/hilo-codigo`, `${nombre}/linea-codigo`, [x, 9, 3.4], arriba(MARCOS['marco-codigo'])),
  ];
}

const TABLERO: readonly Solido[] = [
  ...espacio('padre'),
  ...espacio('hijo'),
  ...tabla('padre'),
  ...tabla('hijo'),
  {
    id: 'mmu',
    pieza: 'mmu',
    forma: 'caja',
    en: [0, 6, 3],
    mide: [9, 1.2, 6],
    material: 'silicio',
    impresos: [{ texto: 'MMU', en: [0, 1.9], cuerpo: 1.3, tinta: 'claro' }],
  },
  {
    id: 'mmu/numero-de-pagina',
    pieza: 'mmu/numero-de-pagina',
    forma: 'caja',
    en: [-1.2, 8.3, 3.6],
    mide: [5.6, 0.2, 1.7],
    giro: DE_PIE,
    material: 'papel',
    aparte: [-0.6, 2.2, 0],
    turno: 0.66,
    impresos: [{ texto: '555555558', en: [0, 0], cuerpo: 0.9, letra: 'codigo' }],
  },
  {
    id: 'mmu/posicion',
    pieza: 'mmu/posicion',
    forma: 'caja',
    en: [2.9, 8.3, 3.6],
    mide: [2.4, 0.2, 1.7],
    giro: DE_PIE,
    material: 'papel',
    tono: -0.3,
    aparte: [0.6, 2.2, 0],
    turno: 0.66,
    impresos: [{ texto: '010', en: [0, 0], cuerpo: 0.9, letra: 'codigo' }],
  },
  {
    id: 'nucleo',
    pieza: 'nucleo',
    forma: 'caja',
    en: [0, 23, -2],
    mide: [11, 0.6, 4],
    giro: DE_PIE,
    material: 'carton',
    aparte: [0, 3, 0],
    turno: 0.3,
    impresos: [{ texto: 'núcleo del sistema', en: [0, 0], cuerpo: 1 }],
  },
  {
    id: 'ram',
    pieza: 'ram',
    forma: 'caja',
    en: [0, 0, 13],
    mide: [45, SUELO, 10],
    material: 'silicio',
    tono: -0.2,
    aparte: [0, -4, 0],
    turno: 0.9,
  },
  {
    id: 'ram/celdas',
    pieza: 'ram',
    forma: 'caja',
    en: [-20, SUELO, 11],
    mide: [3.4, 0.25, 3.4],
    material: 'silicio',
    aparte: [0, -2, 0],
    turno: 0.8,
    copias: { cuantas: [11, 1, 2], paso: [4, 0, 4] },
  },
  ...(['marco-codigo', 'marco-biblioteca', 'marco-libre', 'marcos-de-tablas'] as const).map((id): Solido => ({
    id: `ram/${id}`,
    pieza: `ram/${id}`,
    forma: 'caja',
    en: MARCOS[id],
    mide: MARCO,
    material: 'silicio',
    tono: id === 'marco-libre' ? -0.5 : 0.3,
  })),
];

function marcoDeX(quien: Quien): Solido {
  return {
    id: `ram/marco-x-${quien}`,
    pieza: `ram/marco-x-${quien}`,
    forma: 'caja',
    en: MARCOS[`marco-x-${quien}`],
    mide: MARCO,
    material: 'silicio',
    tono: 0.3,
    luz: 1,
    impresos: [{ texto: quien === 'padre' ? '1' : '2', en: [-0.9, 0.2], cuerpo: 1.8, letra: 'codigo' }],
  };
}

/** El papelito con la dirección. Es siempre el mismo sólido, así que viaja de un sitio a otro. */
function direccion({ turno, copiada, paso }: EstadoDeEspacios): Solido {
  const { tira, tabla: x } = LADOS[turno];
  const [mx, my, mz] = MARCOS[copiada && turno === 'hijo' ? 'marco-x-hijo' : 'marco-x-padre'];
  const sitios: Readonly<Record<EstadoDeEspacios['paso'], V3>> = {
    0: [tira, 12.2, 1],
    1: [0, 10.4, 3.6],
    2: [x, 13.9, 4],
    3: [mx, my + 2.4, mz + 1.8],
  };
  return {
    id: 'direccion',
    pieza: paso === 0 ? `${turno}/x` : paso === 1 ? 'mmu' : paso === 2 ? `tabla-${turno}/linea-x` : 'ram',
    forma: 'caja',
    en: sitios[paso],
    mide: [8.6, 0.15, 1.7],
    giro: DE_PIE,
    material: 'papel',
    tono: 0.7,
    ...(paso === 0 ? { aparte: [LADOS[turno].fuera * 2, 0, 2] as const, turno: 0.15 } : {}),
    impresos: [
      {
        texto: paso === 3 ? 'marco + 010' : '0x555555558010',
        en: [0, 0],
        cuerpo: 0.95,
        tinta: 'acento',
        letra: 'codigo',
      },
    ],
  };
}

export function dosEspacios(estado: EstadoDeEspacios): Montaje {
  const { turno, copiada } = estado;
  const destinoDelHijo = copiada ? 'marco-x-hijo' : 'marco-x-padre';
  return {
    metros: 0.01,
    pose: { mira: [0, 16, 5], distancia: 104, grados: -14, altura: 20 },
    solidos: [
      ...TABLERO,
      marcoDeX('padre'),
      ...(copiada ? [marcoDeX('hijo')] : []),
      hilo(
        'tabla-padre/hilo-x',
        'tabla-padre/linea-x/marco',
        [LADOS.padre.tabla + 1.9, 12, 3.7],
        arriba(MARCOS['marco-x-padre']),
        0.5,
      ),
      hilo(
        'tabla-hijo/hilo-x',
        'tabla-hijo/linea-x/marco',
        [LADOS.hijo.tabla + 1.9, 12, 3.7],
        arriba(MARCOS[destinoDelHijo]),
        0.5,
      ),
      {
        id: 'mmu/raiz',
        pieza: 'mmu/raiz',
        forma: 'caja',
        en: [turno === 'padre' ? -3.4 : 3.4, 7.2, 1],
        mide: [1.6, 0.5, 0.9],
        material: 'cobre',
      },
      hilo(
        'mmu/hilo-raiz',
        'mmu/raiz',
        [turno === 'padre' ? -3.4 : 3.4, 7.7, 1],
        [LADOS[turno].tabla - LADOS[turno].fuera * 4.2, 18.4, 3.2],
      ),
      direccion(estado),
    ],
  };
}
