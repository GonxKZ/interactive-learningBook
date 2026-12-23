/**
 * Dónde va cada cosa en la placa de la CPU mínima. Arriba, la memoria, un fichero de dieciséis tarjetas; debajo, los
 * registros y la ALU, y al pie, los mandos. Todo está en unidades del dibujo, que mide lo mismo a cualquier ancho.
 */
import { CELDAS } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';

export const ANCHO = 320;
export const ALTO = 376;

export interface Hueco {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}
type Punto = readonly [x: number, y: number];

const COLUMNAS = 4;
const TARJETA = { ancho: 71, alto: 34 } as const;
export const FICHERO: Hueco = { x: 1, y: 0, ancho: 318, alto: 159 };

export const tarjeta = (celda: number): Hueco => ({
  x: 6 + (celda % COLUMNAS) * 79,
  y: 4 + Math.floor(celda / COLUMNAS) * 39,
  ...TARJETA,
});

export const REGISTROS = {
  contador: { x: 6, y: 188, ancho: 70, alto: 36 },
  instruccion: { x: 94, y: 188, ancho: 126, alto: 36 },
  dato: { x: 234, y: 188, ancho: 74, alto: 36 },
  acumulador: { x: 6, y: 246, ancho: 88, alto: 40 },
  cero: { x: 102, y: 246, ancho: 38, alto: 40 },
  alu: { x: 216, y: 246, ancho: 92, alto: 40 },
} as const satisfies Readonly<Record<string, Hueco>>;
/** Dónde se parte el registro de instrucción entre el código y la dirección. */
export const PARTE = 160;
export const MANDOS: Hueco = { x: 4, y: 304, ancho: 312, alto: 70 };

/** La ALU, con la muesca de los esquemas de toda la vida: por arriba entran dos números y por abajo sale uno. */
export const SILUETA_DE_LA_ALU = 'M0 0H37L46 8L55 0H92L79 40H13Z';

/** Por dónde van las direcciones, y debajo, por dónde van los números que se leen y se guardan. */
const [DIRECCIONES, DATOS] = [168, 177];

/** Una línea quebrada con las esquinas redondeadas. */
export function trazar(puntos: readonly Punto[]): string {
  return puntos
    .map(([x, y], lugar) => {
      const [previo, siguiente] = [puntos[lugar - 1], puntos[lugar + 1]];
      if (previo === undefined) return `M${x} ${y}`;
      if (siguiente === undefined) return `L${x} ${y}`;
      const hacia = ([otroX, otroY]: Punto): Punto => {
        const lejos = Math.hypot(otroX - x, otroY - y);
        const parte = Math.min(5, lejos / 2) / lejos;
        return [x + (otroX - x) * parte, y + (otroY - y) * parte];
      };
      return `L${hacia(previo).join(' ')}Q${x} ${y} ${hacia(siguiente).join(' ')}`;
    })
    .join('');
}

/** Hasta dónde llega un cable de la memoria: a una tarjeta, por detrás de las que tenga debajo, o al borde del fichero. */
const alFichero = (celda: number | null, dx: number): Punto => {
  if (celda === null) return [tarjeta(0).x + dx, FICHERO.alto];
  const { x, y, alto } = tarjeta(celda);
  return [x + dx, y + alto];
};
/** Cada tarjeta recibe la dirección por la izquierda y da su número por la derecha. */
const [POR_DONDE_ENTRA, POR_DONDE_SALE] = [20, 50];

export type Tramo =
  | 'contador-memoria'
  | 'direccion-memoria'
  | 'mano-memoria'
  | 'memoria-instruccion'
  | 'memoria-dato'
  | 'acumulador-memoria'
  | 'direccion-contador'
  | 'acumulador-alu'
  | 'dato-alu'
  | 'alu-acumulador'
  | 'acumulador-cero'
  | 'cero-control'
  | 'codigo-control';

/** El camino de cada cable. Los de la memoria dependen de la tarjeta a la que van. */
export function camino(tramo: Tramo, celda: number | null): readonly Punto[] {
  const direccion = alFichero(celda, POR_DONDE_ENTRA);
  const numero = alFichero(celda, POR_DONDE_SALE);
  switch (tramo) {
    case 'contador-memoria':
      return [[41, 188], [41, DIRECCIONES], [direccion[0], DIRECCIONES], direccion];
    case 'direccion-memoria':
      return [[196, 188], [196, DIRECCIONES], [direccion[0], DIRECCIONES], direccion];
    case 'mano-memoria':
      return [[314, 304], [314, DIRECCIONES], [direccion[0], DIRECCIONES], direccion];
    case 'memoria-instruccion':
      return [numero, [numero[0], DATOS], [126, DATOS], [126, 188]];
    case 'memoria-dato':
      return [numero, [numero[0], DATOS], [271, DATOS], [271, 188]];
    case 'acumulador-memoria':
      return [[85, 246], [85, DATOS], [numero[0], DATOS], numero];
    case 'direccion-contador':
      return [
        [205, 224],
        [205, 231],
        [41, 231],
        [41, 224],
      ];
    case 'acumulador-alu':
      return [
        [60, 246],
        [60, 238],
        [235, 238],
        [235, 246],
      ];
    case 'dato-alu':
      return [
        [289, 224],
        [289, 246],
      ];
    case 'alu-acumulador':
      return [
        [262, 286],
        [262, 295],
        [50, 295],
        [50, 286],
      ];
    case 'acumulador-cero':
      return [
        [94, 266],
        [102, 266],
      ];
    case 'cero-control':
      return [
        [121, 286],
        [121, 304],
      ];
    case 'codigo-control':
      return [
        [150, 224],
        [150, 304],
      ];
  }
}

const TODAS = Array.from({ length: COLUMNAS }, (_, columna) => columna + CELDAS - COLUMNAS);
const peine = (alto: number, dx: number): string =>
  TODAS.map((celda) => {
    const { x } = tarjeta(celda);
    return `M${x + dx} ${alto}V${FICHERO.alto}`;
  }).join('');

/** Los cables que hay siempre, vacíos, y lo que puede ir por cada uno. Los de más abajo pasan por encima. */
export const REDES: readonly { readonly fijo: string; readonly tramos: readonly Tramo[] }[] = [
  {
    fijo: `M26 ${DIRECCIONES}H263M41 188V${DIRECCIONES}M196 188V${DIRECCIONES}${peine(DIRECCIONES, POR_DONDE_ENTRA)}`,
    tramos: ['contador-memoria', 'direccion-memoria', 'mano-memoria'],
  },
  {
    fijo: `M56 ${DATOS}H293M126 188V${DATOS}M271 188V${DATOS}M85 246V${DATOS}${peine(DATOS, POR_DONDE_SALE)}`,
    tramos: ['memoria-instruccion', 'memoria-dato', 'acumulador-memoria'],
  },
  ...(
    [
      'direccion-contador',
      'acumulador-alu',
      'dato-alu',
      'alu-acumulador',
      'acumulador-cero',
      'cero-control',
      'codigo-control',
    ] as const
  ).map((tramo) => ({ fijo: trazar(camino(tramo, null)), tramos: [tramo] })),
];
