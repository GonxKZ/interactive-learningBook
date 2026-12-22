import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { origenesDe, posicionesPorByte } from './origenes.ts';
import type { Compilador, NodoDelCodigo, Operacion } from './origenes.ts';
import { textoDeTramo } from './trozo.ts';

test.prop([fc.string({ unit: 'grapheme' })])(
  'las posiciones por byte cuentan lo mismo que UTF-8',
  (texto) => {
    const posiciones = posicionesPorByte(texto);
    expect(posiciones).toHaveLength(new TextEncoder().encode(texto).length + 1);
    expect(posiciones.at(-1)).toBe(texto.length);
    for (const [byte, posicion] of posiciones.entries()) {
      expect(new TextEncoder().encode(texto.slice(0, posicion)).length).toBeLessThanOrEqual(byte);
    }
  },
);

const CLASES = [
  ...['BinaryOperator', 'ArraySubscriptExpr', 'ConditionalOperator', 'CallExpr', 'ForStmt'],
  ...['ImplicitCastExpr', 'ExprWithCleanups', 'CXXOperatorCallExpr', 'VarDecl', 'DoStmt'],
];
const letras = fc.string({ unit: fc.constantFrom('a', 'ñ', '€', ' ', '+', '\n', '('), minLength: 1 });
const tramos = fc.array(fc.tuple(fc.nat(40), fc.integer({ min: 1, max: 40 })), { maxLength: 8 });

const operaciones = fc.constantFrom<Operacion[]>('llama', 'destruye', 'lee', 'otra');
const compiladores = fc.constantFrom<Compilador[]>('gcc', 'g++', 'clang');

test.prop([letras, tramos, fc.nat(40), operaciones, compiladores])(
  'el origen contiene siempre el punto del que se partió',
  (codigo, sitios, elegido, hace, compilador) => {
    const nodos = sitios.map(([desde, largo], indice): NodoDelCodigo => ({
      clase: CLASES[indice % CLASES.length] ?? 'BinaryOperator',
      simbolo: '',
      nombra: null,
      lugar: null,
      tramo: { desde, hasta: Math.min(desde + largo, codigo.length) },
      hijos: [],
    }));
    const posicion = elegido % codigo.length;
    const antes = codigo.slice(0, posicion);
    const deLaLinea = antes.slice(antes.lastIndexOf('\n') + 1);
    const linea = antes.split('\n').length;
    const punto = { linea, columna: new TextEncoder().encode(deLaLinea).length + 1 };
    if (codigo[posicion] === '\n') return;
    const tramo = origenesDe(codigo, nodos, compilador).delPunto(punto, hace);
    if (tramo === null) throw new Error('un punto que está en el código siempre tiene origen');
    expect(tramo.linea < linea || (tramo.linea === linea && tramo.columna <= deLaLinea.length + 1)).toBe(
      true,
    );
    expect(
      tramo.lineaFinal > linea || (tramo.lineaFinal === linea && tramo.columnaFinal > deLaLinea.length + 1),
    ).toBe(true);
    expect(textoDeTramo(codigo, tramo)).toContain(codigo[posicion]);
  },
);
