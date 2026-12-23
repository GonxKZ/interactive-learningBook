/** El trazo de un hilo en el aire: su curva proyectada, cortada por donde va cuando aún se está tendiendo. */
import type { Proyectado } from './camara.ts';
import type { HiloEnEscena } from './movimiento.ts';

export type Punto = readonly [x: number, y: number];

const medio = ([ax, ay]: Punto, [bx, by]: Punto, t: number): Punto => [
  ax + (bx - ax) * t,
  ay + (by - ay) * t,
];

/** El trozo de una curva de Bézier que va de su principio a la parte `t`. */
export function cortar(
  curva: readonly [Punto, Punto, Punto, Punto],
  t: number,
): readonly [Punto, Punto, Punto, Punto] {
  if (t >= 1) return curva;
  const [a, b, c, d] = curva;
  const [ab, bc, cd] = [medio(a, b, t), medio(b, c, t), medio(c, d, t)];
  const [abc, bcd] = [medio(ab, bc, t), medio(bc, cd, t)];
  return [a, ab, abc, medio(abc, bcd, t)];
}

/** Las medidas de la mesa en píxeles. */
export interface Unidades {
  readonly byte: number;
  readonly cuarto: number;
}

/** Qué parte del hilo se gasta en la curva; el resto, en correr por debajo de la casilla. */
const CURVA = 0.85;

export function hebraDe(
  { curva, riel, entra, arranque, sale, tendido }: HiloEnEscena,
  proyectar: (x: number, y: number, z: number) => Proyectado,
  { byte, cuarto }: Unidades,
): { readonly d: string; readonly cabo: Punto; readonly nudo: Punto } {
  const punto = (x: number, y: number, z: number): Punto => {
    const visto = proyectar(x * byte, y * cuarto, z * cuarto);
    return [visto.x / byte, visto.y / cuarto];
  };
  const en = (i: number): Punto => punto(curva[i * 3] ?? 0, curva[i * 3 + 1] ?? 0, curva[i * 3 + 2] ?? 0);
  const entera = [en(0), en(1), en(2), en(3)] as const;
  const [a, b, c, d] = cortar(entera, riel > 0 ? tendido / CURVA : tendido);
  const corrido = riel > 0 ? Math.min(1, Math.max(0, (tendido - CURVA) / (1 - CURVA))) : 0;
  const x = (curva[9] ?? 0) + (entra === 'derecha' ? -riel : riel) * corrido;
  const cabo = corrido > 0 ? punto(x, curva[10] ?? 0, curva[11] ?? 0) : d;
  const escrito = ([px, py]: Punto): string => `${px.toFixed(3)} ${py.toFixed(3)}`;
  const recta = corrido > 0 ? `L${escrito(cabo)}` : '';
  const dentro = (curva[0] ?? 0) + (sale === 'derecha' ? -arranque : arranque);
  const nudo = arranque > 0 ? punto(dentro, curva[1] ?? 0, curva[2] ?? 0) : a;
  const salida = arranque > 0 ? `L${escrito(a)}` : '';
  return { d: `M${escrito(nudo)}${salida}C${escrito(b)} ${escrito(c)} ${escrito(d)}${recta}`, cabo, nudo };
}
