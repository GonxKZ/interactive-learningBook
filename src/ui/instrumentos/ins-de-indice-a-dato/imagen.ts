/**
 * La imagen que calculan los hilos, el conjunto de Mandelbrot. Cada punto se saca solo con su columna y su fila, sin
 * mirar a ningún otro, y por eso se puede dar uno a cada hilo.
 */
import { lugarDe, repartoDe } from '#dominio/instrumentos/ins-de-indice-a-dato/motor.ts';
import type { Configuracion, Par } from '#dominio/instrumentos/ins-de-indice-a-dato/motor.ts';

const VUELTAS = 40;
/** Con cuántas vueltas pasa un punto de un tono al siguiente. El más oscuro es el que no se escapa nunca. */
const DESDE = [5, 9, VUELTAS] as const;
export const TONOS = DESDE.length;
/** El trozo del plano que se ve, a lo ancho. A lo alto, el eje va en medio. */
const [IZQUIERDA, DERECHA] = [-2.45, 0.95];

/** Cuánto entinta un punto, de 0, nada, a `TONOS`. */
export function tonoDe([columna, fila]: Par, [ancho, alto]: Par): number {
  const paso = (DERECHA - IZQUIERDA) / ancho;
  const [cx, cy] = [IZQUIERDA + (columna + 0.5) * paso, (fila + 0.5 - alto / 2) * paso];
  let [x, y, vueltas] = [0, 0, 0];
  while (vueltas < VUELTAS && x * x + y * y <= 4) {
    [x, y] = [x * x - y * y + cx, 2 * x * y + cy];
    vueltas += 1;
  }
  return DESDE.filter((desde) => vueltas >= desde).length;
}

/** Los trazos de lo que ha pintado un bloque, uno por tono. Los puntos seguidos del mismo tono van en una raya. */
export function trazosDe(numero: number, configuracion: Configuracion): readonly string[] {
  const { datos, bloque } = configuracion;
  const lugar = lugarDe(numero, configuracion);
  const { dentro } = repartoDe(numero, configuracion);
  const trazos = Array.from({ length: TONOS }, (): string[] => []);
  for (let fila = lugar[1] * bloque[1], hasta = fila + dentro[1]; fila < hasta; fila++) {
    let [desde, tono] = [lugar[0] * bloque[0], 0];
    const fin = desde + dentro[0];
    for (let columna = desde; columna <= fin; columna++) {
      const suyo = columna < fin ? tonoDe([columna, fila], datos) : 0;
      if (suyo === tono) continue;
      trazos[tono - 1]?.push(`M${String(desde)} ${String(fila)}.5h${String(columna - desde)}`);
      [desde, tono] = [columna, suyo];
    }
  }
  return trazos.map((suyos) => suyos.join(''));
}
