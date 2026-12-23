import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeFlushReload } from './instrumento.ts';
import { candidatas, motor } from './motor.ts';
import type { Accion, Configuracion } from './motor.ts';

probarAccionesDelLector(
  mesaDeFlushReload,
  fc.oneof(
    fc.constantFrom<Accion>({ tipo: 'preparar' }, { tipo: 'dejar-actuar' }),
    fc.integer({ min: 0, max: 15 }).map((linea): Accion => ({ tipo: 'medir', linea })),
  ),
);

const configuraciones: fc.Arbitrary<Configuracion> = fc
  .record({
    lineas: fc.integer({ min: 2, max: 20 }),
    cual: fc.nat(),
    ruido: fc.integer({ min: 0, max: 150 }),
    rondas: fc.integer({ min: 1, max: 4 }),
    semilla: fc.integer({ min: 1, max: 2147483646 }),
  })
  .map(({ lineas, cual, ...resto }) => ({
    ...resto,
    lineas,
    secreto: cual % lineas,
    acierto: 120,
    fallo: 480,
    umbral: 300,
    ajenas: [],
    vaciar: true,
  }));

test.prop([configuraciones])(
  'si el ruido no llega al umbral y nadie más lee, se acierta siempre',
  (configuracion) => {
    let estado = motor.iniciar(configuracion);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
      estado = motor.reducir(estado, accion).estado;
    expect(candidatas(estado)).toEqual([configuracion.secreto]);
    expect(estado.hechas).toBe(configuracion.lineas * configuracion.rondas);
  },
);
