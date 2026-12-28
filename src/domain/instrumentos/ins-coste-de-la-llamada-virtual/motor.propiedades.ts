import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import type { Clase } from './apostar.ts';
import { CUANTOS, fallosDe, llamadaVirtual } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';
import { poner } from './ordenes.ts';

const ORDENES = ['al-azar', 'juntas', 'por-turno'] as const;
const clase = fc.constantFrom<Clase>(0, 1, 2, 3);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.constant({ tipo: 'llamar' } as const),
  fc.record({ tipo: fc.constant('cambiar' as const), lugar: fc.integer({ min: -1, max: CUANTOS }) }),
  fc.record({ tipo: fc.constant('ordenar' as const), orden: fc.constantFrom(...ORDENES) }),
);
probarAccionesDelLector(llamadaVirtual, accion);

const { motor } = llamadaVirtual;
const con = (fila: readonly Clase[], apuesta: Estado['apuesta']): Estado => ({
  ...motor.iniciar({ orden: 'juntas', apuesta }),
  fila,
});

test.prop([fc.array(clase, { maxLength: 40 }), fc.constantFrom(...ORDENES), fc.nat()])(
  'ordenar no quita ni añade objetos',
  (fila, orden, semilla) => {
    expect([...poner(orden, fila, semilla)].sort()).toEqual([...fila].sort());
  },
);

test.prop([fc.array(clase, { minLength: 1, maxLength: 40 })])(
  'apostando por el último, juntar los de cada clase nunca sale peor que otro orden',
  (fila) => {
    const juntos = fallosDe(terminar(motor, con(poner('juntas', fila, 1), 'la-ultima')));
    expect(juntos).toBe(new Set(fila).size);
    expect(juntos).toBeLessThanOrEqual(fallosDe(terminar(motor, con(fila, 'la-ultima'))));
  },
);

test.prop([fc.array(clase, { minLength: 3, maxLength: 6 })])(
  'recordando parejas, un turno en el que no se repite ninguna se aprende a la segunda vuelta',
  (turno) => {
    const largo = turno.length;
    const parejas = turno.map((una, i) => `${una}${turno[(i + 1) % largo] ?? ''}`);
    fc.pre(new Set(parejas).size === largo);
    const { llamadas } = terminar(motor, con([...turno, ...turno, ...turno], 'por-historia'));
    expect(llamadas.slice(largo + 2).every(({ acierta }) => acierta)).toBe(true);
  },
);
