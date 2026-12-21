import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { barraQueParteLaCelda, dolaresDudosos } from './formulas.ts';

/** Lo que cabe dentro de una fórmula o de un código sin dólares, comillas invertidas ni barras. */
const DENTRO = Array.from('abxyzñ019+-=^_{}()., ');
/** Texto corriente de una celda: tampoco lleva dólares, comillas invertidas ni barras. */
const LLANO = Array.from('abcdeñáüXYZ0189.,:;()¿?¡! ');

/** Un trozo de fórmula o de código que no empieza ni acaba con un espacio. */
const pegado = fc
  .string({ unit: fc.constantFrom(...DENTRO), minLength: 1, maxLength: 12 })
  .filter((texto) => texto.trim() === texto);

/** Símbolos y números unidos por operadores, como se escribe una fórmula de verdad. */
const formulaClara = fc
  .tuple(
    fc.constantFrom('x', 'n', '2^k', 'a_{ij}', 'ab', '10', '\\text{si no}', '\\frac{1}{2}', "f'(x)"),
    fc.array(
      fc.tuple(
        fc.constantFrom(' + ', ' - ', ' = ', ' \\le ', ' \\cdot ', ', '),
        fc.constantFrom('y', 'o', 'jk', '16', '\\log n', '\\text{y otra}'),
      ),
      { maxLength: 4 },
    ),
  )
  .map(([primero, resto]) => primero + resto.flat().join(''));

const celdaLlana = fc.string({ unit: fc.constantFrom(...LLANO), maxLength: 16 });
const formula = pegado.map((dentro) => `$${dentro}$`);
const codigo = pegado.map((dentro) => `\`${dentro}\``);
const celda = fc.oneof(celdaLlana, formula, codigo);

const fila = (celdas: readonly string[]): string => `| ${celdas.join(' | ')} |`;

describe('barraQueParteLaCelda', () => {
  test.prop([fc.array(celda, { minLength: 1, maxLength: 6 })])(
    'una fila cuyas barras solo separan celdas no da aviso',
    (celdas) => {
      expect(barraQueParteLaCelda(fila(celdas))).toBeNull();
    },
  );

  test.prop([
    fc.array(celdaLlana, { maxLength: 3 }),
    fc.oneof(fc.constant(''), pegado),
    fc.oneof(fc.constant(''), pegado),
    fc.constantFrom(['$', 'formula'] as const, ['`', 'codigo'] as const),
    fc.array(celdaLlana, { maxLength: 3 }),
  ])(
    'una barra dentro de una fórmula o de un código siempre se avisa',
    (antes, izquierda, derecha, [marca, es], despues) => {
      const escrito = `${marca}${izquierda}|${derecha}${marca}`;
      expect(barraQueParteLaCelda(fila([...antes, escrito, ...despues]))).toEqual({ escrito, es });
    },
  );

  test.prop([pegado, pegado, fc.constantFrom('$', '`')])(
    'escapada no parte nada',
    (izquierda, derecha, marca) => {
      expect(barraQueParteLaCelda(fila([`${marca}${izquierda}\\|${derecha}${marca}`]))).toBeNull();
    },
  );
});

/** Nombres de variables de entorno, parámetros especiales y sustituciones de una orden. */
const variable = fc.oneof(
  fc.constantFrom('$HOME', '$PATH', '$1', '$2', '$@', '$#', '$?', '$!', '$*', '$(pwd)', '$(whoami)'),
  fc.stringMatching(/^\$[A-Z][A-Z_]{1,7}$/u),
);

describe('dolaresDudosos', () => {
  test.prop([variable, fc.constantFrom(' y ', ' o ', ', ', '/', ':', '" y "', ' va antes que '), variable])(
    'dos variables de la terminal en una frase nunca forman una fórmula',
    (una, enlace, otra) => {
      const texto = `Pon ${una}${enlace}${otra} en la orden.`;
      const hasta = texto.indexOf('$', 4 + una.length) + 1;
      expect(dolaresDudosos(texto, 4, hasta)).not.toBeNull();
    },
  );

  test.prop([
    formulaClara,
    fc.constantFrom('$', '$$'),
    fc.constantFrom('', ' ', '(', '¿', '-', '«'),
    fc.constantFrom('', ' ', '.', ',', ')', '?', '-', '»', '*'),
  ])(
    'una fórmula clara entre espacios o signos de puntuación lo es siempre, con uno o dos dólares',
    (dentro, marca, antes, despues) => {
      const texto = `${antes}${marca}${dentro}${marca}${despues}`;
      expect(dolaresDudosos(texto, antes.length, texto.length - despues.length)).toBeNull();
    },
  );

  test.prop([pegado, fc.constantFrom('$', '$$'), fc.constantFrom('a', 'Z', 'ñ', '5', 'é')])(
    'pegada por fuera a una letra o a una cifra, nunca',
    (dentro, marca, letra) => {
      const delante = `${letra}${marca}${dentro}${marca} `;
      const detras = ` ${marca}${dentro}${marca}${letra}`;
      expect(dolaresDudosos(delante, 1, delante.length - 1)).toBe(
        `el dólar que la abre va pegado a «${letra}»`,
      );
      expect(dolaresDudosos(detras, 1, detras.length - 1)).toBe(
        `el dólar que la cierra va pegado a «${letra}»`,
      );
    },
  );

  test.prop([pegado, fc.constantFrom('$', '$$'), fc.constantFrom(' ', '\t', '\n')])(
    'con un espacio pegado a los dólares por dentro, tampoco',
    (dentro, marca, espacio) => {
      const alAbrir = ` ${marca}${espacio}${dentro}${marca} `;
      const alCerrar = ` ${marca}${dentro}${espacio}${marca} `;
      expect(dolaresDudosos(alAbrir, 1, alAbrir.length - 1)).toBe(
        'el dólar que la abre va seguido de un espacio',
      );
      expect(dolaresDudosos(alCerrar, 1, alCerrar.length - 1)).toBe(
        'el dólar que la cierra va detrás de un espacio',
      );
    },
  );
});
