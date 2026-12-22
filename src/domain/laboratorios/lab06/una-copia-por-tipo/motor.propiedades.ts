/** Lo que cumple la mesa haga lo que haga el lector, además del contrato que comprueba el arnés. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { copiasDe, copiasEnlazadas } from './estado.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import type { Accion } from './sucesos.ts';
import { TIPOS } from './tipos.ts';
import type { Uso } from './tipos.ts';

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant({ tipo: 'paso' } as const),
  fc.constant({ tipo: 'enlazar' } as const),
  fc.record({
    tipo: fc.constant('usar' as const),
    archivo: fc.integer({ min: 0, max: 4 }),
    con: fc.constantFrom(...TIPOS),
  }),
);

probarAccionesDelLector(mesa, acciones);

const usos: fc.Arbitrary<readonly Uso[]> = fc.array(
  fc.record({ archivo: fc.integer({ min: 1, max: 5 }), tipo: fc.constantFrom(...TIPOS) }),
  { maxLength: 20 },
);

const terminar = (configurados: readonly Uso[]) => {
  let estado = motor.iniciar({ compiladores: ['cpp', 'rust', 'java'], usos: configurados });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
};

describe('con las llamadas que sean', () => {
  test.prop([usos])('C++ y Rust acaban con las mismas funciones en el programa', (configurados) => {
    const estado = terminar(configurados);
    const tipos = (compilador: 'cpp' | 'rust'): readonly string[] =>
      copiasEnlazadas(estado, compilador).map(({ tipo }) => tipo);
    expect(tipos('cpp')).toEqual(tipos('rust'));
    expect(tipos('cpp').toSorted()).toEqual([...new Set(configurados.map(({ tipo }) => tipo))].toSorted());
  });

  test.prop([usos])('el orden de las llamadas no cambia cuántas copias se escriben', (configurados) => {
    const cuantas = (unos: readonly Uso[]): readonly number[] =>
      (['cpp', 'rust'] as const).map((compilador) => copiasDe(terminar(unos), compilador).length);
    expect(cuantas(configurados.toReversed())).toEqual(cuantas(configurados));
  });
});
