import { expect, it } from 'vitest';
import { iniciar, reducir } from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import { viajes } from './viajes.ts';

it('cada trabajo que llega cae del reloj a su tarea, con lo que necesita', () => {
  const inicio = iniciar({
    regla: 'rm',
    tareas: [
      { nombre: 'A', computo: 2, periodo: 5 },
      { nombre: 'B', computo: 4, periodo: 7 },
    ],
  });
  const uno = reducir(inicio, { tipo: 'seguir' });
  expect(viajes(uno)).toEqual([]);
  const [viaje, ...mas] = viajes(reducir(uno.estado, { tipo: 'seguir' }));
  expect(mas).toEqual([]);
  expect(viaje).toMatchObject({ desde: 'reloj', hacia: 'tarea-1/trabajo', que: '2 ms' });
  expect(viaje?.tramo?.[1]).toBe(1);
});
