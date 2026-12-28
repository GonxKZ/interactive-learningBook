/**
 * El perfil de la inmersión: hasta dónde se baja en cada momento, dibujado como un corte geológico.
 *
 * En horizontal, los segundos de la película. En vertical, lo que mide el cuadro de lado a lado, en escala
 * logarítmica: bajar un dedo es siempre dividir por lo mismo. No se dibuja a mano: se le pregunta a la película.
 */
import { TRAMAS } from '#ui/estilo/tramas.ts';
import { FONDO, hondura, TECHO } from './escala.ts';
import { cuadro, T } from './pelicula.ts';

export interface Estrato {
  readonly nombre: string;
  /** Lo que mide de lado a lado lo más ancho que se ve en él, en metros. */
  readonly desde: number;
}

/** De arriba abajo. Cada estrato llega hasta donde empieza el siguiente. */
export const ESTRATOS: readonly Estrato[] = [
  { nombre: 'mesa', desde: TECHO },
  { nombre: 'placa', desde: 0.3 },
  { nombre: 'módulo', desde: 0.15 },
  { nombre: 'chip', desde: 0.03 },
  { nombre: 'banco', desde: 2e-3 },
  { nombre: 'tesela', desde: 6e-5 },
  { nombre: 'celdas', desde: 3e-6 },
  { nombre: 'cristal', desde: 4e-8 },
];

export interface Perfil {
  readonly ancho: number;
  readonly alto: number;
  readonly inicio: number;
  readonly fin: number;
  readonly puntos: readonly (readonly [x: number, y: number])[];
  /** Cada estrato en el dibujo, con la trama que lo rellena. */
  readonly estratos: readonly { readonly y: number; readonly alto: number; readonly volumen: number }[];
  readonly suelos: readonly { readonly volumen: number; readonly dibujo: string }[];
}

export const xDe = ({ ancho, inicio, fin }: Perfil, t: number): number =>
  ((t - inicio) / (fin - inicio)) * ancho;
export const tDe = ({ ancho, inicio, fin }: Perfil, x: number): number =>
  inicio + (Math.min(ancho, Math.max(0, x)) / ancho) * (fin - inicio);
/** La altura a la que cae un tamaño, en metros. */
export const yDe = ({ alto }: Pick<Perfil, 'alto'>, metros: number): number => hondura(metros) * alto;

export function perfil(ancho: number, alto: number, pasos = 240): Perfil {
  const vacio: Perfil = { ancho, alto, inicio: 0, fin: T.fin, puntos: [], estratos: [], suelos: TRAMAS };
  return {
    ...vacio,
    estratos: ESTRATOS.map(({ desde }, i) => {
      const y = yDe(vacio, desde);
      const hasta = yDe(vacio, ESTRATOS[i + 1]?.desde ?? FONDO);
      // El del fondo lleva la trama del primer volumen, que es la del cristal de silicio.
      return { y, alto: hasta - y, volumen: ESTRATOS.length - i };
    }),
    puntos: Array.from({ length: pasos + 1 }, (_, i) => {
      const t = (i / pasos) * T.fin;
      return [xDe(vacio, t), yDe(vacio, cuadro(t).ancho)] as const;
    }),
  };
}

/** Las rayas de la escala, en metros. */
export const MARCAS = [1, 1e-3, 1e-6] as const;
