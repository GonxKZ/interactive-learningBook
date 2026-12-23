import { expect, it } from 'vitest';
import { iniciar, reducir } from '#dominio/instrumentos/ins-planificador-de-juguete/planificador.ts';
import type { Suceso } from '#dominio/instrumentos/ins-planificador-de-juguete/planificador.ts';
import { viajes } from './viajes.ts';

const inicio = iniciar({
  politica: 'expropiativa',
  turnos: true,
  tic: 1,
  tareas: [
    { nombre: 'motor', prioridad: 1, ritmo: { periodo: 5, trabajo: 2 } },
    { nombre: 'calcula', prioridad: 0, ritmo: null },
  ],
});

it('a la que le toca le cae del reloj el trabajo, al final del paso', () => {
  let paso = reducir(inicio, { tipo: 'seguir' });
  expect(viajes(paso)).toEqual([]);
  while (paso.estado.ahora < 5) paso = reducir(paso.estado, { tipo: 'seguir' });
  expect(viajes(paso)).toMatchObject([{ desde: 'reloj', hacia: 'tarea-1/vencidas', que: '2 ms' }]);
  expect(viajes(paso)[0]?.tramo?.[1]).toBe(1);
});

it('también si se acumula o si la llama un bucle, y no si no tiene ritmo', () => {
  const quien = { tarea: 0, nombre: 'motor' };
  const sucesos: readonly Suceso[] = [
    { tipo: 'se-acumula', quien, ahora: 5 },
    { tipo: 'le-toca', quien, ahora: 5 },
    { tipo: 'despierta', quien: { tarea: 1, nombre: 'calcula' }, ahora: 5 },
  ];
  expect(viajes({ sucesos, estado: inicio })).toHaveLength(2);
});
