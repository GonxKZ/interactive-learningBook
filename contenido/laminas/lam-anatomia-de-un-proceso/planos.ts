/**
 * Dónde está cada cosa de cada proceso. Los dos se dibujan con lo mismo, y lo que cambia de uno a otro es su plano: el del
 * 6 ocupa la izquierda, con todas sus tarjetas, y el del 7 la derecha, con las que `fork` le rellena.
 */
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import type { Parte, Proceso } from './casos.ts';
import { EN_LA_TARJETA, ESCALON, siEsta } from './solidos.ts';
import type { Pieza } from './solidos.ts';

export type Quien = '6' | '7';

/** El centro de algo a lo ancho, y lo que mide. */
export type Tramo = readonly [x: number, ancho: number];
export type Tarjeta =
  | 'senales'
  | 'estado'
  | 'registros-guardados'
  | 'tablas'
  | 'numero'
  | 'padre'
  | 'dueno'
  | 'carpeta'
  | 'limites';

export interface Plano {
  readonly quien: Quien;
  readonly memoria: Tramo;
  readonly instrucciones: Tramo;
  readonly monton: Tramo;
  readonly biblioteca: Tramo;
  /** La del 7 es más baja, porque está pegada a su pila y la taparía. */
  readonly altoDeLaBiblioteca: number;
  readonly pila: Tramo;
  /** De centro a centro de dos letras de la palabra, y lo que mide cada una. */
  readonly letras: readonly [paso: number, lado: number];
  /** Cuánto más pequeña es su letra que la del 6. */
  readonly letra: number;
  readonly tarjetas: Readonly<Partial<Record<Tarjeta, Tramo>>>;
  readonly tabla: Tramo;
  /** Por dónde baja el hilo de la siguiente instrucción, entre las instrucciones y el montón. */
  readonly pasillo: number;
}

export const PLANO_DEL_6: Plano = {
  quien: '6',
  memoria: [-4.9, 30.2],
  instrucciones: [-16.4, 6.6],
  monton: [-7.8, 9.2],
  biblioteca: [0.2, 6],
  altoDeLaBiblioteca: 1.5,
  pila: [6.75, 6.3],
  letras: [1.6, 1.3],
  letra: 1,
  tarjetas: {
    senales: [-16, 7.4],
    estado: [-9.9, 4.2],
    'registros-guardados': [-4.85, 5.3],
    tablas: [0.5, 4.6],
    numero: [-17.85, 3.7],
    padre: [-13.7, 4],
    dueno: [-9.25, 4.3],
    carpeta: [-4.65, 4.3],
    limites: [0.35, 5.1],
  },
  tabla: [7.05, 6.3],
  pasillo: -12.75,
};
export const PLANO_DEL_7: Plano = {
  quien: '7',
  memoria: [31.2, 17.4],
  instrucciones: [24.95, 4.7],
  monton: [31, 6.6],
  biblioteca: [35.65, 1.9],
  altoDeLaBiblioteca: 0.5,
  pila: [38.25, 2.7],
  letras: [1.22, 1.1],
  letra: 0.85,
  tarjetas: {
    tablas: [29.15, 3.1],
    'registros-guardados': [33.55, 5.2],
    estado: [38.1, 3.4],
    numero: [29.45, 3.7],
    padre: [33.35, 3.7],
    carpeta: [37.6, 4.4],
  },
  tabla: [24.95, 4.7],
  pasillo: 27.5,
};

/* ---- Sitios ---- */

/** El centro y el fondo de lo que hay encima del escalón. */
export const DE_LA_MEMORIA = { z: -8.95, fondo: 6.3 } as const;
/** Las dos hileras de tarjetas de la ficha. Entre una y otra cabe un hilo. */
const HILERAS = { detras: { z: 0.65, fondo: 5.6 }, delante: { z: 7.25, fondo: 5.9 } } as const;
export const ENTRE_HILERAS = 3.87;
const DETRAS: ReadonlySet<Tarjeta> = new Set(['senales', 'estado', 'registros-guardados', 'tablas']);
export const hileraDe = (cual: Tarjeta): { readonly z: number; readonly fondo: number } =>
  DETRAS.has(cual) ? HILERAS.detras : HILERAS.delante;

/** Un punto encima de una tarjeta, contando desde su centro. */
export const enLaTarjeta = (plano: Plano, cual: Tarjeta, dx = 0, dz = 0): V3 => [
  (plano.tarjetas[cual]?.[0] ?? 0) + dx,
  EN_LA_TARJETA,
  hileraDe(cual).z + dz,
];

