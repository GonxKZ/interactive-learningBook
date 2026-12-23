import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDePrediccion } from './mesa.ts';
import { motorDePrediccion } from './motor.ts';
import { PREDICTORES } from './tipos.ts';
import type { AccionDePrediccion, ConfiguracionDePrediccion, EstadoDePrediccion } from './tipos.ts';

const accion: fc.Arbitrary<AccionDePrediccion> = fc.oneof(
  fc.constantFrom<AccionDePrediccion>({ tipo: 'apostar' }, { tipo: 'resolver' }, { tipo: 'salto' }),
  fc.record({ tipo: fc.constant('varios'), cuantos: fc.oneof(fc.integer(), fc.constant(Number.NaN)) }),
  fc.record({ tipo: fc.constant('decidir'), tomado: fc.boolean() }),
);

probarAccionesDelLector(mesaDePrediccion, accion);

const configuracion: fc.Arbitrary<ConfiguracionDePrediccion> = fc.record({
  tira: fc.record({
    tipo: fc.constant('escrita'),
    filas: fc
      .array(fc.string({ unit: fc.constantFrom('S', 'N'), minLength: 1, maxLength: 12 }), {
        minLength: 1,
        maxLength: 3,
      })
      .map((filas) => filas.join('\n')),
    repeticiones: fc.integer({ min: 1, max: 6 }),
  }),
  predictor: fc.record({
    tipo: fc.constantFrom(...PREDICTORES),
    contadores: fc.integer({ min: 0, max: 200 }),
    bitsDeHistoria: fc.integer({ min: 0, max: 32 }),
    historias: fc.array(fc.integer({ min: 1, max: 32 }), { maxLength: 4 }),
    entradasPorTabla: fc.integer({ min: 1, max: 32 }),
    bitsDeEtiqueta: fc.integer({ min: 2, max: 12 }),
    pila: fc.integer({ min: 0, max: 4 }),
    empiezanEn: fc.integer({ min: 0, max: 3 }),
  }),
  ciclosPorFallo: fc.integer({ min: 0, max: 20 }),
});

const hastaElFinal = (inicial: EstadoDePrediccion): readonly EstadoDePrediccion[] => {
  const estados = [inicial];
  for (;;) {
    const estado = estados.at(-1) ?? inicial;
    const accionDelPiloto = motorDePrediccion.siguiente(estado);
    if (accionDelPiloto === null) return estados;
    estados.push(motorDePrediccion.reducir(estado, accionDelPiloto).estado);
  }
};

describe('con cualquier predictor y cualquier tira', () => {
  test.prop([configuracion], { numRuns: 60 })('se cumplen los invariantes en todos los pasos', (cual) => {
    for (const estado of hastaElFinal(motorDePrediccion.iniciar(cual)))
      for (const { nombre, seCumple } of motorDePrediccion.invariantes)
        expect(seCumple(estado), nombre).toBe(true);
  });

  test.prop([configuracion], { numRuns: 60 })(
    'ir por partes, de salto en salto o de golpe acaba igual',
    (cual) => {
      const porPartes = hastaElFinal(motorDePrediccion.iniciar(cual)).at(-1);
      const saltos = hastaElFinal(motorDePrediccion.iniciar({ ...cual, deSaltoEnSalto: true })).at(-1);
      const deGolpe = motorDePrediccion.reducir(motorDePrediccion.iniciar(cual), {
        tipo: 'varios',
        cuantos: 2000,
      });
      expect(deGolpe.estado).toEqual(porPartes);
      expect({ ...saltos, configuracion: cual }).toEqual(porPartes);
    },
  );

  test.prop([configuracion, fc.boolean()], { numRuns: 60 })(
    'cambiar el resultado de un salto no cambia ninguna apuesta anterior ni la suya',
    (cual) => {
      const inicial = motorDePrediccion.iniciar(cual);
      const estados = hastaElFinal(inicial);
      const cortado = Math.floor(inicial.tira.length / 2);
      const alReves = {
        ...inicial,
        tira: inicial.tira.map((salto, orden) =>
          orden === cortado ? { ...salto, tomado: !salto.tomado } : salto,
        ),
      };
      const otros = hastaElFinal(alReves);
      for (let paso = 0; paso <= 2 * cortado + 1; paso += 1)
        expect(otros[paso]?.apuesta).toEqual(estados[paso]?.apuesta);
    },
  );
});
