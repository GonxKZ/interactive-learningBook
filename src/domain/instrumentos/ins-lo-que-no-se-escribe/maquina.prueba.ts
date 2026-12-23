import { describe, expect, it } from 'vitest';
import { avanzar, iniciar, recorrer } from './maquina.ts';
import type { EstadoDelCalculo } from './maquina.ts';

const operaciones = (estados: readonly EstadoDelCalculo[]): readonly (string | null)[] =>
  estados.map(({ operacion }) => operacion);

describe('el cálculo que hacen los siete programas', () => {
  it('antes de arrancar no hay partícula ni nada escrito', () => {
    expect(iniciar()).toEqual({
      paso: 0,
      operacion: null,
      vuelta: 0,
      x: null,
      v: null,
      salida: [],
    });
  });

  it('crea la partícula, da tres vueltas, pregunta una cuarta vez y termina', () => {
    const vuelta = ['preguntar', 'llamar', 'sumar', 'volver', 'imprimir'];
    expect(operaciones(recorrer())).toEqual([
      null,
      'arrancar',
      'crear',
      ...vuelta,
      ...vuelta,
      ...vuelta,
      'preguntar',
      'terminar',
    ]);
  });

  it('la posición solo cambia al sumar, de tres en tres', () => {
    const sumas = recorrer().filter(({ operacion }) => operacion === 'sumar');
    expect(sumas.map(({ vuelta, x, v }) => [vuelta, x, v])).toEqual([
      [1, 3, 3],
      [2, 6, 3],
      [3, 9, 3],
    ]);
  });

  it('al crearla vale 0 y va a 3', () => {
    expect(recorrer()[2]).toEqual({
      paso: 2,
      operacion: 'crear',
      vuelta: 0,
      x: 0,
      v: 3,
      salida: [],
    });
  });

  it('acaba con las tres líneas que escriben los programas', () => {
    expect(recorrer().at(-1)?.salida).toEqual(['paso 1: x = 3', 'paso 2: x = 6', 'paso 3: x = 9']);
  });

  it('la cuarta pregunta deja la vuelta en la que estaba, porque ya no hay otra', () => {
    expect(recorrer().at(-2)).toMatchObject({ operacion: 'preguntar', vuelta: 3 });
  });

  it('cuando ha terminado, avanzar no cambia nada', () => {
    const final = recorrer().at(-1);
    if (final === undefined) throw new Error('el recorrido está vacío');
    expect(avanzar(final)).toBe(final);
  });
});
