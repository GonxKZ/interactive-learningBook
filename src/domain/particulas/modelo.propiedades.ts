import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  avanzar,
  avanzarPasos,
  calcularFuerzas,
  celdaDe,
  crearEstadoInicial,
  empujar,
  ordenarPorCeldas,
  particulasDeCelda,
  volcarCanonico,
} from './modelo.ts';

const cajas = fc
  .record({
    cuantas: fc.integer({ min: 1, max: 90 }),
    semilla: fc.integer({ min: 0, max: 2 ** 32 - 1 }),
    pasos: fc.integer({ min: 0, max: 6 }),
  })
  .map(({ cuantas, semilla, pasos }) => avanzarPasos(crearEstadoInicial(cuantas, semilla), pasos));

describe('la rejilla', () => {
  test.prop([cajas])('reparte todas las partículas, y dentro de una celda no cambia su orden', (caja) => {
    const { celdasPorLado, particulas } = caja;
    const rejilla = ordenarPorCeldas(particulas, celdasPorLado);
    expect(rejilla.inicio.at(-1)).toBe(particulas.length);
    for (const [celda, cuantas] of rejilla.histograma.entries()) {
      const enLaCelda = particulas.filter((p) => celdaDe(p.x, p.y, celdasPorLado) === celda);
      expect(particulasDeCelda(rejilla, celda)).toEqual(enLaCelda);
      expect(cuantas).toBe(enLaCelda.length);
    }
  });

  test.prop([cajas])('mirar solo las celdas vecinas no se deja a nadie', (caja) => {
    const rejilla = ordenarPorCeldas(caja.particulas, caja.celdasPorLado);
    for (const { sobre, fx, fy } of calcularFuerzas(rejilla)) {
      // Se suman en el orden de la rejilla, así que tienen que salir los mismos bits.
      const empujes = rejilla.ordenadas.flatMap((otra) =>
        otra === sobre ? [] : (empujar(sobre, otra) ?? []),
      );
      expect(fx).toBe(empujes.reduce((suma, empuje) => Math.fround(suma + empuje.fx), 0));
      expect(fy).toBe(empujes.reduce((suma, empuje) => Math.fround(suma + empuje.fy), 0));
    }
  });
});

describe('la caja', () => {
  test.prop([cajas])('ni pierde ni gana partículas, y ninguna se sale', (caja) => {
    const { particulas, lado, cuantas } = avanzar(caja);
    expect(particulas.map((p) => p.id).toSorted((a, b) => a - b)).toEqual(
      Array.from({ length: cuantas }, (_, id) => id),
    );
    for (const { x, y } of particulas) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(lado);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(lado);
    }
  });

  test.prop([cajas])('todos sus números son float', (caja) => {
    for (const p of avanzar(caja).particulas) {
      for (const valor of [p.x, p.y, p.vx, p.vy]) expect(Math.fround(valor)).toBe(valor);
    }
  });

  test.prop([cajas])('dos partículas se empujan lo mismo en sentidos contrarios', ({ particulas }) => {
    const [a, b] = particulas;
    if (a === undefined || b === undefined) return;
    const ida = empujar(a, b);
    const vuelta = empujar(b, a);
    expect(vuelta === null).toBe(ida === null);
    if (ida === null || vuelta === null) return;
    expect(ida.fx + vuelta.fx).toBe(0);
    expect(ida.fy + vuelta.fy).toBe(0);
  });

  test.prop([cajas, fc.nat()])('el volcado no depende del orden en memoria', ({ particulas }, corte) => {
    const desde = corte % particulas.length;
    const giradas = [...particulas.slice(desde), ...particulas.slice(0, desde)];
    expect(volcarCanonico(giradas)).toBe(volcarCanonico(particulas));
  });
});
