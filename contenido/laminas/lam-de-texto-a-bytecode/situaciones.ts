/**
 * Qué programa hay en la mesa en cada paso de cada recorrido, y hasta dónde se ha llegado con él. Lo que sale en cada
 * etapa está en `programas.ts`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';
import type { Nombre } from './programas.ts';

/** Las etapas, en orden. En las cuatro del medio se va arreglando el grafo. */
export const ETAPAS = [
  'texto',
  'piezas',
  'arbol',
  'nombres',
  'secuencia',
  'cortado',
  'sin el muerto',
  'con la cuenta',
  'comparado',
  'arreglado',
  'objeto',
] as const;
export type Etapa = (typeof ETAPAS)[number];
/** Si la primera etapa va antes que la segunda. */
export const vaAntes = (una: Etapa, otra: Etapa): boolean => ETAPAS.indexOf(una) < ETAPAS.indexOf(otra);

export type Hora = '10:36:02' | '10:37:02';

export interface Estado {
  readonly programa: Nombre;
  /** La última etapa que está hecha. */
  readonly hasta: Etapa;
  /** La primera que está en la mesa, si las de antes no han hecho falta. */
  readonly desde?: Etapa;
  /** Cuántas filas de la secuencia hay escritas, si no están todas. */
  readonly filas?: number;
  /** La hora que lleva apuntada el archivo `.pyc`, si se ha guardado. */
  readonly guardado?: Hora;
  /** La del archivo que se ha escrito a mano, cuando importa. */
  readonly hora?: Hora;
  /** El programa que pone ahora en el archivo, si se ha cambiado después de compilarlo. */
  readonly pone?: Nombre;
  /** De cada etapa se ve solo lo que sale del trozo que se sigue. */
  readonly rastro?: boolean;
  /** Los valores que hay en la pila, con el de abajo primero. */
  readonly pila?: readonly string[];
  /** Lo que se señala en el texto con `^^^^`. */
  readonly senala?: { readonly linea: number; readonly de: number; readonly a: number };
  /** Encima de los bytes está la cuenta de las parejas que se salta. */
  readonly contando?: boolean;
  /** En la tabla de líneas se ven los bytes, y no lo que quieren decir. */
  readonly enBytes?: boolean;
  /** Lo que se enciende, por el nombre de su pieza o por el suyo. */
  readonly mira?: readonly string[];
  /** Lo que se mira a la vez que una pieza. En ese paso va con ella, y así la cámara deja que se vean las dos cosas. */
  readonly junto?: { readonly con: string; readonly que: readonly string[] };
}

const HORA = '10:36:02';
/** De lo que hay apuntado en el archivo `.pyc`, lo que se compara con el texto. */
const LO_QUE_SE_COMPARA = ['hora-guardada', 'tamano-guardado'] as const;
export const REPOSO: Estado = { programa: 'como está', hasta: 'objeto', guardado: HORA };

const hasta = (
  programa: Nombre,
  etapa: Etapa,
  mira: readonly string[] = [],
  mas: Partial<Estado> = {},
): Estado => ({ programa, hasta: etapa, mira, ...mas });
const compilado = (programa: Nombre, mira: readonly string[] = [], mas: Partial<Estado> = {}): Estado =>
  hasta(programa, 'objeto', mira, mas);
/** El de siempre, compilado y guardado. */
const deSiempre = (mira: readonly string[] = [], mas: Partial<Estado> = {}): Estado => ({
  ...REPOSO,
  mira,
  ...mas,
});

const elRastro = (etapa: Etapa): Estado => hasta('como está', etapa, [], { rastro: true });
/** Se ha llamado a la función, y en la pila hay lo que deja la instrucción de esa fila. Los valores que no están, están en ella. */
const ejecutada = (fila: number, ...pila: readonly string[]): Partial<Estado> => ({
  pila,
  junto: { con: 'tamano-de-pila', que: [`bytes-${String(fila)}`, 'valor-0', 'valor-1', 'valor-2'] },
});
const conPila = (fila: number, ...pila: readonly string[]): Estado =>
  deSiempre([`bytes-${String(fila)}`, `tira-de-${String(fila)}`], ejecutada(fila, ...pila));

