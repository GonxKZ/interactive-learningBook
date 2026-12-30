import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { total } from './estado.ts';
import { mesaDeLaCacheIdeal } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';
import { CABIDAS, TESELAS } from './producto.ts';

const teselas = fc.constantFrom(...TESELAS);
const cabidas = fc.constantFrom(...CABIDAS);
const acciones: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 6, arbitrary: fc.constant({ tipo: 'seguir' as const }) },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('partir' as const), tesela: teselas }) },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('agrandar' as const), cabida: cabidas }) },
);

probarAccionesDelLector(mesaDeLaCacheIdeal, acciones);

describe('en cualquier tramo', () => {
  test.prop([teselas, fc.constantFrom(8, 16, 32), fc.integer({ min: 1, max: 16 })])(
    'con el doble de caché nunca se traen más líneas',
    (tesela, cabida, pasos) => {
      const doble = CABIDAS.find((otra) => otra === 2 * cabida) ?? 64;
      const [justa, grande] = [cabida, doble].map((cual) => {
        let estado = motor.iniciar({ tesela, cabida: CABIDAS.find((una) => una === cual) ?? 8 });
        for (let paso = 0; paso < pasos; paso += 1) estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
        return total(estado.traidas);
      });
      expect(grande).toBeLessThanOrEqual(justa ?? 0);
    },
  );
});
