/**
 * Primitivas del juego de dibujo.
 *
 * Un dibujo se escribe en JSX con estas piezas y se compone al construir con `componer()`, que lo mide,
 * lo comprueba entero y lo convierte en SVG. Ninguna se pinta por sí sola: son etiquetas con tipos, y
 * pintarlas fuera de `componer()` es un error que se avisa enseguida.
 *
 * Las coordenadas de cada primitiva son relativas a su contenedor: la esquina superior izquierda del
 * bloque o grupo que la envuelve es (0, 0). Así un bloque se mueve con todo lo que lleva dentro.
 */
import type { ReactNode } from 'react';
import type { Punto } from '#dominio/anatomia/geometria.ts';
import type { Punta } from '#dominio/anatomia/trazado.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { CategoriaEpistemica } from '#dominio/epistemologia/categoria.ts';
import type { Letra, Trama } from './escena.ts';

function soloAlComponer(nombre: string): never {
  throw new Error(`<${nombre}> solo tiene sentido dentro de un dibujo que se compone con componer()`);
}

export interface PropsLienzo {
  readonly ancho: number;
  readonly alto: number;
  /** Qué representa, en una frase: lo lee quien no ve el dibujo. */
  readonly titulo: string;
  readonly descripcion: string;
  readonly children?: ReactNode;
}

/** Raíz de todo dibujo. */
export function Lienzo(_: PropsLienzo): never {
  return soloAlComponer('Lienzo');
}

export interface PropsBloque {
  /** Pieza de la anatomía que este bloque dibuja. */
  readonly pieza?: IdPieza;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  /** Nombre que se escribe dentro. Si no cabe, el componer avisa: no se recorta nunca. */
  readonly rotulo?: string;
  /** Segunda línea, más pequeña: «32 KiB · 8 vías». */
  readonly detalle?: string;
  /** Cuerpo del rótulo; por defecto depende de lo hondo que esté la pieza. */
  readonly cuerpo?: number;
  /** Dónde va el rótulo: arriba a la izquierda (deja sitio a las partes) o en el centro. */
  readonly alinear?: 'arriba' | 'centro';
  /** Fuera de la pieza, unido por una línea de llamada, cuando la pieza es demasiado pequeña. */
  readonly llamada?: boolean;
  readonly trama?: Trama;
  /** Clase de verdad de lo dibujado: decide el tipo de línea. */
  readonly linea?: CategoriaEpistemica;
  readonly esquinas?: number;
  readonly forma?: 'rectangulo' | 'elipse';
  readonly children?: ReactNode;
}

/** Un rectángulo con nombre: la forma básica de una pieza. */
export function Bloque(_: PropsBloque): never {
  return soloAlComponer('Bloque');
}

export interface PropsGrupo {
  readonly pieza?: IdPieza;
  readonly x?: number;
  readonly y?: number;
  /** Las partes de una pieza pueden dibujarse a menor escala: se leen al acercarse. */
  readonly escala?: number;
  readonly children?: ReactNode;
}

/** Desplaza y escala lo que contiene. Con `pieza`, lo marca como una pieza sin forma propia. */
export function Grupo(_: PropsGrupo): never {
  return soloAlComponer('Grupo');
}

export interface PropsCeldas {
  readonly pieza?: IdPieza;
  readonly x: number;
  readonly y: number;
  readonly filas: number;
  readonly columnas: number;
  /** Medidas de cada celda. */
  readonly ancho: number;
  readonly alto: number;
  /** Texto de cada celda, en letra de código y centrado; `null` la deja vacía. */
  readonly texto?: (fila: number, columna: number) => string | null;
  /** Una celda puede ser una pieza por sí misma. */
  readonly piezaDe?: (fila: number, columna: number) => IdPieza | null;
  readonly trama?: (fila: number, columna: number) => Trama | null;
  readonly cuerpo?: number;
  readonly linea?: CategoriaEpistemica;
}

/** Una matriz de celdas iguales: conjuntos y vías de una caché, bytes de una línea, entradas de una tabla. */
export function Celdas(_: PropsCeldas): never {
  return soloAlComponer('Celdas');
}

