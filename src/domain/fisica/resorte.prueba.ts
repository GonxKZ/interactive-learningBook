import { describe, expect, it } from 'vitest';
import { crearResorte, duracion, DURACION_MAXIMA, energia, evaluar, muestrear, RESORTES } from './resorte.ts';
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
      evaluar({ masa: 1, rigidez: 100, amortiguamiento }, inicial, 0.2).distancia;
    expect(casi(20 - 1e-6)).toBeCloseTo(casi(20), 4);
    expect(casi(20 + 1e-6)).toBeCloseTo(casi(20), 4);
  });
});

describe('resortes por sensación', () => {
  it('sin rebote el amortiguamiento es crítico: llega sin pasarse', () => {
    const { masa, rigidez, amortiguamiento } = crearResorte(0.4);
    expect(amortiguamiento ** 2).toBeCloseTo(4 * masa * rigidez, 6);
    const { progreso } = muestrear(crearResorte(0.4), 100, 0, 0.5);
    expect(Math.max(...progreso)).toBeLessThanOrEqual(1);
  });

  it('con rebote se pasa del objetivo y vuelve', () => {
    const { progreso } = muestrear(crearResorte(0.4, 0.5), 100, 0, 0.5);
    expect(Math.max(...progreso)).toBeGreaterThan(1.05);
    expect(progreso.at(-1)).toBe(1);
  });

  it('rechaza valores sin sentido físico', () => {
    for (const [respuesta, rebote] of [
      [0, 0],
      [-1, 0],
      [Number.NaN, 0],
      [0.3, 1],
      [0.3, -0.1],
      [0.3, Number.NaN],
    ] as const) {
      expect(() => crearResorte(respuesta, rebote)).toThrow(/respuesta .+ rebote/u);
    }
  });

  it('los movimientos del libro son breves: ninguno hace esperar al lector', () => {
    const reposo = { distancia: 300, velocidad: 0 };
    expect(duracion(RESORTES.respuesta, reposo, 0.5)).toBeLessThan(0.35);
    expect(duracion(RESORTES.desplazamiento, reposo, 0.5)).toBeLessThan(0.65);
    expect(duracion(RESORTES.inercia, reposo, 0.5)).toBeLessThan(0.9);
  });
});

describe('trayectoria', () => {
  it('sin recorrido o ya en reposo no hay nada que animar', () => {
    expect(muestrear(RESORTES.respuesta, 0, 0, 0.5)).toEqual({ duracion: 0, progreso: [0, 1] });
    expect(muestrear(RESORTES.respuesta, 0, 900, 0.5)).toEqual({ duracion: 0, progreso: [0, 1] });
    expect(muestrear(RESORTES.respuesta, 0.1, 0, 0.5)).toEqual({ duracion: 0, progreso: [0, 1] });
  });

  it('toma tantas muestras como pide la duración, y nunca menos de dos tramos', () => {
    const { duracion: total, progreso } = muestrear(RESORTES.desplazamiento, 200, 0, 0.5, 100);
    expect(progreso).toHaveLength(Math.ceil(total * 100) + 1);
    expect(muestrear(RESORTES.desplazamiento, 200, 0, 0.5, 1).progreso).toHaveLength(3);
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
