/**
 * Dónde va cada cosa: de la caja a los píxeles y de las direcciones de memoria a los píxeles. No sabe de
 * colores ni de grosores, que están en `tinta.ts` y `lienzo.ts`, ni de quién lo dibuja: valen lo mismo para el
 * SVG que sale en el HTML y para el lienzo que lo continúa.
 */
import { BYTES_POR_LINEA, type Campo } from '#dominio/particulas/memoria.ts';
import type { Trama } from './grabado.ts';

export interface Rectangulo {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

export type Punto = readonly [number, number];

/** La caja dibujada: un cuadrado en el que `escala` píxeles son una unidad. En la caja, la y crece hacia arriba. */
export interface PlanoDeLaCaja {
  readonly marco: Rectangulo;
  readonly lado: number;
  readonly escala: number;
}

export function planoDeLaCaja(marco: Rectangulo, lado: number): PlanoDeLaCaja {
  return { marco, lado, escala: marco.ancho / lado };
}

export const aPantalla = ({ marco, escala }: PlanoDeLaCaja, x: number, y: number): Punto => [
  marco.x + x * escala,
  marco.y + marco.alto - y * escala,
];

export const aLaCaja = ({ marco, escala }: PlanoDeLaCaja, px: number, py: number): Punto => [
  (px - marco.x) / escala,
  (marco.y + marco.alto - py) / escala,
];

/** El rectángulo de una celda. Las de la última fila y la última columna llegan hasta la pared. */
export function celdaEnPantalla(plano: PlanoDeLaCaja, celda: number, celdasPorLado: number): Rectangulo {
  const columna = celda % celdasPorLado;
  const fila = (celda - columna) / celdasPorLado;
  const fin = (n: number): number => (n === celdasPorLado - 1 ? plano.lado : n + 1);
  const [x, y] = aPantalla(plano, columna, fin(fila));
  const [derecha, abajo] = aPantalla(plano, fin(columna), fila);
  return { x, y, ancho: derecha - x, alto: abajo - y };
}

/** La memoria dibujada: líneas de 64 bytes, de arriba abajo y, si no caben, en varias columnas. */
export interface PlanoDeLaMemoria {
  readonly marco: Rectangulo;
  readonly columnas: number;
  readonly lineasPorColumna: number;
  /** De una línea a la siguiente, con el hueco que las separa. */
  readonly pasoAncho: number;
  readonly pasoAlto: number;
  readonly anchoDeLinea: number;
  readonly altoDeLinea: number;
}

/** Más finas no se distinguen, y más altas parecen botones. */
const ALTO_MINIMO = 3;
const ALTO_MAXIMO = 15;

/**
 * Reparte el marco entre las líneas que hagan falta en la versión que más ocupa. Con la misma escala para
 * todas, cambiar de versión enseña a simple vista cuánta memoria se ahorra.
 */
export function planoDeLaMemoria(marco: Rectangulo, lineas: number): PlanoDeLaMemoria {
  const caben = Math.max(1, Math.floor(marco.alto / ALTO_MINIMO));
  const columnas = Math.ceil(lineas / caben);
  const lineasPorColumna = Math.ceil(lineas / columnas);
  const pasoAlto = Math.min(ALTO_MAXIMO, marco.alto / lineasPorColumna);
  const separacion = columnas === 1 ? 0 : Math.min(10, marco.ancho / columnas / 5);
  const pasoAncho = (marco.ancho + separacion) / columnas;
  return {
    marco,
    columnas,
    lineasPorColumna,
    pasoAncho,
    pasoAlto,
    anchoDeLinea: pasoAncho - separacion,
    altoDeLinea: pasoAlto - Math.min(2, pasoAlto / 3),
  };
}

export function lineaEnPantalla(plano: PlanoDeLaMemoria, linea: number): Rectangulo {
  const fila = linea % plano.lineasPorColumna;
  const columna = (linea - fila) / plano.lineasPorColumna;
  return {
    x: plano.marco.x + columna * plano.pasoAncho,
    y: plano.marco.y + fila * plano.pasoAlto,
    ancho: plano.anchoDeLinea,
    alto: plano.altoDeLinea,
  };
}

/** La dirección del byte dibujado en un punto, o `null` si el punto cae fuera del dibujo o entre dos líneas. */
export function direccionEn(plano: PlanoDeLaMemoria, [x, y]: Punto): number | null {
  const columna = Math.floor((x - plano.marco.x) / plano.pasoAncho);
  const fila = Math.floor((y - plano.marco.y) / plano.pasoAlto);
  if (columna < 0 || columna >= plano.columnas || fila < 0 || fila >= plano.lineasPorColumna) return null;
  const linea = columna * plano.lineasPorColumna + fila;
  const byte = Math.floor(((x - lineaEnPantalla(plano, linea).x) / plano.anchoDeLinea) * BYTES_POR_LINEA);
  return byte < BYTES_POR_LINEA ? linea * BYTES_POR_LINEA + byte : null;
}

/** Los rectángulos que ocupan unos bytes: más de uno si cruzan de una línea a otra. */
export function bytesEnPantalla(
  plano: PlanoDeLaMemoria,
  direccion: number,
  bytes: number,
): readonly Rectangulo[] {
  const rectangulos: Rectangulo[] = [];
  const porByte = plano.anchoDeLinea / BYTES_POR_LINEA;
  for (let desde = direccion; desde < direccion + bytes;) {
    const dentro = desde % BYTES_POR_LINEA;
    const cuantos = Math.min(BYTES_POR_LINEA - dentro, direccion + bytes - desde);
    const linea = lineaEnPantalla(plano, (desde - dentro) / BYTES_POR_LINEA);
    rectangulos.push({ ...linea, x: linea.x + dentro * porByte, ancho: cuantos * porByte });
    desde += cuantos;
  }
  return rectangulos;
}

/** La curva que va de una partícula a sus bytes, que están a su derecha. Sale y llega en horizontal. */
export function hiloHasta([x, y]: Punto, destino: Rectangulo): readonly [Punto, Punto, Punto, Punto] {
  const llegada = destino.y + destino.alto / 2;
  const medio = (x + destino.x) / 2;
  return [
    [x, y],
    [medio, y],
    [medio, llegada],
    [destino.x, llegada],
  ];
}

/**
 * La frontera de las franjas que calcula cada hilo, como escalones que siguen los bordes de las celdas. Las
 * celdas van por filas, así que cada franja acaba donde sea y la frontera tiene como mucho un escalón.
 */
export function fronteraEntreHilos(
  plano: PlanoDeLaCaja,
  primeraCelda: number,
  celdasPorLado: number,
): readonly Punto[] {
  const columna = primeraCelda % celdasPorLado;
  const fila = (primeraCelda - columna) / celdasPorLado;
  const derecha = plano.lado;
  if (columna === 0) return [aPantalla(plano, 0, fila), aPantalla(plano, derecha, fila)];
  const escalon = [aPantalla(plano, columna, fila), aPantalla(plano, derecha, fila)];
  // En la última fila, lo de encima ya es la pared.
  if (fila === celdasPorLado - 1) return [aPantalla(plano, columna, plano.lado), ...escalon];
  return [aPantalla(plano, 0, fila + 1), aPantalla(plano, columna, fila + 1), ...escalon];
}

/** Une los rectángulos que se tocan en la misma línea, para tratar de una vez los campos seguidos. */
export function juntarSeguidos(rectangulos: readonly Rectangulo[]): readonly Rectangulo[] {
  const juntos: Rectangulo[] = [];
  for (const r of rectangulos) {
    const anterior = juntos.at(-1);
    if (anterior?.y === r.y && Math.abs(anterior.x + anterior.ancho - r.x) < 0.01) {
      juntos[juntos.length - 1] = { ...anterior, ancho: anterior.ancho + r.ancho };
    } else {
      juntos.push(r);
    }
  }
  return juntos;
}

/**
 * Las rayas verticales con las que se dibuja cada campo: cuánto mide la raya y cuánto el hueco. Más tupidas,
 * cuanto más lo usa el cálculo.
 */
export const RAYADO: Readonly<Record<Campo, readonly [number, number]>> = {
  puntero: [2, 1],
  x: [1, 0],
  y: [1, 0],
  vx: [1, 1],
  vy: [1, 1],
  id: [0.75, 2.25],
  dibujo: [0.5, 5.5],
};

/** La trama del grabado. Con las partículas muy juntas no hay raya que las distinga y bastan los puntos. */
export const tramaPara = (escala: number): Trama | null =>
  escala < 16 ? null : { entreRayas: escala < 40 ? 4 : 5, entrePuntos: 5 };

/** Hacia dónde se aparta el rótulo de una partícula, para no salirse de la caja. */
export const sitioDelRotulo = (x: number, y: number, lado: number) => ({
  aLaIzquierda: x / lado > 0.8,
  debajo: y / lado > 0.88,
});

/** El radio del punto con que se dibuja una partícula: se ve con diez mil y no tapa a las demás con cuatro. */
export const radioDelPunto = (escala: number): number => Math.min(7, Math.max(1, escala * 0.07));
