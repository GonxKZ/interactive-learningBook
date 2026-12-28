import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { insSemanticasDeEvaluacion } from './instrumento.ts';
import { GASTO_MAYOR, motor, salidaDe, seCumple, SEMANTICAS } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const gasto = fc.integer({ min: -GASTO_MAYOR, max: GASTO_MAYOR });
const manejador = fc.constantFrom('avisa' as const, 'lanza' as const);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant({ tipo: 'seguir' as const }),
  fc.record({ tipo: fc.constant('pedir' as const), gasto: fc.oneof(gasto, fc.double()) }),
  fc.record({ tipo: fc.constant('cambiar-manejador' as const), manejador }),
);
probarAccionesDelLector(insSemanticasDeEvaluacion, accion);

const hastaElFinal = (estado: Estado): Estado => {
  const siguiente = motor.siguiente(estado);
  return siguiente === null ? estado : hastaElFinal(motor.reducir(estado, siguiente).estado);
};

test.prop([gasto, gasto, manejador])(
  'solo se nota la diferencia si la condición es falsa',
  (saldo, pedido, suyo) => {
    const final = hastaElFinal(motor.iniciar({ saldo, gasto: pedido, manejador: suyo }));
    const distintas = new Set(SEMANTICAS.map((una) => salidaDe(final.caminos[una], final).join('\n')));
    expect(distintas.size === 1).toBe(seCumple(final));
  },
);
