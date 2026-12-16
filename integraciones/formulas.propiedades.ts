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

describe('dolaresDudosos', () => {
  test.prop([pegado, fc.constantFrom('', ' ', '.', ',', '(', ')', '¿', '-')])(
    'una fórmula clara entre espacios o signos de puntuación lo es siempre',
    (dentro, alrededor) => {
      const texto = `${alrededor}$${dentro}$${alrededor}`;
      expect(dolaresDudosos(texto, alrededor.length, texto.length - alrededor.length)).toBeNull();
    },
  );

  test.prop([pegado, fc.constantFrom('a', 'Z', 'ñ', '5', 'é')])(
    'pegada por fuera a una letra o a una cifra, nunca',
    (dentro, letra) => {
      const delante = `${letra}$${dentro}$ `;
      const detras = ` $${dentro}$${letra}`;
      expect(dolaresDudosos(delante, 1, delante.length - 1)).toBe(
        `el dólar que la abre va pegado a «${letra}»`,
      );
      expect(dolaresDudosos(detras, 1, detras.length - 1)).toBe(
        `el dólar que la cierra va pegado a «${letra}»`,
      );
    },
  );

  test.prop([pegado, fc.constantFrom(' ', '\t', '\n')])(
    'con un espacio pegado a cualquiera de los dos dólares por dentro, tampoco',
    (dentro, espacio) => {
      const alAbrir = ` $${espacio}${dentro}$ `;
      const alCerrar = ` $${dentro}${espacio}$ `;
      expect(dolaresDudosos(alAbrir, 1, alAbrir.length - 1)).toBe(
        'el dólar que la abre va seguido de un espacio',
      );
      expect(dolaresDudosos(alCerrar, 1, alCerrar.length - 1)).toBe(
        'el dólar que la cierra va detrás de un espacio',
      );
    },
  );

  test.prop([pegado, fc.constantFrom('', ' ', 'a', '5'), fc.constantFrom('', ' ', '\n')])(
    'con dos dólares a cada lado nunca hay duda, haya espacios o letras alrededor',
    (dentro, fuera, hueco) => {
      const texto = `${fuera}$$${hueco}${dentro}${hueco}$$${fuera}`;
      expect(dolaresDudosos(texto, fuera.length, texto.length - fuera.length)).toBeNull();
    },
  );
});