export const estadoDelPaso = pasosDe<Estado>({
  todas: (['texto', 'piezas', 'arbol', 'secuencia', 'cortado', 'arreglado', 'objeto'] as const).map((etapa) =>
    hasta('como está', etapa),
  ),
  'dos-por-tres': [
    elRastro('texto'),
    elRastro('piezas'),
    elRastro('arbol'),
    elRastro('secuencia'),
    elRastro('arreglado'),
    elRastro('objeto'),
    { ...elRastro('objeto'), senala: { linea: 2, de: 11, a: 16 } },
  ],

  'un-comentario': [
    hasta('con un comentario', 'texto', ['linea-1']),
    hasta('con un comentario', 'piezas'),
    // La primera es la del `def`, que sigue en su línea.
    compilado(
      'con un comentario',
      [1, 2, 3, 4, 5, 6, 7, 8].map((cual) => `apunte-${String(cual)}`),
    ),
  ],
  'un-seis-a-mano': [
    hasta('con un 6', 'texto'),
    hasta('con un 6', 'secuencia', ['multiplicacion-en-la-secuencia']),
    compilado('con un 6', ['constantes', 'apunte-2', 'apunte-3']),
  ],
  'entre-cero': [
    hasta('entre cero', 'texto'),
    hasta('entre cero', 'con la cuenta', ['tira-2', 'tira-3', 'tira-4']),
    compilado('entre cero', ['tamano-de-pila']),
    compilado('entre cero', ['bytes-4'], ejecutada(4, '7', '2', '0')),
    compilado('entre cero', ['marca'], { pila: ['7', '2', '0'], senala: { linea: 2, de: 11, a: 16 } }),
  ],

  'una-comilla': [
    hasta('sin una comilla', 'texto'),
    hasta('sin una comilla', 'piezas', ['trozo']),
    hasta('sin una comilla', 'arbol', ['fallo']),
  ],
  'sin-sangrar': [
    hasta('sin sangrar', 'texto', ['linea-3']),
    hasta('sin sangrar', 'piezas', ['sangrado']),
    hasta('sin sangrar', 'arbol', ['fallo']),
  ],
  'a-medio-sangrar': [
    hasta('a medio sangrar', 'texto', ['linea-4']),
    hasta('a medio sangrar', 'piezas', ['sangrado']),
    hasta('a medio sangrar', 'arbol', ['fallo']),
  ],

  'dos-puntos': [
    hasta('sin los dos puntos', 'texto', ['marca'], { senala: { linea: 2, de: 16, a: 17 } }),
    hasta('sin los dos puntos', 'piezas', ['fin-1-0']),
    hasta('sin los dos puntos', 'arbol', ['fallo']),
  ],
  parentesis: [
    hasta('con paréntesis', 'texto'),
    hasta('con paréntesis', 'arbol', ['nodo-c1']),
    compilado('con paréntesis'),
    compilado('con paréntesis', ['bytes-3', 'tira-de-3'], ejecutada(3, 'True')),
    compilado('con paréntesis', ['bytes-5', 'tira-de-5'], ejecutada(5, '3')),
  ],
  'parentesis-de-mas': [
    hasta('con paréntesis de más', 'piezas', ['pieza-1-3', 'pieza-1-7']),
    hasta('con paréntesis de más', 'arbol'),
    compilado('con paréntesis de más'),
  ],
  'la-x-delante': [
    hasta('la x delante', 'arbol', ['nodo-c0', 'nodo-c1', 'nodo-c2']),
    compilado('la x delante', ['bytes-3', 'tira-de-3', 'bytes-5', 'tira-de-5']),
    hasta('la x detrás', 'arbol', ['nodo-c0', 'nodo-c1', 'nodo-c2']),
    compilado('la x detrás', ['cuenta-hecha']),
  ],
  'otro-nombre': [
    hasta('con otro nombre', 'texto'),
    hasta('con otro nombre', 'nombres', ['nombre-1']),
    compilado('con otro nombre', ['de-fuera']),
    compilado('con otro nombre', ['marca'], { senala: { linea: 2, de: 7, a: 8 } }),
  ],

  // En cada paso se encienden los nodos que tocan y las filas que dejan.
  'del-arbol-a-la-fila': (
    [
      [1, 2, 'c0'],
      [2, 5, 'c2', 'c3', 'c4'],
      [5, 8, 'c1', 'if'],
      [8, 12, 'r0', 'r1', 'r2', 'r3'],
      [12, 15, 'r4', 'r5'],
      [15, 17, 'def'],
    ] as const
  ).map(([desde, filas, ...nodos]) =>
    hasta(
      'como está',
      'secuencia',
      [
        ...nodos.map((uno) => `nodo-${uno}`),
        ...Array.from({ length: filas - desde }, (_, i) => `fila-${String(desde + i)}`),
      ],
      { filas, junto: { con: 'secuencia', que: nodos.map((uno) => `nodo-${uno}`) } },
    ),
  ),
  'sin-el-ultimo-return': [
    hasta('sin el último return', 'texto'),
    hasta('sin el último return', 'secuencia', ['salto-a-una-fila', 'fila-12', 'fila-13']),
    hasta('sin el último return', 'arreglado', ['bloque-muerto']),
    compilado('sin el último return', ['bytes-10', 'constante-1', 'apunte-8']),
  ],
  arreglar: [
    hasta('como está', 'cortado'),
    hasta('como está', 'sin el muerto', ['bloque-muerto']),
    hasta('como está', 'con la cuenta', ['tira-2', 'tira-3', 'tira-4'], {
      junto: { con: 'cuenta-hecha', que: ['tira-2', 'tira-3'] },
    }),
    hasta('como está', 'comparado', ['tira-5', 'tira-6']),
    hasta('como está', 'arreglado', ['tira-nueva']),
  ],
  'si-nunca': [
    hasta('con un cero', 'texto'),
    hasta('con un cero', 'cortado', ['tira-1', 'tira-2', 'tira-3']),
    hasta('con un cero', 'arreglado'),
    compilado('con un cero', ['bytes-1', 'tira-de-1']),
  ],

  'cien-por-tres': [
    hasta('cien por tres', 'texto'),
    hasta('cien por tres', 'arreglado', ['cuenta-hecha']),
    compilado('cien por tres', ['bytes-2', 'constante-1'], {
      junto: { con: 'constantes', que: ['bytes-2'] },
    }),
  ],
  'contar-el-salto': [
    deSiempre(['salto-contado', 'tira-de-4']),
    deSiempre(['cuenta'], { contando: true }),
    deSiempre(['sitio-5', 'sitio-10', 'bytes-10', 'tira-de-10']),
  ],
  'contar-la-pila': [
    conPila(1, '7'),
    conPila(2, '7', '6'),
    conPila(3, 'True'),
    conPila(4),
    conPila(7, '7', '2'),
    conPila(8, '3.5'),
    conPila(9),
  ],
  'un-texto': [
    conPila(3, "'a'", '6'),
    deSiempre(['apunte-3'], { pila: ["'a'", '6'], enBytes: true }),
    deSiempre(['marca'], { pila: ["'a'", '6'], senala: { linea: 2, de: 7, a: 16 } }),
  ],
  'leer-un-apunte': [deSiempre(['apunte-2'], { enBytes: true }), deSiempre(['apunte-2'])],

  'dos-veces': [
    compilado('como está', ['hora'], { hora: HORA }),
    compilado('como está', LO_QUE_SE_COMPARA, { hora: HORA, guardado: HORA }),
    hasta('como está', 'texto', LO_QUE_SE_COMPARA, { hora: HORA, guardado: HORA }),
    deSiempre([], { desde: 'objeto', hora: HORA }),
  ],
  'en-el-mismo-segundo': [
    hasta('como está', 'texto', ['trozo', 'hora'], { pone: 'con un 4', hora: HORA, guardado: HORA }),
    deSiempre(['seis'], { desde: 'objeto', pone: 'con un 4', hora: HORA }),
    hasta('como está', 'texto', ['hora-guardada'], {
      pone: 'con un 4',
      hora: '10:37:02',
      guardado: HORA,
    }),
    compilado('con un 4', ['seis'], { hora: '10:37:02', guardado: '10:37:02' }),
  ],
}) satisfies EstadoDelPaso<Estado>;
