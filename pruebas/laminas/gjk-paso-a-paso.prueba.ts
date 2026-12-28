/** La lámina hace por su lado las cuentas del capítulo. Aquí se comparan con lo que imprimió el programa. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-gjk-paso-a-paso/lamina.ts';
import {
  POR_FUERA,
  RESTAS,
  VUELTAS,
  distancia,
  escalar,
  estadoDelPaso,
  montaje,
  reglaEn,
} from '#contenido/laminas/lam-gjk-paso-a-paso/montaje.ts';
import type { Punto } from '#contenido/laminas/lam-gjk-paso-a-paso/montaje.ts';

const lineas = readFileSync('ejemplos/deteccion-de-colisiones/formas/resultados.json', 'utf8').split(
  String.raw`\n`,
);
const escrito = ([x, y]: Punto, cifras = 0): string => `(${x.toFixed(cifras)}, ${y.toFixed(cifras)})`;
const puntosDe = (texto: string): ReadonlySet<string> => new Set(texto.match(/\(-?\d+, -?\d+\)/gu));
const ordenados = (puntos: readonly Punto[]): readonly string[] =>
  puntos.map((punto) => escrito(punto)).toSorted();

it('resta las esquinas en el orden del programa', () => {
  const filas = [0, 3, 6, 9].map((desde) => RESTAS.slice(desde, desde + 3).map((punto) => escrito(punto)));
  for (const fila of filas) expect(lineas).toContain(`  ${fila.join('  ')}`);
});

it('en cada vuelta guarda las mismas esquinas y se queda a la misma distancia', () => {
  const vueltas = lineas.flatMap((linea, i) => (/^vuelta \d/u.test(linea) ? [lineas[i + 1] ?? ''] : []));
  expect(vueltas).toHaveLength(VUELTAS.length);
  VUELTAS.forEach(({ guardadas, cerca }, i) => {
    const [sirven = '', proximo] = (vueltas[i] ?? '').split(' y el más próximo, ');
    expect(puntosDe(sirven)).toEqual(new Set(guardadas.map(({ flecha }) => escrito(flecha))));
    expect(proximo).toBe(`${escrito(cerca.flecha, 2)}, está a ${distancia(cerca).toFixed(3)}`);
  });
});

it('acaba en los dos puntos del programa', () => {
  const [ultima] = VUELTAS.slice(-1).map(({ cerca }) => cerca);
  if (ultima === undefined) throw new Error('No hay ninguna vuelta');
  const [enElTriangulo, enElRombo] = [escrito(ultima.delTriangulo, 2), escrito(ultima.delRombo, 2)];
  expect(lineas).toContain(
    `distancia ${distancia(ultima).toFixed(3)}, entre ${enElTriangulo} y ${enElRombo}`,
  );
});

it('las siete esquinas de fuera rodean a las doce', () => {
  POR_FUERA.forEach(([ax, ay], i) => {
    const [bx, by] = POR_FUERA[(i + 1) % POR_FUERA.length] ?? [ax, ay];
    for (const [x, y] of RESTAS)
      expect((bx - ax) * (y - ay) - (by - ay) * (x - ax), escrito([x, y])).toBeLessThanOrEqual(0);
  });
  const dentro = RESTAS.filter((una) => !ordenados(POR_FUERA).includes(escrito(una)));
  expect(ordenados(dentro)).toEqual(['(1, 1)', '(2, 2)', '(3, 0)', '(3, 2)', '(4, 1)']);
});

it('la regla para en la última esquina, y al acabar no le queda ninguna por delante', () => {
  VUELTAS.forEach(({ cerca, pide }, i) => {
    const acaba = i === VUELTAS.length - 1;
    const { hacia, frente } = reglaEn(cerca.flecha, acaba ? cerca.flecha : pide.flecha);
    const llega = Math.max(...RESTAS.map((punto) => escalar(punto, hacia)));
    expect(escalar(frente, hacia)).toBeCloseTo(llega, 9);
  });
});

it('las dos flechas miden y apuntan lo mismo en todos los pasos', () => {
  // En el primer paso todavía no se ha restado nada.
  const pasos = lamina.recorridos
    .flatMap((uno) => uno.pasos.map((_, i) => estadoDelPaso(uno.id, i)))
    .slice(1);
  expect(pasos).toHaveLength(8);
  for (const estado of pasos) {
    const [una, otra] = ['respuesta/entre', 'mas-proximo'].map((cual): Punto => {
      const hilo = montaje(estado).solidos.find((solido) => solido.id === cual);
      if (hilo?.forma !== 'hilo') throw new Error(`Falta ${cual}`);
      return [hilo.hasta[0] - hilo.en[0], hilo.en[2] - hilo.hasta[2]];
    });
    expect(una?.[0]).toBeCloseTo(otra?.[0] ?? NaN, 9);
    expect(una?.[1]).toBeCloseTo(otra?.[1] ?? NaN, 9);
  }
});
