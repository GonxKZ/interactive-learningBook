import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { avanza, alcanza, thompson } from '#dominio/instrumentos/ins-thompson-nfa-dfa/automata.ts';
import type { Automata, Lista } from '#dominio/instrumentos/ins-thompson-nfa-dfa/automata.ts';
import { leerExpresion } from '#dominio/instrumentos/ins-thompson-nfa-dfa/expresion.ts';
import {
  candidatas,
  PALABRAS_BLANDAS,
  PALABRAS_RESERVADAS,
  REGLAS_LEXICAS,
  SIMBOLOS,
} from '#dominio/lenguaje-l/index.ts';
import type { ReglaLexica } from '#dominio/lenguaje-l/index.ts';
import { leeHasta } from './avance.ts';

const cubre = (regla: ReglaLexica, texto: string): number =>
  candidatas(texto, 0).find((una) => una.regla === regla)?.lexema.length ?? 0;
const lee = (regla: ReglaLexica, texto: string): number => leeHasta(regla, texto, 0, cubre(regla, texto));

describe('hasta dónde lee cada regla', () => {
  it.each([
    ['real', '1..5', 2, 0],
    ['real', '1.5 ', 3, 3],
    ['real', '12;', 2, 0],
    ['real', '2.5e+;', 5, 5],
    ['palabra-reservada', 'sinónimo', 3, 2],
    ['palabra-reservada', 'siesta', 2, 2],
    ['palabra-reservada', 'estado', 3, 0],
    ['simbolo', '!a', 1, 0],
    ['simbolo', '->', 2, 2],
    ['nombre', 'sinónimo', 8, 8],
    ['entero', '1..5', 1, 1],
    ['texto', 'sea', 0, 0],
  ] as const)('la de %s en «%s» lee %i y cubre %i', (regla, texto, leidas, cubiertas) => {
    expect([lee(regla, texto), cubre(regla, texto)]).toEqual([leidas, cubiertas]);
  });

  const texto = fc
    .array(
      fc.oneof(
        fc.constantFrom(...PALABRAS_RESERVADAS, ...PALABRAS_BLANDAS, ...SIMBOLOS),
        fc.string({
          unit: fc.constantFrom('1', '0', '.', '_', 'e', 'E', '+', '-', 's', 'i', 'n', '"', ' ', '!'),
          maxLength: 6,
        }),
      ),
      { maxLength: 4 },
    )
    .map((trozos) => trozos.join(''));

  test.prop([texto])('ninguna lee menos de lo que cubre, ni se pasa del final', (escrito) => {
    for (const regla of REGLAS_LEXICAS) {
      expect(lee(regla, escrito), regla).toBeGreaterThanOrEqual(cubre(regla, escrito));
      expect(lee(regla, escrito), regla).toBeLessThanOrEqual(escrito.length);
    }
  });

  /** Lo que lee un autómata: hasta que no le queda ningún estado en el que estar. */
  const automataDe = (escrita: string): Automata => {
    const leida = leerExpresion(escrita);
    if ('error' in leida) throw new Error(leida.error);
    return thompson(leida.expresion);
  };
  const deUna = (palabras: readonly string[]): string =>
    palabras.map((palabra) => Array.from(palabra, (letra) => `\\${letra}`).join('')).join('|');
  const AUTOMATAS = {
    'palabra-reservada': automataDe(deUna(PALABRAS_RESERVADAS)),
    'palabra-blanda': automataDe(deUna(PALABRAS_BLANDAS)),
    simbolo: automataDe(deUna(SIMBOLOS)),
    real: automataDe('[0-9][0-9_]*\\.[0-9][0-9_]*([eE][+\\-]?[0-9]+)?'),
  } as const;
  const sueltas = (automata: Automata, escrito: string): number => {
    let lista: Lista = alcanza(automata, [automata.principio]);
    let cuantas = 0;
    for (const letra of escrito) {
      ({ lista } = avanza(automata, lista, letra.codePointAt(0) ?? 0));
      if (lista.length === 0) break;
      cuantas += 1;
    }
    return cuantas;
  };
  test.prop([texto])('leen lo mismo que el autómata de su expresión', (escrito) => {
    for (const regla of ['palabra-reservada', 'palabra-blanda', 'simbolo', 'real'] as const)
      expect(lee(regla, escrito), regla).toBe(sueltas(AUTOMATAS[regla], escrito));
  });
});
