import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { tokenizar } from './lexico.ts';

const lenguaje = fc.constantFrom('c' as const, 'cpp' as const);

/** Símbolos sueltos que, separados por un blanco, tienen que volver tal cual. */
const simbolo = fc.constantFrom(
  'int',
  'const',
  'x',
  '_y2',
  '*',
  '&',
  '&&',
  '(',
  ')',
  '[',
  ']',
  '3',
  '0x10',
  '2.5',
  '::',
  '...',
  ',',
  ';',
  '->',
  '<',
  '>',
  '>>',
  '"hola"',
  "'c'",
);

describe('el análisis léxico, con cualquier texto', () => {
  test.prop([fc.string({ maxLength: 60 }), lenguaje])(
    'nunca lanza y da símbolos ordenados que copian su trozo del texto',
    (texto, cual) => {
      const { simbolos } = tokenizar(texto, cual);
      expect(simbolos.at(-1)).toEqual({ clase: 'fin', texto: '', desde: texto.length, hasta: texto.length });
      simbolos.forEach((simbolo, posicion) => {
        expect(simbolo.texto).toBe(texto.slice(simbolo.desde, simbolo.hasta));
        expect(simbolo.desde).toBeGreaterThanOrEqual(simbolos[posicion - 1]?.hasta ?? 0);
      });
    },
  );

  test.prop([fc.array(simbolo, { maxLength: 20 }), lenguaje])(
    'unos símbolos separados por blancos vuelven uno a uno',
    (lista, cual) => {
      const { simbolos, errores } = tokenizar(lista.join(' '), cual);
      expect(errores).toEqual([]);
      expect(simbolos.slice(0, -1).map(({ texto }) => texto)).toEqual(lista);
    },
  );

  test.prop([fc.string({ maxLength: 40 }), lenguaje])(
    'lo que queda fuera de los símbolos son blancos, comentarios o tramos con su error',
    (texto, cual) => {
      const { simbolos, errores } = tokenizar(texto, cual);
      const cubierto = new Array<boolean>(texto.length).fill(false);
      for (const { desde, hasta } of [...simbolos, ...errores]) cubierto.fill(true, desde, hasta);
      const suelto = cubierto.flatMap((esta, posicion) =>
        esta || texto.charAt(posicion).trim() === '' ? [] : [texto.charAt(posicion)],
      );
      const sinComentarios = texto.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/gu, '');
      if (sinComentarios === texto) expect(suelto).toEqual([]);
    },
  );
});
