/**
 * Dos cajas que empezaron iguales y ya no lo son.
 *
 * Si alguien cambia un bit de una partícula, sus vecinas reciben un empuje distinto en el paso siguiente, y
 * las vecinas de estas en el otro. Comparar la caja con una copia sin tocar enseña hasta dónde ha llegado.
 */
import { copiarColumna, type Bufer } from './bufer.ts';

export interface Contagio {
  /** `distinta[i]` es 1 si la partícula del sitio `i` tiene algún bit distinto en la otra caja. */
  readonly distinta: Uint8Array;
  readonly cuantas: number;
  /** Lo más lejos que está una partícula de donde está en la otra caja. */
  readonly separacion: number;
}

export function comparar(tocada: Bufer, sinTocar: Bufer): Contagio {
  const sitioEnLaOtra = copiarColumna(sinTocar.campos.id);
  for (let i = 0; i < sinTocar.cuantas; i += 1) {
    sitioEnLaOtra.setUint32(sinTocar.campos.id.getUint32(4 * i, true) * 4, i, true);
  }
  const { x, y, vx, vy } = tocada.campos;
  const otra = sinTocar.campos;
  const distinta = new Uint8Array(tocada.cuantas);
  let cuantas = 0;
  let separacion = 0;
  for (let i = 0; i < tocada.cuantas; i += 1) {
    const a = 4 * i;
    const b = 4 * sitioEnLaOtra.getUint32(4 * tocada.campos.id.getUint32(a, true), true);
    if (
      x.getUint32(a) === otra.x.getUint32(b) &&
      y.getUint32(a) === otra.y.getUint32(b) &&
      vx.getUint32(a) === otra.vx.getUint32(b) &&
      vy.getUint32(a) === otra.vy.getUint32(b)
    ) {
      continue;
    }
    distinta[i] = 1;
    cuantas += 1;
    separacion = Math.max(
      separacion,
      Math.hypot(
        x.getFloat32(a, true) - otra.x.getFloat32(b, true),
        y.getFloat32(a, true) - otra.y.getFloat32(b, true),
      ),
    );
  }
  return { distinta, cuantas, separacion };
}
