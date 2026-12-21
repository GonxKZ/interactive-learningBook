/**
 * Las tramas de los ocho volúmenes. En un plano de taller cada material cortado lleva su rayado;
 * aquí cada volumen, que es un estrato del libro, lleva el suyo. Se distinguen por la forma, así que
 * funcionan en blanco y negro, impresas y para quien no distingue los colores.
 *
 * Cada dibujo ocupa una tesela de PASO_DE_TRAMA × PASO_DE_TRAMA unidades y se repite sin costuras.
 * No lleva color: usa `currentColor`, y el color lo pone quien la usa.
 */
import type { NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';

export const PASO_DE_TRAMA = 8;

export interface Trama {
  readonly volumen: NumeroDeVolumen;
  readonly nombre: string;
  readonly evoca: string;
  /** Contenido SVG de la tesela, sin el elemento `<svg>`. */
  readonly dibujo: string;
}

const trazo = (d: string, grosor = 1): string =>
  `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${grosor}"/>`;

/** Diagonal que sube hacia la derecha, con los trozos de las esquinas para que empalme con la vecina. */
const SUBE = 'M0 8L8 0M-1 1L1-1M7 9L9 7';
const BAJA = 'M0 0L8 8M-1 7L1 9M7-1L9 1';

export const TRAMAS: readonly Trama[] = [
  {
    volumen: 1,
    nombre: 'puntos',
    evoca: 'la red de átomos de un cristal de silicio',
    dibujo:
      '<circle cx="2" cy="2" r="1.15" fill="currentColor"/><circle cx="6" cy="6" r="1.15" fill="currentColor"/>',
  },
  {
    volumen: 2,
    nombre: 'horizontales',
    evoca: 'páginas de memoria apiladas',
    dibujo: trazo('M0 1.5H8M0 5.5H8', 0.85),
  },
  {
    volumen: 3,
    nombre: 'diagonales',
    evoca: 'el rayado de una pieza cortada en un plano',
    dibujo: trazo(SUBE),
  },
  {
    volumen: 4,
    nombre: 'rayado cruzado',
    evoca: 'el metal, al que C y C++ trabajan pegados',
    dibujo: trazo(`${SUBE}${BAJA}`, 0.8),
  },
  {
    volumen: 5,
    nombre: 'contradiagonales',
    evoca: 'el mismo corte visto desde otro paradigma',
    dibujo: trazo(BAJA),
  },
  {
    volumen: 6,
    nombre: 'cuadrícula',
    evoca: 'celdas iguales en fila, como una tabla o un array',
    dibujo: trazo('M0 .5H8M.5 0V8'),
  },
  {
    volumen: 7,
    nombre: 'ladrillos',
    evoca: 'sistemas levantados pieza a pieza',
    dibujo: trazo('M0 .5H8M0 4.5H8M.5 .5V4.5M4.5 4.5V8', 0.8),
  },
  {
    volumen: 8,
    nombre: 'verticales',
    evoca: 'miles de hilos que avanzan a la vez',
    dibujo: trazo('M1.5 0V8M5.5 0V8', 0.85),
  },
];

export function svgDeTrama({ dibujo }: Trama): string {
  const lado = PASO_DE_TRAMA;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">${dibujo}</svg>`;
}

/** La tesela como imagen para `mask-image`: lo que dibuja deja pasar el color de fondo del elemento. */
export function urlDeTrama(trama: Trama): string {
  // Comillas simples, como las deja Prettier; encodeURIComponent no las escapa, pero la tesela no las usa.
  return `url('data:image/svg+xml,${encodeURIComponent(svgDeTrama(trama))}')`;
}

/** Las propiedades `--trama-vN` que tramas.css declara. */
export function cssDeTramas(): string {
  return [
    ':root {',
    ...TRAMAS.map((trama) => `  --trama-v${trama.volumen}: ${urlDeTrama(trama)};`),
    '}',
  ].join('\n');
}
