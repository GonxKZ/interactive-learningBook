import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { instrumento } from './instrumento.ts';
import type { Accion } from './lectura.ts';

const { motor } = instrumento;
const numero = fc.oneof(
  fc.integer({ min: -2, max: 70_000 }),
  fc.integer({ min: 0, max: 5_000_000_000_000 }),
  fc.constantFrom(0.5, Number.NaN),
);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant({ tipo: 'avanzar' as const }) },
  { weight: 2, arbitrary: numero.map((posicion) => ({ tipo: 'pedir' as const, posicion })) },
  { weight: 1, arbitrary: numero.map((tamano) => ({ tipo: 'cambiar-tamano' as const, tamano })) },
  { weight: 1, arbitrary: fc.constant({ tipo: 'olvidar' as const }) },
);

probarAccionesDelLector(instrumento, accion);

test.prop([
  fc.constantFrom(1024 as const, 2048 as const, 4096 as const),
  fc.array(accion, { maxLength: 30 }),
])(
  'pida lo que pida, los invariantes se cumplen y todo lo que se ve se puede examinar',
  (bytesPorBloque, acciones) => {
    let estado = motor.iniciar({ bytesPorBloque, tamano: 100_000_000, posicion: 90_000_000 });
    for (const pedida of acciones) {
      const paso = motor.reducir(estado, pedida);
      ({ estado } = paso);
      expect(paso.sucesos.length).toBeGreaterThan(0);
      for (const suceso of paso.sucesos) expect(motor.narrar(suceso).texto).toMatch(/^[A-ZÁÉÍÓÚ].*\.$/u);
      for (const { nombre, seCumple } of motor.invariantes) expect(seCumple(estado), nombre).toBe(true);
      for (const id of motor.piezas(estado)) {
        const viva = motor.examinar(estado, id);
        expect(viva?.padre).toBeNull();
        for (const parte of viva?.partes ?? []) expect(motor.examinar(estado, parte)?.padre).toBe(id);
        for (const { hacia } of viva?.relaciones ?? []) expect(motor.examinar(estado, hacia)).not.toBeNull();
      }
    }
  },
);
