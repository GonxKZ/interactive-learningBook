import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelCoordinador } from './instrumento.ts';
import { esFinal, LUGARES, motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const accion: fc.Arbitrary<Accion> = fc.record({
  tipo: fc.constantFrom('seguir', 'apagar', 'preguntar', 'encender'),
});

probarAccionesDelLector(mesaDelCoordinador, accion, { historias: 40 });

test.prop([fc.integer({ min: 0, max: 122 }), fc.boolean(), fc.array(accion, { maxLength: 30 })])(
  'haga lo que haga el lector nadie acaba distinto, y si Madrid vuelve se enteran todas',
  (apagon, francfortPuede, acciones) => {
    let estado: Estado = motor.iniciar({ apagon, francfortPuede });
    const mira = (): void => {
      expect(motor.invariantes.filter(({ seCumple }) => !seCumple(estado))).toEqual([]);
    };
    for (const una of acciones) {
      ({ estado } = motor.reducir(estado, una));
      mira();
    }
    for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
      ({ estado } = motor.reducir(estado, toca));
      mira();
    }
    expect(LUGARES.every((lugar) => esFinal(estado.maquinas[lugar].situacion))).toBe(true);
  },
);
