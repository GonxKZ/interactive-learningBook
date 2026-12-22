/** Desde dónde hay que mirar algo para que quepa entero en su papel. */
import { camaraDe, ejesDe } from '../montaje/camara.ts';
import { por, punto, suma } from '../montaje/algebra.ts';
import type { Pose, V3 } from '../montaje/montaje.ts';

/** Qué parte del papel puede ocupar, a lo ancho y a lo alto, de 0 a 1. */
export interface Hueco {
  readonly ancho: number;
  readonly alto: number;
}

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
