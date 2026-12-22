/**
 * Qué hace una caché con su copia de una línea en cada protocolo: la tabla que mueve el motor y la que se
 * enseña en pantalla, que es la misma.
 *
 * Fuente: Nagarajan, Sorin, Hill y Wood, «A Primer on Memory Consistency and Cache Coherence», 2.ª ed.
 * (2020), tablas 7.5 (MSI), 7.11 (MESI), 7.14 (el estado O) y 8.3 (MESI con directorio). Aquí cada petición
 * acaba antes de que empiece la siguiente, así que no hacen falta sus estados de paso. El libro no trae una
 * tabla con los cinco estados: MOESI junta la fila de E de la 7.11 con las de M y O de la 7.14.
 *
 * Hay dos casillas que no son las suyas. Al echar una línea en E o en O, sus tablas mandan PutM para ser más
 * cortas (§7.3.3 y §7.4.3). Aquí mandan PutE y PutO, dos mensajes de la tabla 6.4 del mismo libro.
 */

export const PROTOCOLOS = ['msi', 'mesi', 'moesi', 'directorio'] as const;
export type Protocolo = (typeof PROTOCOLOS)[number];

/** De la que más permite a la que menos: modificada, en propiedad, exclusiva, compartida e inválida. */
export const ESTADOS = ['M', 'O', 'E', 'S', 'I'] as const;
export type EstadoDeCopia = (typeof ESTADOS)[number];

export type Peticion = 'GetS' | 'GetM';
export type Devolucion = 'PutM' | 'PutO' | 'PutE' | 'PutS';
export type Destino = 'quien-la-pide' | 'la-memoria';

/** Lo que hace una caché cuando su núcleo quiere usar la línea, o cuando le hace falta el sitio. */
export interface CasillaPropia {
  /** Lo que tiene que mandar antes; `null` si le basta con lo que tiene. */
  readonly mensaje: Peticion | Devolucion | null;
  readonly queda: EstadoDeCopia;
  /** En qué queda si, además, ninguna otra caché tiene la línea. */
  readonly siEstaSola?: EstadoDeCopia;
  /** Si el mensaje lleva dentro la línea. */
  readonly conLaLinea: boolean;
}

/** Lo que hace una caché cuando es otro núcleo quien pide la línea. */
export interface CasillaAjena {
  readonly queda: EstadoDeCopia;
  /** A quién se la manda. Vacío si no contesta. */
  readonly manda: readonly Destino[];
}

export interface Fila {
  readonly leer: CasillaPropia;
  readonly escribir: CasillaPropia;
  readonly echar: CasillaPropia;
  readonly GetS: CasillaAjena;
  readonly GetM: CasillaAjena;
}
export type Columna = keyof Fila;
export const PROPIOS = ['leer', 'escribir', 'echar'] as const;
export const AJENOS = ['GetS', 'GetM'] as const;

export type Tabla = Readonly<Partial<Record<EstadoDeCopia, Fila>>> & { readonly I: Fila };

const sinAvisar = (queda: EstadoDeCopia): CasillaPropia => ({ mensaje: null, queda, conLaLinea: false });
const pidiendo = (mensaje: Peticion, queda: EstadoDeCopia): CasillaPropia => ({
  mensaje,
  queda,
  conLaLinea: false,
});
const devolviendo = (mensaje: Devolucion, conLaLinea: boolean): CasillaPropia => ({
  mensaje,
  queda: 'I',
  conLaLinea,
});
const callada = (queda: EstadoDeCopia): CasillaAjena => ({ queda, manda: [] });
const mandando = (queda: EstadoDeCopia, ...manda: readonly Destino[]): CasillaAjena => ({ queda, manda });

const M: Fila = {
  leer: sinAvisar('M'),
  escribir: sinAvisar('M'),
  echar: devolviendo('PutM', true),
  GetS: mandando('S', 'quien-la-pide', 'la-memoria'),
  GetM: mandando('I', 'quien-la-pide'),
};
const S: Fila = {
  leer: sinAvisar('S'),
  escribir: pidiendo('GetM', 'M'),
  echar: sinAvisar('I'),
  GetS: callada('S'),
  GetM: callada('I'),
};
const I: Fila = {
  leer: pidiendo('GetS', 'S'),
  escribir: pidiendo('GetM', 'M'),
  echar: sinAvisar('I'),
  GetS: callada('I'),
  GetM: callada('I'),
};
const E: Fila = {
  leer: sinAvisar('E'),
  escribir: sinAvisar('M'),
  echar: devolviendo('PutE', false),
  GetS: mandando('S', 'quien-la-pide', 'la-memoria'),
  GetM: mandando('I', 'quien-la-pide'),
};
const O: Fila = {
  leer: sinAvisar('O'),
  escribir: pidiendo('GetM', 'M'),
  echar: devolviendo('PutO', true),
  GetS: mandando('O', 'quien-la-pide'),
  GetM: mandando('I', 'quien-la-pide'),
};
/** Con el estado E, quien lee una línea que nadie más tiene se la queda para él solo. */
const conExclusiva: Fila = { ...I, leer: { ...I.leer, siEstaSola: 'E' } };

export const TABLAS: Readonly<Record<Protocolo, Tabla>> = {
  msi: { M, S, I },
  mesi: { M, E, S, I: conExclusiva },
  moesi: { M: { ...M, GetS: mandando('O', 'quien-la-pide') }, O, E, S, I: conExclusiva },
  directorio: { M, E, S: { ...S, echar: devolviendo('PutS', false) }, I: conExclusiva },
};

/** Los estados que tiene un protocolo, en el orden en que se enseñan. */
export const estadosDe = (protocolo: Protocolo): readonly EstadoDeCopia[] =>
  ESTADOS.filter((estado) => TABLAS[protocolo][estado] !== undefined);

/** La fila de un estado. Uno que el protocolo no tiene se trata como si la copia no valiera. */
export const filaDe = (protocolo: Protocolo, estado: EstadoDeCopia): Fila =>
  TABLAS[protocolo][estado] ?? TABLAS[protocolo].I;

/** Los estados en los que se puede leer sin pedir nada. */
export const sePuedeLeer = (estado: EstadoDeCopia): boolean => estado !== 'I';

/** Los estados en los que ninguna otra caché puede tener la línea. */
export const estaSola = (estado: EstadoDeCopia): boolean => estado === 'M' || estado === 'E';

/** Los estados en los que es esta caché, y no la memoria, quien responde de la línea. */
export const responde = (estado: EstadoDeCopia): boolean => estaSola(estado) || estado === 'O';
