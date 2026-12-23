import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { avisos, callados, equivocados, ETIQUETAS } from './estado.ts';
import { mesaDeLasEtiquetas } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

const nombre = fc.constantFrom('A', 'B', 'C', 'D');
const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constant('pedir' as const), bytes: fc.integer({ min: 1, max: 48 }) }),
  fc.record({ tipo: fc.constant('liberar' as const), puntero: nombre }),
  fc.record({ tipo: fc.constant('usar' as const), puntero: nombre, byte: fc.integer({ min: -32, max: 64 }) }),
  fc.record({ tipo: fc.constant('reutilizar' as const), puntero: nombre }),
);

probarAccionesDelLector(mesaDeLasEtiquetas, acciones);

const configuraciones: fc.Arbitrary<Configuracion> = fc.record({
  semilla: fc.nat(),
  regla: fc.constantFrom('cualquiera' as const, 'distinta' as const),
  guion: fc.constant([]),
});
const alFinal = (configuracion: Configuracion, historia: readonly Accion[]): Estado =>
  historia.reduce((estado, accion) => motor.reducir(estado, accion).estado, motor.iniciar(configuracion));

describe('en cualquier historia', () => {
  test.prop([configuraciones, fc.array(acciones, { maxLength: 40 })])(
    'se cumple lo que promete el motor y las etiquetas son de cuatro bits',
    (configuracion, historia) => {
      const estado = alFinal(configuracion, historia);
      for (const { seCumple } of motor.invariantes) expect(seCumple(estado)).toBe(true);
      expect(estado.granos.every(({ etiqueta }) => etiqueta >= 0 && etiqueta < ETIQUETAS)).toBe(true);
      expect(avisos(estado) + callados(estado)).toBe(equivocados(estado).length);
    },
  );

  test.prop([fc.nat(), fc.array(acciones, { maxLength: 40 })])(
    'con la regla de las distintas, un bloque no se confunde con lo que tiene al lado',
    (semilla, historia) => {
      const { granos } = alFinal({ semilla, regla: 'distinta', guion: [] }, historia);
      granos.slice(1).forEach((grano, i) => {
        const anterior = granos[i];
        if (anterior !== undefined && anterior.dueno !== grano.dueno)
          expect(grano.etiqueta).not.toBe(anterior.etiqueta);
      });
    },
  );
});

describe('con la regla de las distintas', () => {
  test.prop([fc.nat(), fc.integer({ min: 1, max: 128 })])(
    'la primera vez que se reutiliza un sitio, el puntero viejo da aviso',
    (semilla, bytes) => {
      const estado = alFinal({ semilla, regla: 'distinta', guion: [] }, [
        { tipo: 'pedir', bytes },
        { tipo: 'liberar', puntero: 'A' },
        { tipo: 'pedir', bytes },
        { tipo: 'usar', puntero: 'A', byte: 0 },
        { tipo: 'usar', puntero: 'B', byte: 0 },
      ]);
      expect(avisos(estado)).toBe(1);
      expect(callados(estado)).toBe(0);
    },
  );
});

describe('al azar', () => {
  test.prop([fc.nat()], { numRuns: 5 })('un puntero viejo pasa una de cada dieciséis veces', (semilla) => {
    const VECES = 4000;
    let estado = alFinal({ semilla, regla: 'cualquiera', guion: [] }, [
      { tipo: 'pedir', bytes: 16 },
      { tipo: 'liberar', puntero: 'A' },
    ]);
    let coinciden = 0;
    for (let vez = 0; vez < VECES; vez += 1) {
      estado = motor.reducir(estado, { tipo: 'reutilizar', puntero: 'A' }).estado;
      if (estado.granos[0]?.etiqueta === estado.punteros[0]?.etiqueta) coinciden += 1;
    }
    expect(coinciden / VECES).toBeGreaterThan(1 / 16 - 0.02);
    expect(coinciden / VECES).toBeLessThan(1 / 16 + 0.02);
  });
});