export interface PropsRotulo {
  readonly x: number;
  readonly y: number;
  readonly texto: string;
  readonly letra?: Letra;
  readonly peso?: number;
  readonly cuerpo?: number;
  /** El punto (x, y) es el principio, el centro o el final de la línea base del primer renglón. */
  readonly ancla?: 'inicio' | 'medio' | 'fin';
  /** Anchura a partir de la cual el texto pasa a otro renglón. */
  readonly anchoMaximo?: number;
  /** Pieza a la que nombra, si es una llamada a ella. */
  readonly para?: IdPieza;
}

/** Texto libre: notas, nombres de ejes, títulos de una zona. */
export function Rotulo(_: PropsRotulo): never {
  return soloAlComponer('Rotulo');
}

export interface PropsFlecha {
  readonly puntos: readonly [Punto, Punto, ...Punto[]];
  readonly inicio?: Punta;
  readonly fin?: Punta;
  readonly linea?: CategoriaEpistemica;
  readonly grosor?: number;
  /** Texto junto al tramo más largo. */
  readonly rotulo?: string;
}

/** Un trazo con puntas: un camino de datos, una señal, una consecuencia. */
export function Flecha(_: PropsFlecha): never {
  return soloAlComponer('Flecha');
}

export interface PropsBus {
  readonly puntos: readonly [Punto, Punto, ...Punto[]];
  /** Anchura del bus tal como se escribe: «256 bits», «32 B/ciclo». */
  readonly anchura: string;
  readonly linea?: CategoriaEpistemica;
  readonly fin?: Punta;
  readonly inicio?: Punta;
}

/** Un camino ancho de datos, con la barra inclinada y su anchura escrita, como en un esquema. */
export function Bus(_: PropsBus): never {
  return soloAlComponer('Bus');
}

export interface PropsCota {
  readonly desde: Punto;
  readonly hasta: Punto;
  readonly texto: string;
  /** Distancia entre lo medido y la línea de cota, hacia fuera. Negativa la pone al otro lado. */
  readonly separacion?: number;
  readonly linea?: CategoriaEpistemica;
}

/** Línea de cota con sus dos topes y la medida en medio: «64 bytes», «12 bits». */
export function Cota(_: PropsCota): never {
  return soloAlComponer('Cota');
}

export interface PropsLlave {
  readonly x: number;
  readonly y: number;
  readonly largo: number;
  /** Hacia dónde apunta el pico de la llave, que es donde va el texto. */
  readonly lado: 'izquierda' | 'derecha' | 'arriba' | 'abajo';
  readonly texto: string;
  readonly linea?: CategoriaEpistemica;
}

/** Llave que agrupa varias cosas bajo un nombre. */
export function Llave(_: PropsLlave): never {
  return soloAlComponer('Llave');
}

export interface PropsLupa {
  /** Zona que se amplía, en coordenadas del contenedor. */
  readonly zona: { readonly x: number; readonly y: number; readonly ancho: number; readonly alto: number };
  /** Dónde se dibuja la ampliación. */
  readonly detalle: { readonly x: number; readonly y: number; readonly ancho: number; readonly alto: number };
  readonly texto?: string;
}

/** Une una zona pequeña con su ampliación, como el círculo de detalle de un plano. */
export function Lupa(_: PropsLupa): never {
  return soloAlComponer('Lupa');
}

export interface PropsCorte {
  readonly desde: Punto;
  readonly hasta: Punto;
  /** Letra del corte: «A» se lee «corte A–A». */
  readonly nombre: string;
}

/** Línea de corte: dice por dónde se ha cortado lo que se ve en sección. */
export function Corte(_: PropsCorte): never {
  return soloAlComponer('Corte');
}

export interface PropsCapa {
  /** Nombre que se lee en el selector de capas: «Rutas de datos». */
  readonly nombre: string;
  readonly children?: ReactNode;
}

/** Elementos que se pueden mostrar u ocultar juntos. */
export function Capa(_: PropsCapa): never {
  return soloAlComponer('Capa');
}
