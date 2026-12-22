/**
 * Desde dónde se mira un montaje y de dónde le viene la luz.
 *
 * Lo usan el motor y quien hace la estampa al construir: por eso el grabado impreso y el primer fotograma del 3D
 * son el mismo dibujo.
 */
import { cruz, por, punto, resta, suma, unidad } from './algebra.ts';
import type { Ejes } from './algebra.ts';
import type { Pose, V3 } from './montaje.ts';

/** Campo de visión en vertical, en radianes. Estrecho, como el de quien fotografía un objeto. */
export const CAMPO = 0.46;
/** Proporción que siempre cabe entera. En un marco más estrecho, la cámara abre el campo. */
export const PROPORCION = 4 / 3;

/**
 * Hacia el flexo, en ejes de la página: derecha, arriba y hacia quien lee. No gira con la pieza: se da la vuelta a
 * lo que se tiene en la mano, no a la lámpara.
 */
export const LUZ: V3 = unidad([-0.55, 0.62, 0.56]);
/** De dónde viene la claridad de la habitación. */
export const CLARIDAD: V3 = unidad([-0.1, 0.72, 0.68]);

export interface Camara {
  readonly ejes: Ejes;
  readonly ojo: V3;
  readonly distancia: number;
  /** Tangentes de medio campo, en horizontal y en vertical. */
  readonly semi: readonly [number, number];
}

/** Una cámara puesta a mano, para grabar. En unidades del nivel que mira. */
export interface Mirada extends Pose {
  readonly nivel: number;
}

const RADIAN = Math.PI / 180;

/** Los ejes de quien mira. No hay vertical de referencia: se puede pasar por encima de los 90 grados sin volcar. */
export function ejesDe(grados: number, altura: number): Ejes {
  const [a, h] = [grados * RADIAN, altura * RADIAN];
  const derecha: V3 = [Math.cos(a), 0, -Math.sin(a)];
  const adelante: V3 = [-Math.sin(a) * Math.cos(h), -Math.sin(h), -Math.cos(a) * Math.cos(h)];
  return { derecha, adelante, arriba: cruz(derecha, adelante) };
}

export function camaraDe(
  { mira, distancia, grados, altura }: Pose,
  marco: { readonly ancho: number; readonly alto: number },
): Camara {
  const ejes = ejesDe(grados, altura);
  const proporcion = marco.ancho / marco.alto;
  const y = Math.tan(CAMPO / 2) * Math.max(1, PROPORCION / proporcion);
  return {
    ejes,
    ojo: resta(mira, por(ejes.adelante, distancia)),
    distancia,
    semi: [y * proporcion, y],
  };
}

/** Un punto del montaje en el marco: x e y de 0 a 1 desde arriba a la izquierda, y lo lejos que está. */
export function proyectar({ ejes, ojo, semi }: Camara, donde: V3): { x: number; y: number; fondo: number } {
  const p = resta(donde, ojo);
  const fondo = punto(p, ejes.adelante);
  return {
    x: 0.5 + punto(p, ejes.derecha) / (fondo * semi[0] * 2),
    y: 0.5 - punto(p, ejes.arriba) / (fondo * semi[1] * 2),
    fondo,
  };
}

/** De ejes de la página a ejes del montaje, vistos con esta cámara. */
export function enElMontaje({ derecha, arriba, adelante }: Ejes, [x, y, z]: V3): V3 {
  return suma(suma(por(derecha, x), por(arriba, y)), por(adelante, -z));
}

/** Ancho que ocupa un texto impreso, en las mismas unidades que su cuerpo. Aproximado: la letra es estrecha y fija. */
export const anchoDeLetra = (texto: string, cuerpo: number): number =>
  Math.max(1, Array.from(texto).length) * cuerpo * 0.62;
