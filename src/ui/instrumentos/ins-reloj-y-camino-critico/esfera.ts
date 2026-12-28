/** Los trazos de una esfera que da una vuelta por periodo. Un paso es un trozo de vuelta, y se empieza arriba. */
import type { Tramo } from '../cronograma/tramos.ts';

/** Sin decimales de más, y sin el cero negativo que sale al redondear. */
const redondo = (numero: number): number => Number(numero.toFixed(2)) + 0;

const punto = (paso: number, periodo: number, radio: number): string => {
  const angulo = (2 * Math.PI * paso) / periodo;
  return `${redondo(radio * Math.sin(angulo))} ${redondo(-radio * Math.cos(angulo))}`;
};

/** Un trozo del anillo, de un paso a otro. */
export function arco({ desde, hasta }: Tramo, periodo: number, radio: number): string {
  // SVG no dibuja un arco que acaba donde empieza.
  const paradas = hasta - desde >= periodo ? [desde + periodo / 2, desde + periodo] : [hasta];
  const largo = paradas.length === 1 && hasta - desde > periodo / 2 ? 1 : 0;
  const tramos = paradas.map((parada) => `A${radio} ${radio} 0 ${largo} 1 ${punto(parada, periodo, radio)}`);
  return `M${punto(desde, periodo, radio)}${tramos.join('')}`;
}

/** Las rayas de un trozo del anillo en el que no debería cambiar nada: tantas por paso, y la que lo cierra. */
export function rayas(
  { desde, hasta }: Tramo,
  periodo: number,
  [dentro, fuera]: readonly [number, number],
  porPaso: number,
): string {
  const cuantas = Math.round((hasta - desde) * porPaso);
  const cada = (cual: number): number => desde + (cual * (hasta - desde)) / cuantas;
  return Array.from(
    { length: cuantas + 1 },
    (_, cual) => `M${punto(cada(cual), periodo, dentro)}L${punto(cada(cual), periodo, fuera)}`,
  ).join('');
}
