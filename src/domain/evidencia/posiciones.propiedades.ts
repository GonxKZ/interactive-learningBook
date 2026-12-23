import fc from 'fast-check';
import { expect, it } from 'vitest';
import { tramoEnBytes } from './posiciones.ts';

const bytes = (texto: string): number => Buffer.byteLength(texto);
const letrasDeUnaLinea = fc.array(fc.constantFrom('a', ' ', '(', 'ñ', '→', '🙂'), { maxLength: 12 });

it('el tramo contiene justo el texto que hay entre los dos bytes', () => {
  fc.assert(
    fc.property(
      fc.array(letrasDeUnaLinea, { minLength: 1, maxLength: 4 }),
      fc.nat(),
      fc.nat(),
      fc.nat(),
      (lineas, cual, uno, otro) => {
        const indice = cual % lineas.length;
        const letras = lineas[indice] ?? [];
        const [desde = 0, hasta = 0] = [uno % (letras.length + 1), otro % (letras.length + 1)].sort(
          (a, b) => a - b,
        );
        const [antes, dentro] = [letras.slice(0, desde).join(''), letras.slice(desde, hasta).join('')];
        const linea = indice + 1;
        const tramo = tramoEnBytes(lineas.map((una) => una.join('')).join('\n'))([
          linea,
          bytes(antes),
          linea,
          bytes(antes + dentro),
        ]);
        if (dentro === '') expect(tramo).toBeNull();
        else {
          expect(tramo).toEqual({
            linea,
            columna: antes.length + 1,
            lineaFinal: linea,
            columnaFinal: antes.length + dentro.length + 1,
          });
        }
      },
    ),
  );
});

it('un sitio que el código no tiene, o que acaba antes de empezar, no es ningún tramo', () => {
  const tramo = tramoEnBytes('uno\ndos');
  expect(tramo([1, 1, 2, 2])).toEqual({ linea: 1, columna: 2, lineaFinal: 2, columnaFinal: 3 });
  expect([tramo([3, 0, 3, 1]), tramo([1, 0, 1, 9]), tramo([2, 0, 1, 1]), tramo([1, 0, 9, 0])]).toEqual([
    null,
    null,
    null,
    null,
  ]);
});
