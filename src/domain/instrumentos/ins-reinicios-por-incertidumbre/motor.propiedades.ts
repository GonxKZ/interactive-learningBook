import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLosReinicios } from './instrumento.ts';
import { ATRASO, motor } from './motor.ts';
import type { Accion } from './motor.ts';

probarAccionesDelLector(mesaDeLosReinicios, fc.constant<Accion>({ tipo: 'seguir' }), { historias: 10 });

test.prop([fc.nat(500), fc.integer({ min: -ATRASO, max: ATRASO })])(
  'sea cual sea el margen, acaba, y con todo lo leído de la misma hora',
  (margen, reloj) => {
    let estado = motor.iniciar({ margen, reloj });
    for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
      ({ estado } = motor.reducir(estado, toca));
      for (const { nombre, seCumple, exigible } of motor.invariantes)
        if (exigible?.(estado) ?? true) expect([nombre, seCumple(estado)]).toEqual([nombre, true]);
      expect(estado.intentos).toBeLessThan(4);
    }
    expect(estado.leidos).toHaveLength(5);
  },
);
