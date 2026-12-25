/** El brillo que dibuja la lámina de la reflexión, contra el que imprime el programa del capítulo. */
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import {
  brillo,
  enLaMediaEsfera,
  espejito,
  fresnel,
} from '#contenido/laminas/lam-reflexion-en-una-superficie/luz.ts';
import { largo, punto, suma, unidad } from '#dominio/montaje/algebra.ts';

const salida = await readFile('ejemplos/luz-y-materiales/material/resultados.json', 'utf8');

describe('la luz de la lámina', () => {
  it('en el centro del brillo sale lo que dice el programa', () => {
    const [luz, ojos] = [unidad([-0.5, 0.7, 0.6]), [0, 0, 1] as const];
    const n = unidad(suma(luz, ojos));
    const mios = [0.2, 0.4, 0.8].map((rugosidad) =>
      (brillo(n, luz, ojos, rugosidad, 1) * punto(n, luz)).toFixed(2),
    );
    const suyos = [...salida.matchAll(/en el centro, ([\d.]+)/gu)].map(([, numero]) => numero);
    expect(suyos).toHaveLength(3);
    expect(mios).toEqual(suyos);
  });

  it('por debajo de la superficie no brilla nada', () => {
    expect(brillo([0, 1, 0], unidad([1, 1, 0]), unidad([-1, -0.1, 0]), 0.5, 0.04)).toBe(0);
  });

  it('de frente rebota lo que dice su material, y rozando, todo', () => {
    expect(fresnel(1, 0.04)).toBe(0.04);
    expect(fresnel(0, 0.04)).toBe(1);
  });

  it('las direcciones miden uno y salen todas hacia arriba', () => {
    for (const una of enLaMediaEsfera(40)) {
      expect(largo(una)).toBeCloseTo(1, 12);
      expect(una[1]).toBeGreaterThan(0);
    }
  });

  it('con más rugosidad, los espejitos se tuercen más, y con ninguna, nada', () => {
    const torcidos = (rugosidad: number): number =>
      Array.from({ length: 200 }, (_, i) => Math.acos(espejito(i, rugosidad)[1])).reduce((a, b) => a + b) /
      200;
    expect(torcidos(0)).toBeCloseTo(0, 6);
    expect(torcidos(0.2)).toBeLessThan(torcidos(0.5));
    expect(torcidos(0.5)).toBeLessThan(torcidos(0.9));
  });
});
