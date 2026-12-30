/**
 * Las líneas que se leen y por dónde va cada método en cada paso. Las llamadas, las comparaciones, los apuntes, los
 * árboles y los errores son los que graba `ejemplos/analisis-sintactico/de-l`. Que coincidan lo mira
 * `pruebas/laminas/lam-un-arbol-tres-metodos.prueba.ts`.
 */
import { pasosDe } from '#dominio/montaje/formas.ts';
import type { Rama } from '#dominio/montaje/formas.ts';

/** De arriba abajo, cada una llama a la que tiene debajo. */
export const FUNCIONES = [
  'expresion',
  'conjuncion',
  'negacion',
  'igualdad',
  'orden',
  'suma',
  'producto',
  'unario',
  'sufijo',
  'primario',
] as const;
export type Funcion = (typeof FUNCIONES)[number];
/** Las mismas, con `producto` por encima de `suma`. */
export const CAMBIADAS: readonly Funcion[] = [
  ...FUNCIONES.slice(0, 5),
  'producto',
  'suma',
  ...FUNCIONES.slice(7),
];

/** Una llamada a `expresion`, con su mínimo, o un operador con lo que atrae y el mínimo con el que se compara. */
export type Fila =
  { readonly pide: number } | { readonly signo: string; readonly atrae: number; readonly contra: number };
const pide = (minimo: number): Fila => ({ pide: minimo });
const viene = (signo: string, atrae: number, contra: number): Fila => ({ signo, atrae, contra });

/** Hasta qué letra llega una regla que empieza en otra. Si no encaja, `null`. */
export interface Apunte {
  readonly regla: 'producto' | 'suma';
  readonly desde: number;
  readonly hasta: number | null;
}
const producto = (desde: number, hasta: number | null): Apunte => ({ regla: 'producto', desde, hasta });
const suma = (desde: number, hasta: number): Apunte => ({ regla: 'suma', desde, hasta });

export interface Linea {
  readonly texto: string;
  /** Las llamadas por niveles, en el orden en que se hacen. Cada cifra es un escalón, contando desde arriba. */
  readonly llamadas: string;
  readonly fuerzas: readonly Fila[];
  readonly apuntes: readonly Apunte[];
}

const VELOCIDAD = 'p.vy - G * dt';
const RESTAS = 'a - b - c';
/** De `expresion` a `primario`, todos los escalones. */
const BAJA = '0123456789';
export const LINEAS = {
  velocidad: {
    texto: VELOCIDAD,
    llamadas: `${BAJA}6789789`,
    fuerzas: [pide(0), viene('-', 60, 0), pide(61), viene('*', 70, 61), pide(71)],
    apuntes: [producto(0, 5), producto(7, 13), suma(0, 13)],
  },
  /** Con `suma` y `producto` cambiados de sitio, y la cifra de cada escalón en el orden nuevo. */
  cambiada: { texto: VELOCIDAD, llamadas: `${BAJA}7896789`, fuerzas: [], apuntes: [] },
  /** Con el asterisco a 50 en la tabla. */
  floja: {
    texto: VELOCIDAD,
    llamadas: '',
    fuerzas: [pide(0), viene('-', 60, 0), pide(61), viene('*', 50, 61), viene('*', 50, 0), pide(51)],
    apuntes: [],
  },
  nombre: { texto: 'p', llamadas: BAJA, fuerzas: [pide(0)], apuntes: [producto(0, 1), suma(0, 1)] },
  restas: {
    texto: RESTAS,
    llamadas: `${BAJA}67896789`,
    fuerzas: [pide(0), viene('-', 60, 0), pide(61), viene('-', 60, 61), viene('-', 60, 0), pide(61)],
    apuntes: [producto(0, 2), producto(4, 6), producto(8, 9), suma(0, 9)],
  },
  /** Con el menos pidiendo su lado derecho sin el uno de más. */
  derecha: {
    texto: RESTAS,
    llamadas: '',
    fuerzas: [pide(0), viene('-', 60, 0), pide(60), viene('-', 60, 60), pide(60)],
    apuntes: [],
  },
  parentesis: {
    texto: '(p.vy - G) * dt',
    llamadas: `${BAJA}${BAJA}6789789`,
    fuerzas: [pide(0), pide(0), viene('-', 60, 0), pide(61), viene('*', 70, 0), pide(71)],
    apuntes: [producto(1, 6), producto(8, 9), suma(1, 9), producto(0, 15), suma(0, 15)],
  },
  signo: {
    texto: 'p.vy - -G',
    llamadas: `${BAJA}67789`,
    fuerzas: [pide(0), viene('-', 60, 0), pide(61), pide(80)],
    apuntes: [producto(0, 5), producto(7, 9), suma(0, 9)],
  },
  sinLado: {
    texto: 'p.vy - * dt',
    llamadas: `${BAJA}6789`,
    fuerzas: [pide(0), viene('-', 60, 0), pide(61)],
    apuntes: [producto(0, 5), producto(7, null), suma(0, 5)],
  },
  sinSigno: {
    texto: 'p.vy - G dt',
    llamadas: `${BAJA}6789`,
    fuerzas: [pide(0), viene('-', 60, 0), pide(61)],
    apuntes: [producto(0, 5), producto(7, 9), suma(0, 9)],
  },
} satisfies Readonly<Record<string, Linea>>;

