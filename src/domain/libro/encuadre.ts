/** Desde dónde hay que mirar algo para que quepa entero en su papel. */
import { camaraDe, ejesDe } from '../montaje/camara.ts';
import { por, punto, suma } from '../montaje/algebra.ts';
import type { Pose, V3 } from '../montaje/montaje.ts';

/** Qué parte del papel puede ocupar, a lo ancho y a lo alto, de 0 a 1. */
export interface Hueco {
  readonly ancho: number;
  readonly alto: number;
}

/** Al levantarse, la lámina da un paso hacia quien mira: el motor acerca la cámara esta parte. */
export const PASO_ADELANTE = 0.05;
export const conPasoAdelante = (pose: Pose): Pose => ({
  ...pose,
  distancia: pose.distancia * (1 - PASO_ADELANTE),
});

/** Lo que tiene que salirse un dibujo de su sitio, en píxeles, para que el filete esté puesto del todo. */
const ENTRA_EL_FILETE = 12;

/**
 * Cuánto filete lleva una lámina levantada, de 0 a 1. Lo que cabe en su sitio vuela suelto sobre la página. Lo que no,
 * se queda dentro de un filete que lo recorta, como en cualquier lámina impresa. Se pone por el camino, según se sale.
 */
export const fileteDe = (seSale: number): number => Math.min(1, Math.max(0, (seSale - 1) / ENTRA_EL_FILETE));

/**
 * La cámara más cercana que ve todos los puntos dentro de su hueco, sin cambiar hacia dónde se mira. Con la dirección
 * fijada, que un punto quepa es una desigualdad lineal en el sitio del ojo: basta quedarse con la que más obliga.
 */
export function encuadrar(
  puntos: readonly V3[],
  { grados, altura }: Pick<Pose, 'grados' | 'altura'>,
  papel: { readonly ancho: number; readonly alto: number },
  hueco: Hueco,
): Pose | null {
  if (puntos.length === 0) return null;
  const { derecha, arriba, adelante } = ejesDe(grados, altura);
  const { semi } = camaraDe({ mira: [0, 0, 0], distancia: 1, grados, altura }, papel);
  const fondos = puntos.map((p) => punto(p, adelante));

  const enEje = (eje: V3, abre: number): { readonly centro: number; readonly lejos: number } => {
    const suyos = puntos.map((p, i) => [punto(p, eje), (fondos[i] ?? 0) * abre] as const);
    const porArriba = Math.max(...suyos.map(([a, b]) => a - b));
    const porAbajo = Math.min(...suyos.map(([a, b]) => a + b));
    return { centro: (porArriba + porAbajo) / 2, lejos: (porArriba - porAbajo) / (2 * abre) };
  };
  const [x, y] = [enEje(derecha, semi[0] * hueco.ancho), enEje(arriba, semi[1] * hueco.alto)];
  const medio = (Math.min(...fondos) + Math.max(...fondos)) / 2;
  const mira = suma(suma(por(derecha, x.centro), por(arriba, y.centro)), por(adelante, medio));
  return { mira, distancia: Math.max(x.lejos, y.lejos) + medio, grados, altura };
}
