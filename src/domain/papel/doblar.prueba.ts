import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Hoja, V3 } from '../montaje/montaje.ts';
import { doblar, triangular } from './doblar.ts';
import type { Plano } from './doblar.ts';

const cuadrada: Hoja = {
  contorno: [
    [0, 0],
    [4, 0],
    [4, 4],
    [0, 4],
  ],
};
/** Se dobla por la mitad: lo de arriba de la página (z menor que 2) queda a la izquierda. */
const porLaMitad = (grados: number): Hoja => ({ ...cuadrada, pliegues: [{ de: [0, 2], a: [4, 2], grados }] });

const areaDe = (puntos: readonly V3[]): number => {
  const [a = [0, 0, 0], ...resto] = puntos;
  let total = 0;
  for (let i = 1; i < resto.length; i += 1) {
    const [b = a, c = a] = [resto[i - 1], resto[i]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
    total += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
  }
  return total;
};
const areaPlana = (trozos: readonly (readonly Plano[])[]): number =>
  trozos.reduce((n, trozo) => n + areaDe(trozo.map(([x, z]): V3 => [x, 0, z])), 0);

describe('triangular', () => {
  it('cubre un recorte con ventana sin taparla', () => {
    const ventana: readonly Plano[] = [
      [1, 1],
      [3, 1],
      [3, 3],
      [1, 3],
    ];
    expect(areaPlana(triangular(cuadrada.contorno, [ventana]))).toBeCloseTo(12, 9);
    expect(areaPlana(triangular(cuadrada.contorno, [ventana.toReversed()]))).toBeCloseTo(12, 9);
  });

  it('cubre exactamente cualquier recorte en estrella, vaya en el sentido que vaya', () => {
    fc.assert(
      fc.property(
        fc.array(fc.double({ min: 0.3, max: 3, noNaN: true }), { minLength: 3, maxLength: 24 }),
        fc.boolean(),
        (radios, alReves) => {
          const contorno = radios.map((r, i): Plano => {
            const angulo = (i / radios.length) * Math.PI * 2;
            return [Math.cos(angulo) * r, Math.sin(angulo) * r];
          });
          const esperada = radios.reduce(
            (n, r, i) =>
              n + (r * (radios[(i + 1) % radios.length] ?? r) * Math.sin((Math.PI * 2) / radios.length)) / 2,
            0,
          );
          expect(areaPlana(triangular(alReves ? contorno.toReversed() : contorno, []))).toBeCloseTo(
            esperada,
            6,
          );
        },
      ),
    );
  });
});

describe('doblar', () => {
  it('sin pliegues deja la hoja tumbada, con su cara de arriba a la altura del grosor', () => {
    const { haz } = doblar(cuadrada, 0.1);
    expect(haz.flatMap(({ esquinas }) => esquinas.map((p) => p[1]))).toEqual(
      haz.flatMap(({ esquinas }) => esquinas.map(() => 0.1)),
    );
    expect(haz.reduce((n, { esquinas }) => n + areaDe(esquinas), 0)).toBeCloseTo(16, 9);
  });

  it('con 90 grados pone de pie lo que queda a la izquierda de la recta', () => {
    const { haz } = doblar(porLaMitad(90), 0.01);
    const altos = haz.flatMap(({ esquinas }) => esquinas.map((p) => p[1]));
    expect(Math.max(...altos)).toBeGreaterThan(1.9);
    expect(Math.max(...altos)).toBeLessThan(2.05);
    const quietos = haz.filter(({ esquinas }) => esquinas.every((p) => p[2] > 2.1));
    expect(quietos.every(({ normal }) => normal[1] > 0.999)).toBe(true);
  });

  it('doblar no estira el papel: conserva el área y las distancias dentro de cada paño', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -170, max: 170, noNaN: true }),
        fc.double({ min: 0.5, max: 3.5, noNaN: true }),
        (grados, z) => {
          const { haz } = doblar({ ...cuadrada, pliegues: [{ de: [0, z], a: [4, z], grados }] }, 0.02);
          // La cara de fuera de un doblez se abre un poco y la de dentro se cierra: lo que da el grosor.
          const holgura = 4 * 0.02 * Math.PI;
          expect(Math.abs(haz.reduce((n, { esquinas }) => n + areaDe(esquinas), 0) - 16)).toBeLessThan(
            holgura,
          );
        },
      ),
    );
  });

  it('un pliegue arrastra a los que van después: en acordeón, el último paño vuelve a quedar tumbado', () => {
    const { haz } = doblar(
      {
        ...cuadrada,
        pliegues: [
          { de: [0, 3], a: [4, 3], grados: 60 },
          { de: [0, 1], a: [4, 1], grados: -60 },
        ],
      },
      0.001,
    );
    const ultimo = haz.filter(({ plano }) => plano.some(([, z]) => z === 0));
    expect(ultimo.length).toBeGreaterThan(0);
    for (const { normal } of ultimo) expect(normal[1]).toBeCloseTo(1, 6);
    expect(Math.min(...ultimo.flatMap(({ esquinas }) => esquinas.map((p) => p[1])))).toBeGreaterThan(1.6);
  });

  it('el canto rodea el contorno y las ventanas, y mira hacia fuera', () => {
    const conVentana: Hoja = {
      ...cuadrada,
      huecos: [
        [
          [1, 1],
          [3, 1],
          [3, 3],
          [1, 3],
        ],
      ],
    };
    const { canto } = doblar(conVentana, 0.5);
    expect(canto.reduce((n, { esquinas }) => n + areaDe(esquinas), 0)).toBeCloseTo((16 + 8) * 0.5, 9);
    for (const { esquinas, normal } of canto) {
      const x = esquinas.reduce((n, p) => n + p[0], 0) / esquinas.length + normal[0] * 0.1;
      const z = esquinas.reduce((n, p) => n + p[2], 0) / esquinas.length + normal[2] * 0.1;
      const enElPapel = x > 0 && x < 4 && z > 0 && z < 4 && !(x > 1 && x < 3 && z > 1 && z < 3);
      expect(enElPapel).toBe(false);
    }
  });

  it('la letra se dobla con su paño y sigue midiendo lo mismo', () => {
    const impreso = { texto: 'fila', en: [2, 1], cuerpo: 0.4 } as const;
    const { letreros } = doblar({ ...porLaMitad(90), impresos: [impreso] }, 0.01);
    const [letrero] = letreros;
    expect(letrero?.normal[2]).toBeCloseTo(1, 6);
    const [abajo, , arriba] = letrero?.esquinas ?? [];
    expect((arriba?.[1] ?? 0) - (abajo?.[1] ?? 0)).toBeCloseTo(0.4, 6);
  });
});
