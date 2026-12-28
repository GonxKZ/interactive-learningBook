/**
 * Los hilos que van de las tablas de los dos procesos a la caché. Las dos tablas están arriba, una en cada mitad, y las
 * páginas de la caché ocupan todo el ancho: 1000 partes a lo ancho y 100 de alto, sea cual sea el tamaño del dibujo.
 */
import { PAGINAS } from '#dominio/instrumentos/ins-compartida-o-privada/archivo.ts';
import type { Quien } from '#dominio/instrumentos/ins-compartida-o-privada/archivo.ts';

/** Lo que ocupa cada proceso, y el pasillo que queda entre los dos. */
export const PROCESO = 485;
const PASILLO = 1000 - 2 * PROCESO;

/** El centro de una entrada de la tabla de un proceso. */
export const salidaDe = (quien: Quien, pagina: number): number =>
  (quien === 'a' ? 0 : PROCESO + PASILLO) + (PROCESO * (pagina + 0.5)) / PAGINAS;

/** Por dónde llega un hilo a su página: el de A por la izquierda del centro y el de B por la derecha. */
export const llegadaDe = (quien: Quien, pagina: number): number =>
  (1000 * (pagina + 0.5)) / PAGINAS + (quien === 'a' ? -1 : 1) * (1000 / PAGINAS / 6);

const redondo = (numero: number): number => Math.round(numero * 10) / 10;

export function hiloDe(quien: Quien, pagina: number): string {
  const [x0, x1] = [redondo(salidaDe(quien, pagina)), redondo(llegadaDe(quien, pagina))];
  return `M${x0} 0C${x0} 45 ${x1} 55 ${x1} 100`;
}
