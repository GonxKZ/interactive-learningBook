/** Cajas en perspectiva para los diagramas: el mismo punto de vista que tienen las láminas del libro. */
import type { Hoja } from './hoja.ts';
import type { Tinta } from './tema.ts';

export interface Bloque {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly largo: number;
  readonly fondo: number;
  readonly alto: number;
}
export interface Punto3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Cómo se ve: dónde cae el punto cero en la hoja y cuánto mide una unidad. */
export interface Mirada {
  readonly x: number;
  readonly y: number;
  readonly escala: number;
}

/** Lo que se inclina cada eje. Se mira desde bastante abajo, para que un objeto alargado no salga empinado. */
const [COSENO, SENO] = [0.94, 0.31];
export function enLaHoja({ x, y, z }: Punto3, mirada: Mirada): readonly [number, number] {
  return [
    mirada.x + (x - y) * COSENO * mirada.escala,
    mirada.y + (x + y) * SENO * mirada.escala - z * mirada.escala,
  ];
}

const camino = (puntos: readonly Punto3[], mirada: Mirada, cerrado = true): string =>
  `M${puntos
    .map((punto) =>
      enLaHoja(punto, mirada)
        .map((numero) => numero.toFixed(2))
        .join(' '),
    )
    .join('L')}${cerrado ? 'Z' : ''}`;

export interface Vestido {
  /** Sin relleno se ve lo de detrás, como en un dibujo de líneas. */
  readonly encima: Tinta | null;
  readonly frente: Tinta | null;
  readonly lado: Tinta | null;
  readonly borde: Tinta;
  readonly grosor?: number;
}

/** Las tres caras que se ven de una caja. Quien llama las dibuja de detrás adelante. */
export function dibujarBloque(
  hoja: Hoja,
  { x, y, z, largo, fondo, alto }: Bloque,
  mirada: Mirada,
  vestido: Vestido,
): void {
  const { borde, grosor = 1.1 } = vestido;
  const p = (dx: number, dy: number, dz: number): Punto3 => ({ x: x + dx, y: y + dy, z: z + dz });
  const cara = (relleno: Tinta | null, puntos: readonly Punto3[]): void => {
    hoja.trazo({ clase: 'camino', d: camino(puntos, mirada), relleno, borde, grosor });
  };
  cara(vestido.frente, [p(0, fondo, 0), p(largo, fondo, 0), p(largo, fondo, alto), p(0, fondo, alto)]);
  cara(vestido.lado, [p(largo, 0, 0), p(largo, fondo, 0), p(largo, fondo, alto), p(largo, 0, alto)]);
  cara(vestido.encima, [p(0, 0, alto), p(largo, 0, alto), p(largo, fondo, alto), p(0, fondo, alto)]);
}

/** Una raya entre dos puntos del espacio. */
export function dibujarRaya(
  hoja: Hoja,
  puntos: readonly Punto3[],
  mirada: Mirada,
  {
    borde,
    grosor = 1.1,
    rayas,
  }: { readonly borde: Tinta; readonly grosor?: number; readonly rayas?: string },
): void {
  hoja.trazo({
    ...{ clase: 'camino', d: camino(puntos, mirada, false), relleno: null, borde, grosor },
    ...(rayas !== undefined && { rayas }),
  });
}