/** Lo que lleva escrito cada nodo y la pieza que lo cuenta. `resta` es la de arriba, aunque haya otra. */
export const NODOS = {
  resta: ['-', 'nodo-resta'],
  otra: ['-', 'arbol'],
  campo: ['.vy', 'nodo-campo'],
  producto: ['*', 'nodo-producto'],
  signo: ['-', 'arbol'],
  p: ['p', 'arbol'],
  G: ['G', 'arbol'],
  dt: ['dt', 'arbol'],
  a: ['a', 'arbol'],
  b: ['b', 'arbol'],
  c: ['c', 'arbol'],
} as const;
export type Nodo = keyof typeof NODOS;
export interface Arbol extends Rama {
  readonly id: Nodo;
  readonly hijos: readonly Arbol[];
}
const nodo = (id: Nodo, ...hijos: readonly Arbol[]): Arbol => ({ id, hijos });
const CAMPO = nodo('campo', nodo('p'));
export const ARBOLES = {
  bueno: nodo('resta', CAMPO, nodo('producto', nodo('G'), nodo('dt'))),
  /** El de la resta hecha antes que el producto. */
  alReves: nodo('producto', nodo('resta', CAMPO, nodo('G')), nodo('dt')),
  nombre: nodo('p'),
  porLaIzquierda: nodo('resta', nodo('otra', nodo('a'), nodo('b')), nodo('c')),
  porLaDerecha: nodo('resta', nodo('a'), nodo('otra', nodo('b'), nodo('c'))),
  conSigno: nodo('resta', CAMPO, nodo('signo', nodo('G'))),
  soloElCampo: CAMPO,
  sinDt: nodo('resta', CAMPO, nodo('G')),
} satisfies Readonly<Record<string, Arbol>>;

export interface Estado {
  readonly linea: Linea;
  /** Las letras que se están leyendo, de la primera a la de detrás de la última. */
  readonly lee?: readonly [desde: number, hasta: number];
  /** Por niveles: las llamadas que se han hecho, las que siguen a medias y la función que decide. */
  readonly llamadas: number;
  readonly abiertas: readonly number[];
  readonly decide?: Funcion;
  readonly cambiadas?: true;
  /** Con fuerzas: las filas que se ven y las de ahora. */
  readonly filas: number;
  readonly vivas: readonly number[];
  /** Con la PEG: los apuntes que hay, los de ahora, y si vuelve atrás o se salta lo que ya sabe. */
  readonly tiras: number;
  readonly encendidas: readonly number[];
  readonly corre?: 'atras' | 'salta';
  /** El árbol que va a salir, y lo que hay de él. */
  readonly arbol?: Arbol;
  readonly hechos: readonly Nodo[];
  readonly nuevo?: Nodo;
  /** De dónde sale el nodo que se acaba de hacer. */
  readonly sale?: 'escalon' | 'fila' | 'tira';
  /** Lo que vale cada nodo, si se está haciendo la cuenta. */
  readonly valores?: Readonly<Partial<Record<Nodo, string>>>;
  /** Lo que contesta el analizador en lugar de dar un árbol. */
  readonly dice?: string;
}

const nada = (linea: Linea, arbol?: Arbol): Estado => ({
  linea,
  ...(arbol !== undefined && { arbol }),
  llamadas: 0,
  abiertas: [],
  filas: 0,
  vivas: [],
  tiras: 0,
  encendidas: [],
  hechos: [],
});
/** Los números de `desde` a `hasta`, sin el último. */
const entre = (desde: number, hasta: number): readonly number[] =>
  Array.from({ length: hasta - desde }, (_, i) => desde + i);
