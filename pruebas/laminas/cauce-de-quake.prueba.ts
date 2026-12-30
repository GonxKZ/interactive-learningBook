/** El nivel de la lámina se corta, se mira y se pinta de verdad, y el dibujo enseña lo que sale de esas cuentas. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Pixel } from '#contenido/laminas/lam-cauce-de-quake/imagen.ts';
import { islas } from '#contenido/laminas/lam-cauce-de-quake/regiones.ts';
import type { Fila, Isla } from '#contenido/laminas/lam-cauce-de-quake/regiones.ts';

/* — Contornos ————————————————————————————————————————————————————————————————————————————————————— */

const dentroDelAnillo = (anillo: readonly Pixel[], [x, y]: Pixel): boolean =>
  anillo.reduce((dentro, [ax, ay], i) => {
    const [bx, by] = anillo[(i + 1) % anillo.length] ?? [ax, ay];
    return ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax) ? !dentro : dentro;
  }, false);
const dentroDe = ({ contorno, huecos }: Isla, punto: Pixel): boolean =>
  dentroDelAnillo(contorno, punto) && !huecos.some((hueco) => dentroDelAnillo(hueco, punto));
/** Con signo: positiva si se recorre como las agujas del reloj. */
const area = (anillo: readonly Pixel[]): number =>
  anillo.reduce((suma, [ax, ay], i) => {
    const [bx, by] = anillo[(i + 1) % anillo.length] ?? [ax, ay];
    return suma + (ax * by - bx * ay) / 2;
  }, 0);

/** Una mancha cualquiera hecha de casillas, como filas de trozos. */
const enFilas = (casillas: readonly (readonly boolean[])[]): readonly Fila[] =>
  casillas.map((fila, y) => ({
    y0: y,
    y1: y + 1,
    trozos: fila.flatMap((esta, x): readonly (readonly [number, number])[] => {
      if (!esta || fila[x - 1] === true) return [];
      const fin = fila.findIndex((otra, i) => i > x && !otra);
      return [[x, fin === -1 ? fila.length : fin]];
    }),
  }));
/** Los grupos de casillas que se tocan por un lado. */
function gruposDe(casillas: readonly (readonly boolean[])[]): number {
  const vistas = new Set<string>();
  let grupos = 0;
  for (const [y, fila] of casillas.entries())
    for (const [x, esta] of fila.entries()) {
      if (!esta || vistas.has(`${String(x)} ${String(y)}`)) continue;
      grupos += 1;
      const quedan: Pixel[] = [[x, y]];
      while (quedan.length > 0) {
        const [a, b] = quedan.pop() ?? [x, y];
        if (casillas[b]?.[a] !== true || vistas.has(`${String(a)} ${String(b)}`)) continue;
        vistas.add(`${String(a)} ${String(b)}`);
        quedan.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
      }
    }
  return grupos;
}
const MANCHAS = fc
  .tuple(fc.integer({ min: 1, max: 8 }), fc.integer({ min: 1, max: 8 }))
  .chain(([ancho, alto]) =>
    fc.array(fc.array(fc.boolean(), { minLength: ancho, maxLength: ancho }), {
      minLength: alto,
      maxLength: alto,
    }),
  );

describe('el contorno de lo que se ve', () => {
  test.prop([MANCHAS])('encierra las mismas casillas, y una isla por cada grupo', (casillas) => {
    const todas = islas(enFilas(casillas));
    for (const [y, fila] of casillas.entries())
      for (const [x, esta] of fila.entries())
        expect(todas.filter((isla) => dentroDe(isla, [x + 0.5, y + 0.5]))).toHaveLength(esta ? 1 : 0);
    expect(todas).toHaveLength(gruposDe(casillas));
  });

  test.prop([MANCHAS])('va como las agujas del reloj, y el de los huecos, al revés', (casillas) => {
    const todas = islas(enFilas(casillas));
    expect(todas.every(({ contorno }) => area(contorno) > 0)).toBe(true);
    expect(todas.flatMap(({ huecos }) => huecos).every((hueco) => area(hueco) < 0)).toBe(true);
    const suma = todas
      .flatMap(({ contorno, huecos }) => [contorno, ...huecos])
      .reduce((total, uno) => total + area(uno), 0);
    expect(suma).toBeCloseTo(casillas.flat().filter(Boolean).length, 9);
  });
});