export const FILAS_DE_LA_TABLA = [0, 1, 2, 3, 4, 5] as const;
export const zDeLaFila = (fila: number): number => 0.35 + fila * 2;

/** Dónde va cada renglón de las instrucciones, contando desde su centro. */
export const zDelRenglon = (renglon: number): number => (renglon - 1.5) * 1.5;
export const enElRenglon = ({ instrucciones: [x, ancho] }: Plano, renglon: number): V3 => [
  x + ancho / 2 - 0.45,
  ESCALON + 0.5,
  DE_LA_MEMORIA.z + zDelRenglon(renglon),
];

/** Los tres registros que se dibujan, en el orden en que van en el procesador y en la ficha. */
export const REGISTROS = [
  { cual: 'siguiente', nombre: 'rip' },
  { cual: 'cima', nombre: 'rsp' },
  { cual: 'resultado', nombre: 'rax' },
] as const;
/** Lo que mide el papel en el que va el valor de uno. Es el mismo en los dos sitios: lo que se guarda es una copia. */
export const DE_UN_VALOR = { ancho: 3.6, fondo: 1.3 } as const;
/** Dónde va cada registro en su tarjeta, contando desde el centro. */
export const zDelHueco = (fila: number): number => -2.15 + fila * 1.4;
/** El hueco de cada registro en la ficha, pegado a la derecha para que quepa su nombre. */
export const enSuHueco = (plano: Plano, fila: number): V3 => {
  const [, ancho] = plano.tarjetas['registros-guardados'] ?? [0, 0];
  const dx = (ancho - DE_UN_VALOR.ancho) / 2 - 0.1;
  const [x, y, z] = enLaTarjeta(plano, 'registros-guardados', dx, zDelHueco(fila));
  return [x, y + 0.06, z];
};

/** Cada llamada que está a medias, de la primera a la última. */
export const enLaPila = ({ pila: [x] }: Plano, cual: number): V3 => [
  x,
  ESCALON + 0.2 + cual * 0.28,
  -10.85 + cual * 1.4,
];

/** Dónde va cada letra de la palabra mientras está en el búfer. */
export const enElBufer = ({ monton: [x], letras: [paso] }: Plano, letra: number): V3 => [
  x + (letra - 2) * paso,
  ESCALON + 0.65,
  -10.55,
];

/* ---- De quién es cada papel ---- */

/** Del hijo se señalan cuatro cosas, y no cada parte: todo lo que tiene es una copia de lo que ya está contado. */
const DEL_HIJO: Readonly<Record<string, string>> = {
  memoria: 'hijo/memoria',
  descriptores: 'hijo/descriptores',
  'registros-guardados': 'hijo/registros',
};
const POR_QUIEN: Readonly<Record<Quien, (pieza: string) => string>> = {
  '6': (pieza) => pieza,
  '7': (pieza) => {
    const [conjunto = '', parte = ''] = pieza.split('/');
    return DEL_HIJO[conjunto === 'ficha' ? parte : conjunto] ?? 'hijo';
  },
};
export const suPieza = (quien: Quien, pieza: string): string => POR_QUIEN[quien](pieza);

export interface Dibujar {
  readonly plano: Plano;
  readonly de: Proceso;
  /** Lo que todavía no ha nacido espera dentro de lo mismo del padre. Lo que ha terminado se queda en su sitio. */
  readonly donde: (uno: Solido) => V3;
}

type Hacer<T> = (id: (nombre: string) => string, pieza: (cual: string) => Pieza) => T;
/** Los papeles de un proceso, que se ven si el proceso tiene ya esa parte. */
export const suyos =
  ({ plano: { quien }, de, donde }: Dibujar, parte: Parte) =>
  (esta: boolean, hacer: Hacer<readonly Solido[]>): readonly Solido[] =>
    hacer(
      (nombre) => `${nombre}-${quien}`,
      (cual) => suPieza(quien, cual),
    ).map((uno) => siEsta(esta && de.tiene[parte], uno, donde(uno)));
/** Y uno solo. */
export const suyo =
  ({ plano: { quien }, de, donde }: Dibujar, parte: Parte) =>
  (esta: boolean, hacer: Hacer<Solido>): Solido => {
    const uno = hacer(
      (nombre) => `${nombre}-${quien}`,
      (cual) => suPieza(quien, cual),
    );
    return siEsta(esta && de.tiene[parte], uno, donde(uno));
  };
