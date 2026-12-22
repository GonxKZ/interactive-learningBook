/**
 * La escena: un dibujo ya compuesto, medido y comprobado, como datos.
 *
 * El autor escribe el dibujo con las primitivas del juego (`primitivas.tsx`); al construir se compone
 * en esta escena (`componer.ts`), que no depende de nada del navegador ni de Node, y de ella sale el
 * SVG (`pintar.tsx`). Una isla de laboratorio puede recibir una escena compuesta al construir y pintarla
 * en el navegador sin volver a medir nada.
 *
 * Todas las coordenadas son las del lienzo: una unidad es un píxel CSS cuando el dibujo se ve a su
 * tamaño de diseño.
 */
import type { Caja, Punto } from '#dominio/anatomia/geometria.ts';
import type { Punta } from '#dominio/anatomia/trazado.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { CategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';

export type Letra = 'interfaz' | 'texto' | 'codigo';

/**
 * Relleno de una superficie. Los volúmenes del libro se distinguen por su trama, como los materiales
 * en un corte técnico; `lisa` es papel, `hundida` el papel un tono más oscuro.
 */
export type Trama =
  | 'lisa'
  | 'hundida'
  | 'diagonal'
  | 'diagonal-inversa'
  | 'cruzada'
  | 'horizontal'
  | 'vertical'
  | 'puntos'
  | 'ladrillo'
  | 'acento';

export const TRAMAS: readonly Trama[] = [
  'lisa',
  'hundida',
  'diagonal',
  'diagonal-inversa',
  'cruzada',
  'horizontal',
  'vertical',
  'puntos',
  'ladrillo',
  'acento',
];

/** Una línea de texto ya medida, con su línea base. */
export interface Renglon {
  readonly texto: string;
  readonly x: number;
  readonly base: number;
  readonly ancho: number;
}

export interface RotuloEnEscena {
  readonly tipo: 'rotulo';
  /** Pieza a la que nombra; `null` si es una nota del dibujo. */
  readonly para: IdPieza | null;
  readonly letra: Letra;
  readonly peso: number;
  /** Cuerpo en unidades del lienzo, ya multiplicado por la escala de los grupos que lo contienen. */
  readonly cuerpo: number;
  readonly renglones: readonly Renglon[];
  readonly ancla: 'start' | 'middle' | 'end';
  readonly caja: Caja;
  /** Rótulo principal de su pieza, con su número de la leyenda delante. */
  readonly numero: number | null;
  /** Línea de llamada desde la pieza, si el rótulo está fuera de ella. */
  readonly llamada: { readonly desde: Punto; readonly hasta: Punto } | null;
  readonly clase: 'nombre' | 'detalle' | 'nota' | 'celda' | 'cota' | 'verbo';
}

export interface FormaEnEscena {
  readonly tipo: 'forma';
  readonly forma: 'rectangulo' | 'elipse';
  readonly caja: Caja;
  readonly esquinas: number;
  readonly trama: Trama;
  readonly linea: CategoriaEpistemica | 'ninguna';
  /** Forma propia de una pieza: la que se ilumina al señalarla. */
  readonly dePieza: boolean;
}

export interface TrazoEnEscena {
  readonly tipo: 'trazo';
  readonly puntos: readonly [Punto, Punto, ...Punto[]];
  readonly linea: CategoriaEpistemica;
  readonly grosor: number;
  readonly inicio: Punta;
  readonly fin: Punta;
  readonly clase: 'flecha' | 'bus' | 'cota' | 'llave' | 'lupa' | 'corte' | 'guia';
}

export interface CurvaEnEscena {
  readonly tipo: 'curva';
  /** Datos de un `path` de SVG, ya en coordenadas del lienzo. */
  readonly d: string;
  readonly linea: CategoriaEpistemica;
  readonly grosor: number;
  readonly clase: 'llave' | 'lupa';
}

export interface PiezaEnEscena {
  readonly tipo: 'pieza';
  readonly id: IdPieza;
  /** Pieza dibujada más cercana que la envuelve. */
  readonly dentroDe: IdPieza | null;
  /** Uno para las piezas de primer nivel. */
  readonly nivel: number;
  readonly caja: Caja;
  /** Escala acumulada de los grupos que la contienen. */
  readonly escala: number;
  readonly hijos: readonly ElementoDeEscena[];
}

export interface CapaEnEscena {
  readonly tipo: 'capa';
  readonly nombre: string;
  readonly hijos: readonly ElementoDeEscena[];
}

export type ElementoDeEscena =
  RotuloEnEscena | FormaEnEscena | TrazoEnEscena | CurvaEnEscena | PiezaEnEscena | CapaEnEscena;

export interface Escena {
  readonly ancho: number;
  readonly alto: number;
  readonly titulo: string;
  readonly descripcion: string;
  readonly elementos: readonly ElementoDeEscena[];
}

/** Todas las piezas de la escena, de fuera adentro y en el orden en que se dibujan. */
export function piezasDe(elementos: readonly ElementoDeEscena[]): readonly PiezaEnEscena[] {
  return elementos.flatMap((elemento): readonly PiezaEnEscena[] => {
    if (elemento.tipo === 'pieza') return [elemento, ...piezasDe(elemento.hijos)];
    if (elemento.tipo === 'capa') return piezasDe(elemento.hijos);
    return [];
  });
}

/** Todos los rótulos de la escena, estén donde estén. */
export function rotulosDe(elementos: readonly ElementoDeEscena[]): readonly RotuloEnEscena[] {
  return elementos.flatMap((elemento): readonly RotuloEnEscena[] => {
    if (elemento.tipo === 'rotulo') return [elemento];
    if (elemento.tipo === 'pieza' || elemento.tipo === 'capa') return rotulosDe(elemento.hijos);
    return [];
  });
}
