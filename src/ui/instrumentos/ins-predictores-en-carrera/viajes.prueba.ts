import { expect, it } from 'vitest';
import { mesaDePredictores } from '#dominio/instrumentos/ins-predictores-en-carrera/instrumento.ts';
import { viajesDe } from './viajes.ts';

const { motor, escenarios } = mesaDePredictores;

it('los resultados del paso entran en la historia, y cambiar la tira no mueve nada', () => {
  const estado = motor.iniciar({ ...escenarios[0].configuracion, saltosPorPaso: 3 });
  const paso = motor.reducir(estado, { tipo: 'correr' });
  const letras = estado.tira.slice(0, 3).map(({ tomado }) => (tomado ? 'S' : 'N'));
  expect(viajesDe(paso)).toEqual([{ desde: 'tira', hacia: 'historia', que: letras.join('') }]);
  expect(viajesDe(motor.reducir(estado, { tipo: 'cambiar', donde: 0 }))).toEqual([]);
});