export const nodosDe = ({ id, hijos }: Arbol): readonly Nodo[] => [...hijos.flatMap(nodosDe), id];

const { velocidad, cambiada, floja, nombre, restas, derecha, parentesis, signo, sinLado, sinSigno } = LINEAS;
const { bueno, alReves, porLaIzquierda, porLaDerecha, conSigno, soloElCampo, sinDt } = ARBOLES;
const DE_P_VY = nodosDe(soloElCampo);
const DEL_PRODUCTO: readonly Nodo[] = [...DE_P_VY, 'G', 'dt', 'producto'];

export const REPOSO: Estado = {
  ...nada(velocidad, bueno),
  llamadas: velocidad.llamadas.length,
  filas: velocidad.fuerzas.length,
  tiras: velocidad.apuntes.length,
  hechos: nodosDe(bueno),
};

const BIEN = nada(velocidad, bueno);
const DE_IZQUIERDA = nada(restas, porLaIzquierda);
const DE_DERECHA = nada(derecha, porLaDerecha);
const CAMBIADA = { ...nada(cambiada, alReves), cambiadas: true as const };
const FLOJA = nada(floja, alReves);
const ENTRE_PARENTESIS = nada(parentesis, alReves);
const CON_SIGNO = nada(signo, conSigno);
const FALTA_UN_VALOR = 'Falta una expresión y hay *.';
const SOBRA_ALGO = 'Falta el final y hay dt.';

