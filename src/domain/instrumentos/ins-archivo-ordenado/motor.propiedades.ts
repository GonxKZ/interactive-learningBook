import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { clavesDe, MAYOR } from './estado.ts';
import { mesaDelArchivoOrdenado } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';

const claves = fc.integer({ min: 0, max: MAYOR });
const acciones: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 3, arbitrary: fc.constant({ tipo: 'seguir' as const }) },
  { weight: 6, arbitrary: fc.record({ tipo: fc.constant('meter' as const), clave: claves }) },
  { weight: 1, arbitrary: fc.constant({ tipo: 'vaciar' as const }) },
);

probarAccionesDelLector(mesaDelArchivoOrdenado, acciones);

describe('en cualquier orden', () => {
  test.prop([fc.uniqueArray(claves, { maxLength: 16 }), fc.boolean()])(
    'están todas, en orden, y se ha movido por lo menos una por clave',
    (metidas, huecos) => {
      const { estado } = metidas.reduce(
        (tras, clave) => motor.reducir(tras.estado, { tipo: 'meter', clave }),
        { estado: motor.iniciar({ huecos, claves: [] }) },
      );
      expect(clavesDe(estado.casillas)).toEqual(metidas.toSorted((una, otra) => una - otra));
      expect(estado.movidas).toBeGreaterThanOrEqual(metidas.length);
      expect(estado.metidas).toBe(metidas.length);
    },
  );
});
