import { fc } from '@fast-check/vitest';
import { expect, it } from 'vitest';
import { responderEscena } from '../respuestas.ts';
import { explorarMesa } from '../revision.ts';
import { probarAccionesDelLector, probarMesa } from './arnes.ts';
import { mesaDelTurno } from './turno.ts';

probarMesa(mesaDelTurno, { espacioCompleto: true });
probarAccionesDelLector(mesaDelTurno, fc.record({ hilo: fc.integer({ min: -1, max: 3 }) }));

it('con cerrojo no coinciden nunca, y sin él, sí', () => {
  const [escena] = mesaDelTurno.escenarios;
  expect(responderEscena(mesaDelTurno.motor, escena)).toMatchObject({
    opcion: 2,
    explicacion: 'Con cerrojo llega a haber 1 dentro, y sin él, 2.',
  });
  expect(explorarMesa(mesaDelTurno).recorridos.map(({ estados }) => estados)).toEqual([8, 12]);
});
