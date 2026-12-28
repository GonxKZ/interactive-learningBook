import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { cuestaDeMas, instrucciones, quePagan, seAhorra } from './cuenta.ts';
import type { ComoAcaba, Manera } from './cuenta.ts';

/** Las dos tablas que se grabaron al ejecutar el ejemplo: en la primera fila van los niveles. */
const grabado = readFileSync(
  new URL('../../../../ejemplos/errores-y-excepciones/coste/resultados.json', import.meta.url),
  'utf8',
);
function tablaDe(paso: string): ReadonlyMap<string, readonly number[]> {
  const [, salida = ''] = new RegExp(`"id": "${paso}",.*?"salida": "([^"]*)"`, 'su').exec(grabado) ?? [];
  return new Map(
    salida.split('\\n').flatMap((renglon) => {
      const [nombre = '', ...numeros] = renglon.trim().split(/\s+/u);
      return nombre === '' ? [] : [[nombre, numeros.map(Number)]];
    }),
  );
}

test.each<[string, ComoAcaba, Manera]>([
  ['bien', 'bien', 'codigo'],
  ['bien', 'bien', 'excepcion'],
  ['mal', 'mal', 'codigo'],
  ['mal', 'mal', 'excepcion'],
])('en la tabla «%s», cuando va %s, `%s` cuesta lo que dice la recta', (paso, como, manera) => {
  const tabla = tablaDe(paso);
  const niveles = tabla.get('niveles') ?? [];
  expect(niveles).toEqual([1, 2, 4, 8, 16]);
  expect(niveles.map((cuantos) => instrucciones(manera, como, cuantos))).toEqual(tabla.get(manera));
});

test('con cuatro niveles, cada llamada buena ahorra 20 y una mala cuesta 22 060 de más', () => {
  expect([seAhorra(4), cuestaDeMas(4), quePagan(4)]).toEqual([20, 22_060, 1103]);
});

test.each(Array.from({ length: 16 }, (_, i) => i + 1))(
  'con %d niveles se paga un fallo, y con una menos no',
  (niveles) => {
    expect(quePagan(niveles) * seAhorra(niveles)).toBeGreaterThanOrEqual(cuestaDeMas(niveles));
    expect((quePagan(niveles) - 1) * seAhorra(niveles)).toBeLessThan(cuestaDeMas(niveles));
  },
);
