import { describe, expect, it } from 'vitest';
import { escribirTareas, leerTareas } from './tareas-escritas.ts';

describe('las tareas escritas', () => {
  it('se leen como se escriben', () => {
    const tareas = [
      { nombre: 'motor', computo: 1, periodo: 5 },
      { nombre: 'sensor', computo: 2, periodo: 7 },
    ];
    expect(escribirTareas(tareas)).toBe('motor 1 cada 5\nsensor 2 cada 7');
    expect(leerTareas(escribirTareas(tareas))).toEqual(tareas);
    expect(leerTareas('\n  motor  1 ms cada 5 ms \n\nsensor 2 cada 7\n')).toEqual(tareas);
  });

  it('se admite lo más justo', () => {
    expect(leerTareas('A 2 cada 2\nB 1 cada 100\nC1 1 cada 9\npantallas 1 cada 9')).toHaveLength(4);
  });

  it.each([
    ['', /al menos una/u],
    ['A 1 cada 5\nB 1 cada 5\nC 1 cada 5\nD 1 cada 5\nE 1 cada 5', /^Caben 4 /u],
    ['motor cada 5', /^No entiendo «motor cada 5»/u],
    ['1 cada 5', /^No entiendo/u],
    ['A 1 cada 5 y ya', /^No entiendo/u],
    ['pantallota 1 cada 5', /9 letras o menos/u],
    ['A 1 cada 1', /cada 2 ms como poco/u],
    ['A 1 cada 101', /cada 100 como mucho/u],
    ['A 0 cada 5', /algún milisegundo/u],
    ['A 6 cada 5', /necesita 6 ms y le llega trabajo cada 5\. No le da tiempo/u],
    ['A 1 cada 5\nA 2 cada 7', /^Hay dos tareas que se llaman «A»/u],
  ])('de «%s» se dice qué hay que corregir', (escrito, error) => {
    const leidas = leerTareas(escrito);
    expect('error' in leidas ? leidas.error : '').toMatch(error);
  });
});
