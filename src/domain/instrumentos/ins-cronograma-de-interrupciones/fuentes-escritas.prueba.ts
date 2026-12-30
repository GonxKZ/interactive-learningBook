import { describe, expect, it } from 'vitest';
import { escribirFuentes, leerFuentes } from './fuentes-escritas.ts';
import { mesaDelCronograma } from './instrumento.ts';

const error = (texto: string): string => {
  const leidas = leerFuentes(texto);
  return 'error' in leidas ? leidas.error : 'bien';
};

describe('las fuentes escritas', () => {
  it('se leen del renglón: nombre, prioridad, llegada, duración y repetición', () => {
    expect(leerFuentes('Sensor, 3, 10, 8\n\n  Motor ,1,12, 5, 40 ')).toEqual([
      { nombre: 'Sensor', prioridad: 3, primera: 10, dura: 8, cada: null },
      { nombre: 'Motor', prioridad: 1, primera: 12, dura: 5, cada: 40 },
    ]);
  });

  it.each(mesaDelCronograma.escenarios.map(({ id, configuracion }) => [id, configuracion.fuentes] as const))(
    'las de «%s» se leen como se escriben',
    (_, fuentes) => {
      expect(leerFuentes(escribirFuentes(fuentes))).toEqual(fuentes);
    },
  );

  it.each([
    ['Sensor, 0, 1, 1, 1', 'bien'],
    ['Sensor, 255, 200, 200, 200', 'bien'],
    ['Doce letras., 1, 2, 3', 'bien'],
    [' \n ', 'Hace falta al menos una fuente.'],
    ['A, 1, 1, 1\nB, 1, 1, 1\nC, 1, 1, 1\nD, 1, 1, 1', 'Caben 3 fuentes como mucho.'],
    [', 1, 2, 3', 'En el renglón 1 falta el nombre.'],
    ['Trece letras., 1, 2, 3', 'En el renglón 1 el nombre pasa de 12 letras.'],
    ['A, 1, 1, 1\nB, 1, 2', 'En el renglón 2 van el nombre y tres números, o cuatro si se repite.'],
    ['A, 1, 2, 3, 4, 5', 'En el renglón 1 van el nombre y tres números, o cuatro si se repite.'],
    ['A, 256, 2, 3', 'En el renglón 1, la prioridad es un número entero de 0 a 255.'],
    ['A, alta, 2, 3', 'En el renglón 1, la prioridad es un número entero de 0 a 255.'],
    ['A, 1, 0, 3', 'En el renglón 1, cuándo llega es un número entero de 1 a 200.'],
    ['A, 1, 2, 3.5', 'En el renglón 1, cuánto dura es un número entero de 1 a 200.'],
    ['A, 1, 2, 201', 'En el renglón 1, cuánto dura es un número entero de 1 a 200.'],
    ['A, 1, 2, 3, ', 'En el renglón 1, cada cuánto se repite es un número entero de 1 a 200.'],
    ['A, 1, 2, 3\nA, 2, 2, 3', 'Hay dos fuentes que se llaman «A».'],
  ])('«%s»: %s', (texto, dice) => {
    expect(error(texto)).toBe(dice);
  });
});
