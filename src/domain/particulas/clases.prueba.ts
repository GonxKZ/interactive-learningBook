import { describe, expect, it } from 'vitest';
import {
  avanzarConClases,
  avanzarPorClases,
  crearCajaConClases,
  CUATRO_CLASES,
  huellaConClases,
  integrarConClase,
  REGLAS_DE_CLASE,
  TRES_CLASES,
  type ClaseDeParticula,
} from './clases.ts';

const caja = (
  cuantas: number,
  clases: readonly [ClaseDeParticula, ...ClaseDeParticula[]],
  conFuerzas: boolean,
) => crearCajaConClases({ cuantas, semilla: 2026, clases, conFuerzas });

describe('las clases', () => {
  it('cada una se mueve con sus cuatro números', () => {
    const numeros = Object.values(REGLAS_DE_CLASE).map((regla) => [
      regla.nombre,
      regla.gravedad,
      regla.arrastre,
      regla.restitucion,
      regla.escalaFuerza,
    ]);
    expect(numeros).toEqual([
      ['Chispa', 1, 1, 1, 1],
      ['Humo', -0.5, 0.9921875, 0.5, 1],
      ['Metralla', 4, 1, 0.75, 0.25],
      ['Brasa', 0.25, 0.99609375, 0.875, 0.5],
    ]);
  });

  it('se reparten por turnos', () => {
    expect(caja(5, TRES_CLASES, false).particulas.map((p) => p.clase)).toEqual([
      'chispa',
      'humo',
      'metralla',
      'chispa',
      'humo',
    ]);
  });
});

describe('cómo se mueve una', () => {
  const p = { id: 3, x: 1, y: 1, vx: 0, vy: 0 };

  it('la fuerza se escala, la gravedad se resta después y el arrastre frena el resultado', () => {
    // Metralla: vx = 512/4/128 = 1; vy = (528/4 − 4)/128 = 1.
    expect(integrarConClase({ sobre: { ...p, clase: 'metralla' }, fx: 512, fy: 528 }, 2)).toEqual({
      id: 3,
      clase: 'metralla',
      x: 1 + 1 / 128,
      y: 1 + 1 / 128,
      vx: 1,
      vy: 1,
    });
    // Humo: vx = 1 · 127/128; vy = (127,5 + 0,5)/128 · 127/128.
    expect(integrarConClase({ sobre: { ...p, clase: 'humo' }, fx: 128, fy: 127.5 }, 2)).toMatchObject({
      vx: 127 / 128,
      vy: 127 / 128,
    });
  });

  it('solo pierde velocidad si da en la pared, y en el eje en que da', () => {
    const contraLaPared = { ...p, x: 0, vx: -1, vy: 0.5 } as const;
    expect(
      integrarConClase({ sobre: { ...contraLaPared, clase: 'metralla' }, fx: 0, fy: 16 }, 2),
    ).toMatchObject({
      x: 1 / 128,
      vx: 0.75,
      vy: 0.5,
    });
  });
});

describe('la caja con clases', () => {
  // Las huellas las escribió ejemplos/particulas/con-clase/particulas.cpp.
  it.each([
    [36, 20, false, 'd49b4a5259027d2c84fdc7deca5ce5b5d4c1edad1f1f67d26ae72f94f4158121'],
    [36, 20, true, 'dd778382a79d55d8382e78885ad947923c5ffca83f57676d8e913ea0908016a3'],
    [200, 20, true, '11c3705cf3944a82e2ed6b17f4da39f1427ea65cacc542c1190f536778e27b91'],
  ])(
    'con las cuatro clases, %i partículas y %i pasos (fuerzas: %s) da la huella de C++',
    (n, pasos, con, huella) => {
      expect(huellaConClases(caja(n, CUATRO_CLASES, con), pasos)).toBe(huella);
    },
  );

  it('un paso cuenta, guarda la rejilla si hay fuerzas y no toca la caja anterior', () => {
    const antes = caja(12, TRES_CLASES, true);
    const copia = structuredClone(antes);
    for (const avanzar of [avanzarConClases, avanzarPorClases]) {
      const despues = avanzar(antes);
      expect(despues.paso).toBe(1);
      expect(despues.rejilla?.ordenadas.map((p) => p.id)).toEqual(despues.particulas.map((p) => p.id));
      expect(avanzar({ ...antes, conFuerzas: false }).rejilla).toBeNull();
    }
    expect(antes).toEqual(copia);
  });
});
