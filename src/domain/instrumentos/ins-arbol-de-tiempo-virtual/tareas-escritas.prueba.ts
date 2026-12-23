import { describe, expect, it } from 'vitest';
import { mesaDelTiempoVirtual } from './instrumento.ts';
import { escribirTareas, leerTareas } from './tareas-escritas.ts';

const error = (escrito: string): string => {
  const leidas = leerTareas(escrito);
  return 'error' in leidas ? leidas.error : 'se entiende';
};

describe('las tareas escritas en papel', () => {
  it('una por renglón, con sus decimales a la española', () => {
    const tareas = [
      { nombre: 'A', nice: -5, porcion: 2.8 },
      { nombre: 'M', nice: 0, porcion: 0.5, ritmo: { corre: 0.5, duerme: 10 }, despierta: 10 },
    ];
    const escritas = 'A; nice −5; porción 2,8\nM; nice 0; porción 0,5; corre 0,5 y duerme 10; despierta 10';
    expect(escribirTareas(tareas)).toBe(escritas);
    expect(leerTareas(escritas)).toEqual(tareas);
  });

  it('vale el guion, el punto y porcion sin tilde, y lo que no se dice es lo normal', () => {
    expect(leerTareas('\n A ;nice -5;  porcion 1.5; \nB\n')).toEqual([
      { nombre: 'A', nice: -5, porcion: 1.5 },
      { nombre: 'B', nice: 0, porcion: 2.8 },
    ]);
  });

  it('las de todas las escenas se escriben y se vuelven a leer iguales', () => {
    for (const { configuracion, comparar } of mesaDelTiempoVirtual.escenarios)
      for (const { tareas } of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])])
        expect(leerTareas(escribirTareas(tareas))).toEqual(tareas);
  });

  it.each([
    ['', 'Hace falta al menos una tarea.'],
    [[...'ABCDEFGHI'].join('\n'), 'Caben 8 tareas como mucho.'],
    ['a; nice 0', 'En el renglón 1, el nombre es una letra mayúscula.'],
    ['A\nB; nice 20', 'En el renglón 2, el nice es un número entero de −20 a 19.'],
    ['A; nice -21', 'En el renglón 1, el nice es un número entero de −20 a 19.'],
    ['A; nice 1,5', 'En el renglón 1, el nice es un número entero de −20 a 19.'],
    ['A; porción 0', 'En el renglón 1, la porción va de 0,1 a 100 ms.'],
    ['A; porción mucha', 'En el renglón 1, la porción va de 0,1 a 100 ms.'],
    ['A; corre 0 y duerme 5', 'En el renglón 1, lo que corre va de 0,1 a 100 ms.'],
    ['A; corre 1 y duerme 1001', 'En el renglón 1, lo que duerme va de 0,1 a 1000 ms.'],
    ['A; despierta 1001', 'En el renglón 1, despierta entre el 0 y el 1000.'],
    ['A, nice 0', 'En el renglón 1, el nombre es una letra mayúscula.'],
    ['A; prisa', 'En el renglón 1 no se entiende «prisa». Se escribe «A; nice 0; porción 2,8».'],
    ['A\nA', 'Hay dos tareas que se llaman A.'],
  ])('«%s» dice qué falla', (escrito, dicho) => {
    expect(error(escrito)).toBe(dicho);
  });
});
