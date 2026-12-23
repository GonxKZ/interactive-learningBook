import { describe, expect, it } from 'vitest';
import { mesaDelPlanificador } from './instrumento.ts';
import { escribirTareas, leerTareas } from './tareas-escritas.ts';

describe('las tareas escritas', () => {
  it('se leen como se escriben', () => {
    const tareas = [
      { nombre: 'motor', prioridad: 2, ritmo: { periodo: 5, trabajo: 1 } },
      { nombre: 'calcula', prioridad: 0, ritmo: null },
    ];
    expect(escribirTareas(tareas)).toBe('motor 1 cada 5, prioridad 2\ncalcula siempre, prioridad 0');
    expect(leerTareas(escribirTareas(tareas))).toEqual(tareas);
    expect(leerTareas('\n motor  1 ms cada 5ms  prioridad 2 \n\ncalcula siempre , prioridad 0')).toEqual(
      tareas,
    );
  });

  it('las de todas las escenas se pueden escribir', () => {
    for (const { configuracion } of mesaDelPlanificador.escenarios) {
      expect(leerTareas(escribirTareas(configuracion.tareas))).toEqual(configuracion.tareas);
    }
  });

  it('se admite lo más justo, también una que no da abasto', () => {
    expect(leerTareas('pantallas 100 cada 2, prioridad 9\nB 1 cada 100, prioridad 0')).toHaveLength(2);
  });

  it.each([
    ['', /al menos una/u],
    [['A', 'B', 'C', 'D'].map((nombre) => `${nombre} siempre, prioridad 1`).join('\n'), /^Caben 3 /u],
    ['motor 1 cada 5', /^No entiendo «motor 1 cada 5»/u],
    ['motor siempre, prioridad 12', /^No entiendo/u],
    ['1 cada 5, prioridad 1', /^No entiendo/u],
    ['pantallota siempre, prioridad 1', /9 letras o menos/u],
    ['A 1 cada 1, prioridad 1', /cada 2 ms como poco/u],
    ['A 1 cada 101, prioridad 1', /cada 100 como mucho/u],
    ['A 0 cada 5, prioridad 1', /de 1 a 100 ms/u],
    ['A 101 cada 5, prioridad 1', /de 1 a 100 ms/u],
    ['A siempre, prioridad 1\nA 2 cada 7, prioridad 2', /^Hay dos tareas que se llaman «A»/u],
  ])('de «%s» se dice qué hay que corregir', (escrito, error) => {
    const leidas = leerTareas(escrito);
    expect('error' in leidas ? leidas.error : '').toMatch(error);
  });
});
