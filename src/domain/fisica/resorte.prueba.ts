import { describe, expect, it } from 'vitest';
import { crearResorte, duracion, DURACION_MAXIMA, energia, evaluar, RESORTES } from './resorte.ts';
import type { EstadoDeResorte, Resorte } from './resorte.ts';

/** Integración numérica independiente (Runge-Kutta de orden 4) con la que contrastar la solución exacta. */
function integrar(resorte: Resorte, inicial: EstadoDeResorte, t: number): EstadoDeResorte {
  const pasos = 4000;
  const h = t / pasos;
  const aceleracion = (x: number, v: number): number =>
    (-resorte.rigidez * x - resorte.amortiguamiento * v) / resorte.masa;
  let { distancia: x, velocidad: v } = inicial;
  for (let i = 0; i < pasos; i += 1) {
    const [k1x, k1v] = [v, aceleracion(x, v)];
    const [k2x, k2v] = [v + (h / 2) * k1v, aceleracion(x + (h / 2) * k1x, v + (h / 2) * k1v)];
    const [k3x, k3v] = [v + (h / 2) * k2v, aceleracion(x + (h / 2) * k2x, v + (h / 2) * k2v)];
    const [k4x, k4v] = [v + h * k3v, aceleracion(x + h * k3x, v + h * k3v)];
    x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
  }
  return { distancia: x, velocidad: v };
}

const inicial = { distancia: 100, velocidad: -250 };

describe('solución exacta', () => {
  it.each([
    ['subamortiguado', { masa: 1, rigidez: 200, amortiguamiento: 8 }],
    ['crítico', { masa: 1, rigidez: 100, amortiguamiento: 20 }],
    ['sobreamortiguado', { masa: 2, rigidez: 100, amortiguamiento: 60 }],
  ])('en régimen %s coincide con una integración numérica independiente', (_, resorte) => {
    for (const t of [0.05, 0.2, 0.7]) {
      const exacta = evaluar(resorte, inicial, t);
      const numerica = integrar(resorte, inicial, t);
      expect(exacta.distancia).toBeCloseTo(numerica.distancia, 6);
      expect(exacta.velocidad).toBeCloseTo(numerica.velocidad, 5);
    }
  });

  it('a un lado y otro del régimen crítico el resultado es continuo', () => {
    const casi = (amortiguamiento: number) =>
      evaluar({ masa: 4, rigidez: 400, amortiguamiento }, inicial, 0.2).distancia;
    // Con 1e-10 de diferencia se usa todavía la fórmula del caso crítico; con 1e-6, ya no.
    for (const diferencia of [1e-10, 1e-8, 1e-6]) {
      expect(casi(80 * (1 - diferencia))).toBeCloseTo(casi(80), 3);
      expect(casi(80 * (1 + diferencia))).toBeCloseTo(casi(80), 3);
    }
  });

  it('con un freno enorme sigue acercándose, aunque sea muy despacio', () => {
    const { distancia } = evaluar(
      { masa: 1, rigidez: 1, amortiguamiento: 2e9 },
      { distancia: 100, velocidad: 0 },
      5,
    );
    expect(100 - distancia).toBeCloseTo(2.5e-7, 12);
  });
});

/** Cuánto se ha pasado del objetivo, partiendo de 100 hacia 0. */
const exceso = (resorte: Resorte): number =>
  -Math.min(
    ...Array.from(
      { length: 200 },
      (_, i) => evaluar(resorte, { distancia: 100, velocidad: 0 }, i / 100).distancia,
    ),
  );

describe('resortes por sensación', () => {
  it('sin rebote el amortiguamiento es crítico: llega sin pasarse', () => {
    const { masa, rigidez, amortiguamiento } = crearResorte(0.4);
    expect(amortiguamiento ** 2).toBeCloseTo(4 * masa * rigidez, 6);
    expect(exceso(crearResorte(0.4))).toBeLessThanOrEqual(0);
  });

  it('con rebote se pasa del objetivo y vuelve', () => {
    // Con amortiguamiento ζ se pasa exp(-πζ/√(1-ζ²)): con 0,5, un 16,3 % del recorrido.
    expect(exceso(crearResorte(0.4, 0.5))).toBeCloseTo(16.3, 1);
  });

  it('rechaza valores sin sentido físico', () => {
    for (const [respuesta, rebote] of [
      [0, 0],
      [-1, 0],
      [Number.NaN, 0],
      [0.3, 1],
      [0.3, -0.1],
      [0.3, Number.NaN],
      [30, 0],
      [2, 0.95],
    ] as const) {
      expect(() => crearResorte(respuesta, rebote)).toThrow(/respuesta .+ rebote/u);
    }
  });

  it('el más lento que admite cruza la pantalla y se para antes del límite', () => {
    const carrera = { distancia: 4000, velocidad: -4000 };
    for (const rebote of [0, 0.5, 0.9]) {
      expect(duracion(crearResorte(4 * (1 - rebote), rebote), carrera, 0.25)).toBeLessThan(DURACION_MAXIMA);
    }
  });

  it('los movimientos del libro son breves: ninguno hace esperar al lector', () => {
    const reposo = { distancia: 300, velocidad: 0 };
    expect(duracion(RESORTES.respuesta, reposo, 0.5)).toBeLessThan(0.35);
    expect(duracion(RESORTES.desplazamiento, reposo, 0.5)).toBeLessThan(0.65);
    expect(duracion(RESORTES.inercia, reposo, 0.5)).toBeLessThan(0.9);
  });
});

describe('cuándo se para', () => {
  it('ya parado no hay nada que animar', () => {
    expect(duracion(RESORTES.respuesta, { distancia: 0.1, velocidad: 0 }, 0.5)).toBe(0);
  });

  it('acierta también con los que tardan casi diez segundos', () => {
    // Crítico, con pulsación 1,5: a partir del segundo 9 la energía ya no llega al umbral.
    const resorte = { masa: 1, rigidez: 2.25, amortiguamiento: 3 };
    const carrera = { distancia: 4000, velocidad: 0 };
    const total = duracion(resorte, carrera, 0.1);
    expect(total).toBeGreaterThan(8);
    expect(total).toBeLessThan(DURACION_MAXIMA);
    const reposo = (2.25 * 0.1 ** 2) / 2;
    expect(energia(resorte, evaluar(resorte, carrera, total))).toBeLessThanOrEqual(reposo);
    expect(energia(resorte, evaluar(resorte, carrera, total - 0.002))).toBeGreaterThan(reposo);
  });

  it('un resorte casi sin freno se corta en diez segundos', () => {
    expect(
      duracion({ masa: 1, rigidez: 100, amortiguamiento: 1e-4 }, { distancia: 100, velocidad: 0 }, 0.5),
    ).toBe(DURACION_MAXIMA);
  });

  it('la energía suma la elástica y la cinética', () => {
    expect(energia({ masa: 2, rigidez: 3, amortiguamiento: 0 }, { distancia: 4, velocidad: 5 })).toBe(49);
  });
});
