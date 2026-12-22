import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { mesaDeCuenta } from './_pruebas/cuenta.ts';
import type { AccionDeCuenta, ConfiguracionDeCuenta } from './_pruebas/cuenta.ts';
import { crearReproductor, duracion, instantes, VELOCIDADES } from './reproductor.ts';
import type { Orden } from './reproductor.ts';

const configuracion = fc.record({
  hilos: fc.integer({ min: 1, max: 3 }),
  vueltas: fc.integer({ min: 0, max: 3 }),
});
const marca = fc.integer({ min: -2, max: 14 });

const ordenes: fc.Arbitrary<Orden<ConfiguracionDeCuenta, AccionDeCuenta>> = fc.oneof(
  fc.record({ tipo: fc.constant('ir' as const), marca }),
  fc.constantFrom(
    { tipo: 'adelante' as const },
    { tipo: 'atras' as const },
    { tipo: 'pausar' as const },
    { tipo: 'latido' as const },
    { tipo: 'seguir' as const },
    { tipo: 'calcular' as const },
    { tipo: 'deshacer' as const },
    { tipo: 'reiniciar' as const },
  ),
  fc.record({ tipo: fc.constant('reproducir' as const), sentido: fc.constantFrom(-1 as const, 1 as const) }),
  fc.record({ tipo: fc.constant('velocidad' as const), velocidad: fc.constantFrom(...VELOCIDADES) }),
  fc.record({
    tipo: fc.constant('actuar' as const),
    pista: fc.integer({ min: 0, max: 2 }),
    accion: fc.record({ hilo: fc.integer({ min: 0, max: 4 }) }),
  }),
  fc.record(
    {
      tipo: fc.constant('configurar' as const),
      configuraciones: fc.array(configuracion, { minLength: 1, maxLength: 2 }),
      moviendo: fc.constantFrom('hilos', 'vueltas'),
    },
    { requiredKeys: ['tipo', 'configuraciones'] },
  ),
  fc.record({ tipo: fc.constant('contestar' as const), opcion: fc.option(fc.integer({ min: 0, max: 3 })) }),
);

const escenas = fc.constantFrom(...mesaDeCuenta.escenarios.map(({ id }) => id));
/** Lotes pequeños, para que también haya historias a medio calcular. */
const reproductores = fc.integer({ min: 1, max: 6 }).map((lote) => crearReproductor(mesaDeCuenta, lote));

describe('el reproductor, le manden lo que le manden', () => {
  test.prop([reproductores, escenas, fc.array(ordenes, { maxLength: 25 })])(
    'enseña siempre un estado al que se llega dando sus pasos',
    (reproductor, escena, lista) => {
      let ahora = reproductor.abrir(escena);
      for (const orden of lista) {
        ahora = reproductor.ordenar(ahora, orden);
        expect(ahora.marca).toBeGreaterThanOrEqual(0);
        expect(ahora.marca).toBeLessThan(ahora.marcas.length);
        expect(ahora.marcas.length - 1).toBeLessThanOrEqual(Math.max(duracion(ahora), ahora.horizonte));
        for (const instante of instantes(ahora)) {
          const { motor } = mesaDeCuenta;
          if (instante.anterior === null || instante.dado === null) {
            expect(instante.paso).toBe(0);
          } else {
            const { estado, sucesos } = motor.reducir(instante.anterior, instante.dado.accion);
            expect(instante.estado).toEqual(estado);
            expect(instante.sucesos).toEqual(sucesos);
          }
        }
      }
    },
  );

  test.prop([reproductores, escenas, fc.array(ordenes, { maxLength: 15 }), ordenes])(
    'deshace la última decisión y deja la historia como estaba',
    (reproductor, escena, lista, ultima) => {
      const antes = lista.reduce(reproductor.ordenar, reproductor.abrir(escena, { apuesta: 'pasada' }));
      const despues = reproductor.ordenar(antes, ultima);
      if (despues.anteriores.length <= antes.anteriores.length) return;
      const vuelta = reproductor.ordenar(despues, { tipo: 'deshacer' });
      expect(vuelta.marca).toBe(antes.marca);
      expect(instantes(vuelta).map(({ estado }) => estado)).toEqual(
        instantes(antes).map(({ estado }) => estado),
      );
    },
  );
});