export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'por-escalones': [
    { ...BIEN, lee: [0, 1] },
    { ...BIEN, llamadas: 10, abiertas: entre(0, 10), hechos: ['p'], nuevo: 'p', lee: [0, 1] },
    {
      ...BIEN,
      llamadas: 10,
      abiertas: entre(0, 9),
      decide: 'sufijo',
      hechos: DE_P_VY,
      nuevo: 'campo',
      lee: [1, 4],
    },
    { ...BIEN, llamadas: 10, abiertas: entre(0, 6), decide: 'suma', hechos: DE_P_VY, lee: [5, 6] },
    {
      ...BIEN,
      llamadas: 14,
      abiertas: [...entre(0, 6), 10],
      decide: 'producto',
      hechos: [...DE_P_VY, 'G'],
      nuevo: 'G',
      lee: [7, 10],
    },
    {
      ...BIEN,
      llamadas: 17,
      abiertas: [...entre(0, 6), 10],
      decide: 'producto',
      hechos: DEL_PRODUCTO,
      nuevo: 'producto',
      sale: 'escalon',
      lee: [7, 13],
    },
    {
      ...BIEN,
      llamadas: 17,
      abiertas: entre(0, 6),
      decide: 'suma',
      hechos: nodosDe(bueno),
      nuevo: 'resta',
      sale: 'escalon',
    },
  ],
  'con-fuerzas': [
    { ...BIEN, filas: 2, vivas: [0, 1], hechos: DE_P_VY, lee: [5, 6] },
    { ...BIEN, filas: 3, vivas: [2], hechos: [...DE_P_VY, 'G'], nuevo: 'G', lee: [7, 8] },
    { ...BIEN, filas: 4, vivas: [2, 3], hechos: [...DE_P_VY, 'G'], lee: [9, 10] },
    {
      ...BIEN,
      filas: 5,
      vivas: [3, 4],
      hechos: DEL_PRODUCTO,
      nuevo: 'producto',
      sale: 'fila',
      lee: [11, 13],
    },
    { ...BIEN, filas: 5, vivas: [1], hechos: nodosDe(bueno), nuevo: 'resta', sale: 'fila' },
  ],
  'con-apuntes': [
    { ...BIEN, tiras: 1, encendidas: [0], hechos: DE_P_VY, lee: [0, 5] },
    { ...BIEN, tiras: 2, encendidas: [1], hechos: DE_P_VY, lee: [7, 13] },
    { ...BIEN, tiras: 2, encendidas: [1], hechos: DEL_PRODUCTO, nuevo: 'producto', sale: 'tira' },
    { ...BIEN, tiras: 3, encendidas: [2], hechos: DEL_PRODUCTO, lee: [0, 13] },
    { ...BIEN, tiras: 3, encendidas: [2], hechos: nodosDe(bueno), nuevo: 'resta', sale: 'tira' },
  ],
  'hacer-la-cuenta': [
    { ...BIEN, hechos: nodosDe(bueno), valores: { campo: '10', G: '10', dt: '0,1' } },
    {
      ...BIEN,
      hechos: nodosDe(bueno),
      nuevo: 'producto',
      valores: { campo: '10', G: '10', dt: '0,1', producto: '1' },
    },
    {
      ...BIEN,
      hechos: nodosDe(bueno),
      nuevo: 'resta',
      valores: { campo: '10', G: '10', dt: '0,1', producto: '1', resta: '9' },
    },
  ],
  'un-nombre-solo': [
    {
      ...nada(nombre, ARBOLES.nombre),
      llamadas: 10,
      abiertas: entre(0, 10),
      hechos: ['p'],
      nuevo: 'p',
      lee: [0, 1],
    },
    { ...nada(nombre, ARBOLES.nombre), filas: 1, vivas: [0], hechos: ['p'], nuevo: 'p', lee: [0, 1] },
    { ...nada(nombre, ARBOLES.nombre), tiras: 2, encendidas: [0, 1], hechos: ['p'], nuevo: 'p', lee: [0, 1] },
  ],
  'dos-restas': [
    {
      ...DE_IZQUIERDA,
      llamadas: 14,
      abiertas: entre(0, 6),
      decide: 'suma',
      hechos: ['a', 'b', 'otra'],
      nuevo: 'otra',
      sale: 'escalon',
      lee: [0, 5],
    },
    {
      ...DE_IZQUIERDA,
      llamadas: 18,
      abiertas: entre(0, 6),
      decide: 'suma',
      hechos: ['a', 'b', 'otra', 'c'],
      nuevo: 'c',
      lee: [6, 9],
    },
    {
      ...DE_IZQUIERDA,
      llamadas: 18,
      abiertas: entre(0, 6),
      decide: 'suma',
      hechos: nodosDe(porLaIzquierda),
      nuevo: 'resta',
      sale: 'escalon',
    },
    {
      ...DE_IZQUIERDA,
      llamadas: 18,
      hechos: nodosDe(porLaIzquierda),
      nuevo: 'resta',
      valores: { a: '10', b: '2', otra: '8', c: '5', resta: '3' },
    },
  ],
  'el-segundo-menos': [
    { ...DE_IZQUIERDA, filas: 3, vivas: [2], hechos: ['a', 'b'], nuevo: 'b', lee: [4, 5] },
    { ...DE_IZQUIERDA, filas: 4, vivas: [2, 3], hechos: ['a', 'b'], lee: [6, 7] },
    {
      ...DE_IZQUIERDA,
      filas: 5,
      vivas: [0, 4],
      hechos: ['a', 'b', 'otra'],
      nuevo: 'otra',
      lee: [6, 7],
    },
    {
      ...DE_IZQUIERDA,
      filas: 6,
      vivas: [4, 5],
      hechos: nodosDe(porLaIzquierda),
      nuevo: 'resta',
      sale: 'fila',
      lee: [8, 9],
    },
  ],
  'si-pidiera-60': [
    { ...DE_DERECHA, filas: 3, vivas: [2], hechos: ['a', 'b'], nuevo: 'b', lee: [4, 5] },
    { ...DE_DERECHA, filas: 4, vivas: [2, 3], hechos: ['a', 'b'], lee: [6, 7] },
    {
      ...DE_DERECHA,
      filas: 5,
      vivas: [3, 4],
      hechos: ['a', 'b', 'c', 'otra'],
      nuevo: 'otra',
      sale: 'fila',
      lee: [8, 9],
    },
    {
      ...DE_DERECHA,
      filas: 5,
      hechos: nodosDe(porLaDerecha),
      nuevo: 'resta',
      valores: { a: '10', b: '2', c: '5', otra: '−3', resta: '13' },
    },
  ],
  'escalones-cambiados': [
    { ...CAMBIADA, decide: 'producto' },
    {
      ...CAMBIADA,
      llamadas: 13,
      abiertas: entre(0, 7),
      decide: 'suma',
      hechos: [...DE_P_VY, 'G', 'resta'],
      nuevo: 'resta',
      sale: 'escalon',
      lee: [0, 9],
    },
    {
      ...CAMBIADA,
      llamadas: 17,
      abiertas: entre(0, 6),
      decide: 'producto',
      hechos: nodosDe(alReves),
      nuevo: 'producto',
      sale: 'escalon',
      lee: [9, 13],
    },
    {
      ...CAMBIADA,
      llamadas: 17,
      hechos: nodosDe(alReves),
      nuevo: 'producto',
      valores: { campo: '10', G: '10', resta: '0', dt: '0,1', producto: '0' },
    },
  ],
  'un-asterisco-flojo': [
    {
      ...FLOJA,
      filas: 4,
      vivas: [2, 3],
      hechos: [...DE_P_VY, 'G'],
      lee: [9, 10],
    },
    {
      ...FLOJA,
      filas: 5,
      vivas: [0, 4],
      hechos: [...DE_P_VY, 'G', 'resta'],
      nuevo: 'resta',
      lee: [9, 10],
    },
    { ...FLOJA, filas: 6, vivas: [4, 5], hechos: nodosDe(alReves), nuevo: 'producto', sale: 'fila' },
  ],
  'con-parentesis': [
    {
      ...ENTRE_PARENTESIS,
      llamadas: 20,
      abiertas: entre(0, 20),
      decide: 'primario',
      hechos: ['p'],
      nuevo: 'p',
      lee: [0, 2],
    },
    {
      ...ENTRE_PARENTESIS,
      llamadas: 24,
      abiertas: entre(0, 10),
      decide: 'primario',
      hechos: [...DE_P_VY, 'G', 'resta'],
      nuevo: 'resta',
      lee: [0, 10],
    },
    {
      ...ENTRE_PARENTESIS,
      llamadas: 27,
      abiertas: entre(0, 7),
      decide: 'producto',
      hechos: nodosDe(alReves),
      nuevo: 'producto',
      sale: 'escalon',
      lee: [11, 15],
    },
    { ...ENTRE_PARENTESIS, filas: 6, vivas: [0, 1], hechos: nodosDe(alReves), lee: [0, 10] },
    { ...ENTRE_PARENTESIS, llamadas: 27, filas: 6, hechos: nodosDe(alReves), nuevo: 'producto' },
  ],
  'dos-menos-seguidos': [
    { ...CON_SIGNO, lee: [5, 8] },
    {
      ...CON_SIGNO,
      llamadas: 15,
      abiertas: [...entre(0, 6), 10, 11],
      decide: 'unario',
      hechos: [...DE_P_VY, 'G', 'signo'],
      nuevo: 'signo',
      sale: 'escalon',
      lee: [7, 9],
    },
    {
      ...CON_SIGNO,
      filas: 4,
      vivas: [3],
      hechos: [...DE_P_VY, 'G', 'signo'],
      nuevo: 'signo',
      sale: 'fila',
      lee: [7, 9],
    },
    {
      ...CON_SIGNO,
      hechos: nodosDe(conSigno),
      nuevo: 'resta',
      valores: { campo: '10', G: '10', signo: '−10', resta: '20' },
    },
  ],
  'falta-un-lado': [
    {
      ...nada(sinLado),
      llamadas: 14,
      abiertas: [...entre(0, 6), ...entre(10, 14)],
      decide: 'primario',
      lee: [7, 8],
    },
    { ...nada(sinLado), filas: 3, vivas: [2], lee: [7, 8] },
    { ...nada(sinLado), llamadas: 14, filas: 3, lee: [7, 8], dice: FALTA_UN_VALOR },
    {
      ...nada(sinLado, soloElCampo),
      tiras: 3,
      encendidas: [1, 2],
      hechos: DE_P_VY,
      nuevo: 'campo',
      lee: [0, 5],
    },
  ],
  'falta-el-operador': [
    { ...nada(sinSigno), llamadas: 14, decide: 'expresion', lee: [9, 11] },
    { ...nada(sinSigno), filas: 3, vivas: [0], lee: [9, 11] },
    { ...nada(sinSigno), llamadas: 14, filas: 3, lee: [9, 11], dice: SOBRA_ALGO },
    {
      ...nada(sinSigno, sinDt),
      tiras: 3,
      encendidas: [2],
      hechos: nodosDe(sinDt),
      nuevo: 'resta',
      lee: [0, 9],
    },
  ],
  'la-misma-pregunta': [
    { ...BIEN, tiras: 3, encendidas: [2], lee: [0, 13] },
    { ...BIEN, tiras: 3, encendidas: [], corre: 'atras' },
    { ...BIEN, tiras: 3, encendidas: [2], corre: 'salta' },
  ],
};
export const delCaso = pasosDe(PASOS);
