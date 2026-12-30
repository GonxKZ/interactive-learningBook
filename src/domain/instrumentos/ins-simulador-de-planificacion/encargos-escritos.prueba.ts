import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { COMO_MUCHO, escribirEncargos, leerEncargos } from './encargos-escritos.ts';
import { mesaDePlanificacion } from './instrumento.ts';

const error = (escrito: string): string => {
  const leido = leerEncargos(escrito);
  return 'error' in leido ? leido.error : 'se entiende';
};

describe('los trabajos escritos en papel', () => {
  it('uno por renglón, con lo suyo detrás', () => {
    const encargos = [
      { nombre: 'A', llega: 0, dura: 80, disco: { cada: 4, tarda: 12 }, billetes: 50 },
      { nombre: 'B', llega: 45, dura: 30 },
    ];
    expect(escribirEncargos(encargos)).toBe('A, 0, 80, disco 4/12, billetes 50\nB, 45, 30');
    expect(leerEncargos('A, 0, 80, disco 4/12, billetes 50\nB, 45, 30')).toEqual(encargos);
    expect(leerEncargos('\n  B ,45,  30 \n\n')).toEqual([{ nombre: 'B', llega: 45, dura: 30 }]);
    expect(leerEncargos('A,0,8, billetes  3 ,disco  4 / 12')).toEqual([
      { nombre: 'A', llega: 0, dura: 8, billetes: 3, disco: { cada: 4, tarda: 12 } },
    ]);
  });

  it('los de todas las escenas se escriben y se vuelven a leer iguales', () => {
    for (const { configuracion, comparar } of mesaDePlanificacion.escenarios)
      for (const { encargos } of [configuracion, ...(comparar === undefined ? [] : [comparar.configuracion])])
        expect(leerEncargos(escribirEncargos(encargos))).toEqual(encargos);
  });

  it.each([
    ['', 'Hace falta al menos un trabajo.'],
    [' \n ', 'Hace falta al menos un trabajo.'],
    ['a, 0, 5', 'En el renglón 1, el nombre es una letra mayúscula.'],
    ['AB, 0, 5', 'En el renglón 1, el nombre es una letra mayúscula.'],
    ['A, 0', 'En el renglón 1 faltan números: van la letra, cuándo llega y cuánto dura.'],
    ['A', 'En el renglón 1 faltan números: van la letra, cuándo llega y cuánto dura.'],
    ['A, 0, 5\nB, -1, 5', 'En el renglón 2, cuándo llega es un número entero de 0 a 200.'],
    ['A, 201, 5', 'En el renglón 1, cuándo llega es un número entero de 0 a 200.'],
    ['A, 0, 0', 'En el renglón 1, cuánto dura es un número entero de 1 a 1000.'],
    ['A, 0, 2.5', 'En el renglón 1, cuánto dura es un número entero de 1 a 1000.'],
    ['A, 0, 1001', 'En el renglón 1, cuánto dura es un número entero de 1 a 1000.'],
    ['A, 0, 5, disco 0/3', 'En el renglón 1, cuánto corre entre dos esperas es un número entero de 1 a 120.'],
    ['A, 0, 5, disco 2/x', 'En el renglón 1, cuánto tarda el disco es un número entero de 1 a 120.'],
    ['A, 0, 5, billetes 0', 'En el renglón 1, el número de billetes es un número entero de 1 a 1000.'],
    ['A, 0, 5, disco 4', 'En el renglón 1 no se entiende «disco 4». Puede ir «disco 4/12» o «billetes 50».'],
    ['A, 0, 5, prisa', 'En el renglón 1 no se entiende «prisa». Puede ir «disco 4/12» o «billetes 50».'],
    ['A, 0, 5, ', 'En el renglón 1 hay una coma sin nada detrás. Puede ir «disco 4/12» o «billetes 50».'],
    ['A, 0, 5\nA, 1, 5', 'Hay dos trabajos que se llaman A.'],
    [Array.from('ABCDEFG', (nombre) => `${nombre}, 0, 1`).join('\n'), 'Caben 6 trabajos como mucho.'],
  ])('«%s» dice qué falla', (escrito, dicho) => {
    expect(error(escrito)).toBe(dicho);
  });
});

const encargo = fc.record(
  {
    llega: fc.integer({ min: 0, max: 200 }),
    dura: fc.integer({ min: 1, max: 1000 }),
    disco: fc.record({ cada: fc.integer({ min: 1, max: 120 }), tarda: fc.integer({ min: 1, max: 120 }) }),
    billetes: fc.integer({ min: 1, max: 1000 }),
  },
  { requiredKeys: ['llega', 'dura'], noNullPrototype: true },
);

test.prop([fc.array(encargo, { minLength: 1, maxLength: COMO_MUCHO })])(
  'lo que se escribe se vuelve a leer igual',
  (sueltos) => {
    const encargos = sueltos.map((suelto, lugar) => ({ nombre: 'ABCDEF'[lugar] ?? 'Z', ...suelto }));
    expect(leerEncargos(escribirEncargos(encargos))).toEqual(encargos);
  },
);

test.prop([fc.string({ maxLength: 60 })])(
  'con cualquier cosa escrita, o se lee o se dice por qué no',
  (escrito) => {
    const leido = leerEncargos(escrito);
    expect('error' in leido ? leido.error.length : leido.length).toBeGreaterThan(0);
  },
);
