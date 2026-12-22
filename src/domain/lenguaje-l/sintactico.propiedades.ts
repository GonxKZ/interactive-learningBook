import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { crearReconocedor } from './_pruebas/earley.ts';
import { fraseDe } from './_pruebas/frases.ts';
import { mismoArbol } from './arbol.ts';
import { hijosDe, type Nodo } from './ast.ts';
import { GRAMATICA_DE_L } from './gramatica.ts';
import { escribirPrograma } from './impresor.ts';
import { partirEnFichas } from './lexico.ts';
import { contiene } from './posicion.ts';
import { NIVELES_MAXIMOS, analizarSintaxis } from './sintactico.ts';

const reconocer = crearReconocedor(GRAMATICA_DE_L);
const juntar = (lexemas: readonly string[]): string => lexemas.join(' ');

/** Quita, repite, cambia o intercambia alguna ficha de una frase bien escrita. */
const conDescuidos = fc
  .tuple(
    fraseDe('programa'),
    fc.array(
      fc.record({
        donde: fc.nat(),
        que: fc.constantFrom('quitar', 'repetir', 'girar', 'poner'),
        otra: fc.constantFrom(
          '(',
          ')',
          '{',
          '}',
          ';',
          ',',
          'no',
          'y',
          '-',
          '=',
          '==',
          '<',
          'fn',
          'a',
          '7',
          'con',
          '.',
        ),
      }),
      { minLength: 1, maxLength: 3 },
    ),
  )
  .map(([frase, descuidos]) => {
    const lexemas = Array.from(frase);
    for (const { donde, que, otra } of descuidos) {
      const lugar = donde % (lexemas.length + 1);
      const ficha = lexemas[lugar] ?? otra;
      if (que === 'quitar') lexemas.splice(lugar, 1);
      else if (que === 'repetir') lexemas.splice(lugar, 0, ficha);
      else if (que === 'girar') lexemas.splice(lugar, 2, lexemas[lugar + 1] ?? otra, ficha);
      else lexemas.splice(lugar, 0, otra);
    }
    return lexemas;
  });

function altura(nodo: Nodo): number {
  return 1 + Math.max(0, ...hijosDe(nodo).map((hijo) => altura(hijo.nodo)));
}

function todos(nodo: Nodo): readonly Nodo[] {
  return [nodo, ...hijosDe(nodo).flatMap((hijo) => todos(hijo.nodo))];
}

describe('el analizador sintáctico acepta la gramática y nada más', () => {
  test.prop([fraseDe('programa')], { numRuns: casos(400) })(
    'lee sin errores cualquier frase de la gramática',
    (frase) => {
      const leido = analizarSintaxis(partirEnFichas(juntar(frase)));
      expect(leido.errores).toEqual([]);
    },
  );

  test.prop([conDescuidos], { numRuns: casos(600) })(
    'en una frase con descuidos da errores si, y solo si, la gramática no la admite',
    (lexemas) => {
      const { texto, fichas, errores } = partirEnFichas(juntar(lexemas));
      expect(errores).toEqual([]);
      expect(analizarSintaxis({ texto, fichas }).errores.length === 0).toBe(reconocer('programa', fichas));
    },
  );
});

describe('escribir un programa y volver a leerlo', () => {
  test.prop([fraseDe('programa')], { numRuns: casos(400) })('da el mismo árbol', (frase) => {
    const { programa } = analizarSintaxis(partirEnFichas(juntar(frase)));
    const escrito = escribirPrograma(programa);
    const releido = analizarSintaxis(partirEnFichas(escrito));
    expect(releido.errores).toEqual([]);
    expect(mismoArbol(programa, releido.programa)).toBe(true);
    expect(escribirPrograma(releido.programa)).toBe(escrito);
  });
});

describe('el árbol que sale', () => {
  test.prop([fraseDe('programa')], { numRuns: casos(200) })(
    'numera cada nodo una sola vez y mete el tramo de cada hijo en el de su padre',
    (frase) => {
      const { programa } = analizarSintaxis(partirEnFichas(juntar(frase)));
      const nodos = todos(programa);
      expect(new Set(nodos.map(({ id }) => id)).size).toBe(nodos.length);
      for (const nodo of nodos) {
        for (const hijo of hijosDe(nodo)) expect(contiene(nodo.tramo, hijo.nodo.tramo)).toBe(true);
      }
    },
  );

  test.prop([fc.string({ unit: 'grapheme', maxLength: 200 })], { numRuns: casos(300) })(
    'existe para cualquier texto, con los errores en orden',
    (fuente) => {
      const { programa, errores } = analizarSintaxis(partirEnFichas(fuente));
      expect(programa.clase).toBe('programa');
      const lugares = errores.map(({ tramo }) => tramo.inicio.indice);
      expect(lugares).toEqual(lugares.toSorted((a, b) => a - b));
    },
  );

  it.each([
    ['paréntesis', (n: number) => `sea x = ${'('.repeat(n)}1${')'.repeat(n)};`],
    ['paréntesis sin cerrar', (n: number) => `sea x = ${'('.repeat(n)}`],
    ['sumas', (n: number) => `sea x = 1${' + 1'.repeat(n)};`],
    ['signos', (n: number) => `sea x = ${'- '.repeat(n)}1;`],
    ['llamadas', (n: number) => `sea x = f${'()'.repeat(n)};`],
    ['bloques', (n: number) => `fn f() ${'{ si a '.repeat(n)}{}${'}'.repeat(n)}`],
    ['`sino si`', (n: number) => `fn f() { ${'si a {} sino '.repeat(n)}{} }`],
    ['tipos', (n: number) => `sea x: ${'fn('.repeat(n)}Ent${')'.repeat(n)} = 1;`],
    ['funciones', (n: number) => `sea x = ${'fn() { devuelve '.repeat(n)}1${'; }'.repeat(n)};`],
  ])('no pasa de %s anidados sin decirlo', (_, hacer) => {
    const { programa, errores } = analizarSintaxis(partirEnFichas(hacer(20_000)));
    expect(errores.map(({ codigo }) => codigo)).toContain('demasiado-anidado');
    expect(altura(programa)).toBeLessThanOrEqual(NIVELES_MAXIMOS + 1);
    expect(analizarSintaxis(partirEnFichas(hacer(20))).errores.map(({ codigo }) => codigo)).not.toContain(
      'demasiado-anidado',
    );
  });
});
