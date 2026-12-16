import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { avanzarPasos, crearEstadoInicial, huellaCanonico } from './modelo.ts';
import {
  avanzarConClases,
  avanzarConClasesPasos,
  avanzarConClasesPorClase,
  crearEstadoConClases,
  huellaConClases,
} from './clases.ts';

describe('propiedades de la extensión de clases para lab10', () => {
  test.prop([
    fc.integer({ min: 1, max: 32 }),
    fc.integer({ min: 0, max: 5 }),
    fc.integer({ min: 0, max: 50_000 }),
  ])(
    'solo chispa con fuerzas activas conserva el SHA-256 exacto del modelo P base',
    (cuantas, pasos, semilla) => {
      const base = avanzarPasos(crearEstadoInicial(cuantas, semilla), pasos);
      const extendido = avanzarConClasesPasos(
        crearEstadoConClases({ cuantas, semilla, clasesActivas: ['chispa'], conFuerzas: true }),
        pasos,
      );
      expect(huellaConClases(extendido.particulas)).toBe(huellaCanonico(base.particulas));
    },
  );

  test.prop([
    fc.integer({ min: 3, max: 36 }),
    fc.integer({ min: 0, max: 50_000 }),
    fc.integer({ min: 0, max: 256 }),
    fc.boolean(),
  ])(
    'el tamaño del campo frío nunca altera el SHA-256 ni saca partículas de la caja',
    (cuantas, semilla, bytesFriosExtra, conFuerzas) => {
      const a = avanzarConClasesPasos(
        crearEstadoConClases({ cuantas, semilla, bytesFriosExtra: 0, conFuerzas }),
        3,
      );
      const b = avanzarConClasesPasos(
        crearEstadoConClases({ cuantas, semilla, bytesFriosExtra, conFuerzas }),
        3,
      );
      expect(huellaConClases(b.particulas)).toBe(huellaConClases(a.particulas));
      for (const p of b.particulas) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(b.lado);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(b.lado);
      }
    },
  );

  test.prop([fc.integer({ min: 4, max: 40 }), fc.integer({ min: 0, max: 50_000 }), fc.boolean()])(
    'recorrer por clase (SoA/ECS) da la misma huella que el paso intercalado',
    (cuantas, semilla, conFuerzas) => {
      const inicial = crearEstadoConClases({
        cuantas,
        semilla,
        clasesActivas: ['chispa', 'humo', 'metralla', 'brasa'],
        conFuerzas,
      });
      const intercalado = avanzarConClases(inicial);
      const porClase = avanzarConClasesPorClase(inicial);
      expect(huellaConClases(porClase.particulas)).toBe(huellaConClases(intercalado.particulas));
    },
  );
});
