import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { dosHilos, motorDeCuenta } from './_pruebas/cuenta.ts';
import type { MotorDeCuenta } from './_pruebas/cuenta.ts';
import { alargar, alinear, empezar } from './pista.ts';

const configuraciones = fc.record({
  hilos: fc.integer({ min: 1, max: 3 }),
  vueltas: fc.integer({ min: 0, max: 4 }),
});

/** Un reloj irregular: cada suma tarda lo que diga la lista, también nada. */
const relojes = fc.array(fc.integer({ min: 0, max: 5 }), { minLength: 12, maxLength: 12 });

const conReloj = (duraciones: readonly number[]): MotorDeCuenta => ({
  ...motorDeCuenta,
  reloj: {
    momento: ({ cuenta, hilos }) =>
      duraciones.slice(0, cuenta).reduce((suma, cada) => suma + cada, 0) * hilos.length,
    describir: String,
  },
});

describe('dos historias alineadas', () => {
  test.prop([configuraciones, configuraciones, relojes, fc.nat(12), fc.nat(12)])(
    'no pierden pasos, no retroceden y lo ya alineado no cambia al calcular más',
    (una, otra, duraciones, primeros, segundos) => {
      const motor = conReloj(duraciones);
      const inicio = [una, otra].map((configuracion) =>
        empezar(motor, { ...dosHilos, configuracion }, configuracion),
      );
      const enteras = inicio.map((pista) => alargar(motor, pista, 50, 50));
      const aMedias = [primeros, segundos].map((cuantos, lugar) => {
        const pista = inicio[lugar];
        if (pista === undefined) throw new Error('Falta una historia');
        return alargar(motor, pista, 50, cuantos);
      });
      const marcas = alinear(motor, enteras);

      expect(marcas[0]).toEqual([0, 0]);
      expect(marcas.at(-1)).toEqual(enteras.map(({ pasos }) => pasos.length));
      marcas.slice(1).forEach((marca, lugar) => {
        const saltos = marca.map((paso, cual) => paso - (marcas[lugar]?.[cual] ?? 0));
        expect(saltos.every((salto) => salto === 0 || salto === 1)).toBe(true);
        expect(saltos).toContain(1);
      });

      const parciales = alinear(motor, aMedias);
      expect(marcas.slice(0, parciales.length)).toEqual(parciales);
    },
  );

  test.prop([configuraciones, configuraciones, relojes])(
    'en cada marca, ninguna va por delante de lo que la otra ya ha vivido',
    (una, otra, duraciones) => {
      const motor = conReloj(duraciones);
      const pistas = [una, otra].map((configuracion) =>
        alargar(motor, empezar(motor, { ...dosHilos, configuracion }, configuracion), 50, 50),
      );
      const momentos = pistas.map(({ partida, pasos }) =>
        [partida, ...pasos.map(({ estado }) => estado)].map((estado) => motor.reloj?.momento(estado) ?? 0),
      );
      for (const marca of alinear(motor, pistas)) {
        const ahora = Math.max(...marca.map((paso, cual) => momentos[cual]?.[paso] ?? 0));
        marca.forEach((paso, cual) => {
          const siguiente = momentos[cual]?.[paso + 1];
          if (siguiente !== undefined) expect(siguiente).toBeGreaterThanOrEqual(ahora);
        });
      }
    },
  );
});
