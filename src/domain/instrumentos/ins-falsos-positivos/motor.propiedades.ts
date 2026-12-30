import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelFiltro } from './instrumento.ts';
import { falsosDe, motor, SITIOS_QUE_SE_PRUEBAN, unosDe } from './motor.ts';
import type { Accion } from './motor.ts';

const sitios = fc.integer({ min: 0, max: SITIOS_QUE_SE_PRUEBAN + 1 });
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant<Accion>({ tipo: 'seguir' }),
  sitios.map((cuantos): Accion => ({ tipo: 'poner-sitios', sitios: cuantos })),
);

probarAccionesDelLector(mesaDelFiltro, accion);

test.prop([
  fc.integer({ min: 4, max: 12 }),
  fc.integer({ min: 1, max: SITIOS_QUE_SE_PRUEBAN }),
  fc.constantFrom(64, 128, 256),
  fc.array(accion, { maxLength: 20 }),
])(
  'ni los bits a uno ni los falsos bajan mientras no se cambian los sitios',
  (bitsPorClave, cuantos, claves, acciones) => {
    let estado = motor.iniciar({ bitsPorClave, sitios: cuantos, claves, seGuardan: true });
    for (const una of acciones) {
      const { estado: despues } = motor.reducir(estado, una);
      if (una.tipo === 'seguir') {
        expect(unosDe(despues).size).toBeGreaterThanOrEqual(unosDe(estado).size);
        expect(falsosDe(despues).length).toBeGreaterThanOrEqual(falsosDe(estado).length);
      }
      expect(despues.probados).toEqual([...new Set(despues.probados)].toSorted((a, b) => a - b));
      estado = despues;
    }
  },
);
