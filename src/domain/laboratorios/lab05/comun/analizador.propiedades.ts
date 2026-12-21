import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { generar } from '../../../../../pruebas/lab05/declaraciones/generador.ts';
import { analizar } from './analizador.ts';
import { hijosDe } from './arbol.ts';
import type { Lenguaje } from './lexico.ts';
import { entender } from './significado.ts';

const lenguaje = fc.constantFrom<Lenguaje>('cpp', 'c');
/** Trozos que un analizador se encuentra de verdad, en cualquier orden y sin sentido alguno. */
const trozos = fc.array(
  fc.constantFrom(
    ...[
      'int',
      'const',
      'auto',
      'S',
      'S::*',
      'struct',
      'x',
      '*',
      '&',
      '&&',
      '(',
      ')',
      '[',
      ']',
      '3',
      ',',
      ';',
    ],
    ...[
      '{',
      '}',
      '<',
      '>',
      '>>',
      '->',
      '...',
      '=',
      'template',
      'using',
      'this',
      'requires',
      'noexcept',
      '::',
    ],
    ...['typename', 'decltype', 'operator', '~', '+', 'sizeof', 'static_cast', '"a"', 'enum', 'class', ':'],
  ),
  { maxLength: 24 },
);

const declaracion = fc
  .tuple(fc.nat(100_000), lenguaje)
  .map(([semilla, suyo]) => ({ texto: generar(semilla, 1, suyo)[0]?.texto ?? '', lenguaje: suyo }));

describe('el analizador, con cualquier texto', () => {
  test.prop([trozos, lenguaje])('nunca lanza y siempre dice por qué no lo entiende', (partes, suyo) => {
    const analisis = analizar(partes.join(' '), suyo);
    const { errores } = entender(analisis);
    for (const { desde, hasta, mensaje } of errores) {
      expect(mensaje).not.toBe('');
      expect(desde).toBeGreaterThanOrEqual(0);
      expect(hasta).toBeGreaterThanOrEqual(desde);
    }
  });

  test.prop([declaracion])(
    'cada símbolo leído es de un solo nodo, y cada nodo contiene a sus hijos',
    (caso) => {
      const { nodos, padres, simbolos, duenoDe, sentencias } = analizar(caso.texto, caso.lenguaje);
      for (const nodo of Object.values(nodos)) {
        for (const indice of nodo.simbolos) expect(duenoDe[indice]).toBe(nodo.id);
        for (const hijo of hijosDe(nodo)) {
          expect(padres[hijo.id]).toBe(nodo.id);
          expect(hijo.desde).toBeGreaterThanOrEqual(nodo.desde);
          expect(hijo.hasta).toBeLessThanOrEqual(nodo.hasta);
        }
      }
      if (sentencias.length > 0) {
        const propios = Object.values(nodos).flatMap((nodo) => nodo.simbolos);
        expect(new Set(propios).size).toBe(propios.length);
        expect(propios.length).toBeLessThanOrEqual(simbolos.length - 1);
      }
    },
  );

  test.prop([declaracion])('los pasos leen los símbolos en orden y sin saltarse ninguno', (caso) => {
    const { pasos, simbolos, errores } = analizar(caso.texto, caso.lenguaje);
    if (errores.length > 0) return;
    expect(pasos.flatMap((paso) => paso.simbolos)).toEqual(
      simbolos.slice(0, -1).map((_, posicion) => posicion),
    );
  });
});
