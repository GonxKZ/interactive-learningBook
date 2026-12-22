import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { crearVocabulario } from './vocabulario.ts';

const palabra = fc.stringMatching(/^[a-zñ]{3,8}$/u);
const nombre = fc.array(palabra, { minLength: 2, maxLength: 4 }).map((palabras) => palabras.join(' '));
const relleno = fc
  .array(fc.constantFrom('.', ',', ' ', '\n', ' 7 ', ' — '), { maxLength: 6 })
  .map((t) => t.join(''));

describe('crearVocabulario, con cualquier término', () => {
  test('encuentra el nombre donde esté, y dice la línea en la que empieza', () => {
    fc.assert(
      fc.property(nombre, relleno, relleno, fc.nat(500), (buscado, antes, despues, linea) => {
        const texto = `${antes}. ${buscado}. ${despues}`;
        const [mencion] = crearVocabulario([{ id: 'x', nombres: [buscado] }])({ texto, linea });
        expect(mencion).toEqual({
          termino: 'x',
          palabra: buscado,
          linea: linea + (antes.split('\n').length - 1),
        });
      }),
    );
  });

  test('lo que devuelve está en el texto y no se solapa', () => {
    fc.assert(
      fc.property(
        fc.array(nombre, { maxLength: 5 }),
        fc.array(palabra, { maxLength: 20 }),
        (nombres, palabras) => {
          const texto = [...nombres, ...palabras].join(' ');
          const terminos = nombres.map((uno, n) => ({ id: `t${String(n)}`, nombres: [uno] }));
          let desde = 0;
          for (const { palabra: hallada } of crearVocabulario(terminos)({ texto, linea: 1 })) {
            const donde = texto.indexOf(hallada, desde);
            expect(donde).toBeGreaterThanOrEqual(desde);
            desde = donde + hallada.length;
          }
        },
      ),
    );
  });
});
