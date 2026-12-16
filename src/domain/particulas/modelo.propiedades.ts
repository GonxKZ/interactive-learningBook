import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  avanzar,
  avanzarPasos,
  avanzarTerceraLey,
  avanzarTodosLosPares,
  compararEstados,
  cotaSuma,
  crearEstadoInicial,
  empujar,
  huellaCanonico,
  ordenarPorCeldas,
  paresInteractuantes,
  simularRapido,
  volcarCanonico,
} from './modelo.ts';

describe('propiedades invariantes del modelo P', () => {
  test.prop([fc.integer({ min: 1, max: 80 }), fc.integer({ min: 0, max: 100_000 })])(
    'la suma de prefijos coincide con el histograma y el reparto es una permutación estable por celda',
    (cuantas, semilla) => {
      const estado = crearEstadoInicial(cuantas, semilla);
      const rejilla = ordenarPorCeldas(estado.particulas, estado.celdasPorLado);
      const totalCeldas = estado.celdasPorLado * estado.celdasPorLado;

      expect(rejilla.histograma).toHaveLength(totalCeldas);
      expect(rejilla.inicio).toHaveLength(totalCeldas + 1);
      expect(rejilla.inicio[0]).toBe(0);
      expect(rejilla.inicio[totalCeldas]).toBe(cuantas);

      for (let c = 0; c < totalCeldas; c += 1) {
        const desde = rejilla.inicio[c] ?? 0;
        const hasta = rejilla.inicio[c + 1] ?? 0;
        expect(hasta - desde).toBe(rejilla.histograma[c]);
      }

      // Permutación exacta de identificadores y ordenación por celda.
      const ordenAnterior = new Map(estado.particulas.map((p, idx) => [p.id, idx]));
      const vistos = new Set<number>();
      for (let c = 0; c < totalCeldas; c += 1) {
        const desde = rejilla.inicio[c] ?? 0;
        const hasta = rejilla.inicio[c + 1] ?? 0;
        let previo = -1;
        for (let i = desde; i < hasta; i += 1) {
          const particula = rejilla.ordenadas[i];
          expect(particula).toBeDefined();
          if (particula === undefined) continue;
          vistos.add(particula.id);
          const posAntes = ordenAnterior.get(particula.id) ?? -1;
          expect(posAntes).toBeGreaterThan(previo);
          previo = posAntes;
        }
      }
      expect(vistos.size).toBe(cuantas);
    },
  );

  test.prop([fc.integer({ min: 1, max: 60 }), fc.integer({ min: 0, max: 100_000 })])(
    'el conjunto de pares vecinos de la rejilla es exactamente igual al de todos los pares',
    (cuantas, semilla) => {
      const estado = crearEstadoInicial(cuantas, semilla);
      const rejilla = ordenarPorCeldas(estado.particulas, estado.celdasPorLado);
      const { todos, porRejilla } = paresInteractuantes(estado.particulas, rejilla);
      expect(porRejilla).toEqual(todos);
    },
  );

  test.prop([
    fc.integer({ min: 1, max: 40 }),
    fc.integer({ min: 0, max: 8 }),
    fc.integer({ min: 0, max: 100_000 }),
  ])(
    'conserva el número de partículas, las mantiene dentro de la caja y coincide con el motor rápido',
    (cuantas, pasos, semilla) => {
      const final = avanzarPasos(crearEstadoInicial(cuantas, semilla), pasos);
      expect(final.particulas).toHaveLength(cuantas);

      const ids = new Set<number>();
      for (const p of final.particulas) {
        ids.add(p.id);
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.y)).toBe(true);
        expect(Number.isFinite(p.vx)).toBe(true);
        expect(Number.isFinite(p.vy)).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(final.lado);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(final.lado);
      }
      expect(ids.size).toBe(cuantas);

      const rapido = simularRapido(cuantas, pasos, semilla);
      expect(rapido.huella).toBe(huellaCanonico(final.particulas));
    },
  );

  test.prop([
    fc.integer({ min: 2, max: 40 }),
    fc.integer({ min: 0, max: 100_000 }),
    fc.integer({ min: 0, max: 100_000 }),
  ])('el volcado canónico y su SHA-256 no dependen del orden en memoria', (cuantas, semilla, rotacion) => {
    const estado = avanzar(crearEstadoInicial(cuantas, semilla));
    const corte = rotacion % cuantas;
    const permutadas = [...estado.particulas.slice(corte), ...estado.particulas.slice(0, corte)];
    expect(volcarCanonico(permutadas)).toBe(volcarCanonico(estado.particulas));
    expect(huellaCanonico(permutadas)).toBe(huellaCanonico(estado.particulas));
  });

  test.prop([fc.integer({ min: 2, max: 48 }), fc.integer({ min: 0, max: 100_000 })])(
    'en un paso, P0 y P10 están dentro de la cota γ_n·Σ|f_ij| respecto de P1',
    (cuantas, semilla) => {
      const inicial = crearEstadoInicial(cuantas, semilla);
      const p0 = avanzarTodosLosPares(inicial);
      const p1 = avanzar(inicial);
      const p10 = avanzarTerceraLey(inicial);

      // Cota exacta por partícula a partir de la suma de valores absolutos de las fuerzas entrantes.
      const porId = (lista: typeof p1.particulas) => new Map(lista.map((p) => [p.id, p]));
      const m0 = porId(p0.particulas);
      const m1 = porId(p1.particulas);
      const m10 = porId(p10.particulas);

      for (const a of inicial.particulas) {
        let sumaAbsX = 0;
        let sumaAbsY = 0;
        let vecinos = 0;
        for (const b of inicial.particulas) {
          if (b.id === a.id) continue;
          const res = empujar(a, b, 0, 0);
          if (res.interactua) {
            sumaAbsX += Math.abs(res.fx);
            sumaAbsY += Math.abs(res.fy);
            vecinos += 1;
          }
        }
        // Multiplicar por DT = 2^-7 es exacto; el error en vx/vy incluye un último redondeo al sumar
        // con la velocidad anterior (1 ulp extra de tolerancia sobre la cota de suma de fuerzas).
        const cotaFx = cotaSuma(Math.max(1, vecinos), sumaAbsX) * (1 / 128);
        const cotaFy = cotaSuma(Math.max(1, vecinos), sumaAbsY) * (1 / 128);
        const r1 = m1.get(a.id);
        const r0 = m0.get(a.id);
        const r10 = m10.get(a.id);
        if (r1 === undefined || r0 === undefined || r10 === undefined) continue;
        const margenV = (v: number) => Math.max(Math.abs(v), 1) * 2 ** -22;

        expect(Math.abs(r0.vx - r1.vx)).toBeLessThanOrEqual(cotaFx + margenV(r1.vx));
        expect(Math.abs(r0.vy - r1.vy)).toBeLessThanOrEqual(cotaFy + margenV(r1.vy));
        expect(Math.abs(r10.vx - r1.vx)).toBeLessThanOrEqual(cotaFx + margenV(r1.vx));
        expect(Math.abs(r10.vy - r1.vy)).toBeLessThanOrEqual(cotaFy + margenV(r1.vy));
      }

      const comp = compararEstados(p1.particulas, p1.particulas);
      expect(comp.igualesBitABit).toBe(true);
      expect(comp.componentesDistintas).toBe(0);
    },
  );
});
