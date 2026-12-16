import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type {
  Bloque,
  Declaracion,
  Expresion,
  OperadorBinario,
  Programa,
  Sentencia,
  TipoSintactico,
} from './ast.ts';
import { imprimirPrograma } from './impresor.ts';
import { TRAMO_CERO } from './posicion.ts';
import { analizarCodigo, compararAstSinTramos } from './sintactico.ts';

const NOMBRES = ['a', 'b', 'c', 'x', 'y', 'o', 'p', 'contador', 'raíz'] as const;
const OPERADORES: readonly OperadorBinario[] = [
  'o',
  'y',
  '==',
  '!=',
  '<',
  '<=',
  '>',
  '>=',
  '+',
  '-',
  '++',
  '*',
  '/',
  '%',
];

const arbNombre = fc.constantFrom(...NOMBRES);

const arbTipoRec: (prof: number) => fc.Arbitrary<TipoSintactico> = fc.memo((prof) => {
  const hoja = fc
    .constantFrom('Ent', 'Num', 'Bool', 'Texto', 'Punto')
    .map((nombre): TipoSintactico => ({ clase: 'nombre', nombre, tramo: TRAMO_CERO }));
  if (prof <= 1) return hoja;
  return fc.oneof(
    hoja,
    fc
      .record({
        parametros: fc.array(arbTipoRec(prof - 1), { maxLength: 2 }),
        retorno: fc.option(arbTipoRec(prof - 1), { nil: null }),
      })
      .map((r): TipoSintactico => ({ clase: 'funcion', ...r, tramo: TRAMO_CERO })),
  );
});

const arbTipoSeguro: fc.Arbitrary<TipoSintactico> = arbTipoRec(2);

const arbExpresion: (prof: number) => fc.Arbitrary<Expresion> = fc.memo((prof) => {
  const hojas: fc.Arbitrary<Expresion> = fc.oneof(
    fc
      .bigInt({ min: 0n, max: 9_223_372_036_854_775_807n })
      .map((valor): Expresion => ({ clase: 'entero', id: 0, valor, tramo: TRAMO_CERO })),
    fc.double({ min: 0, max: 1e6, noNaN: true, noDefaultInfinity: true }).map((valor): Expresion => ({
      clase: 'real',
      id: 0,
      valor: valor === 0 ? 0 : valor,
      tramo: TRAMO_CERO,
    })),
    fc.string({ maxLength: 12 }).map((valor): Expresion => ({
      clase: 'texto',
      id: 0,
      valor: valor.normalize('NFC'),
      tramo: TRAMO_CERO,
    })),
    fc.boolean().map((valor): Expresion => ({ clase: 'bool', id: 0, valor, tramo: TRAMO_CERO })),
    arbNombre.map((nombre): Expresion => ({ clase: 'identificador', id: 0, nombre, tramo: TRAMO_CERO })),
  );
  if (prof <= 1) return hojas;
  const sub = arbExpresion(prof - 1);
  return fc.oneof(
    hojas,
    fc
      .record({ operador: fc.constantFrom('-' as const, 'no' as const), operando: sub })
      .map((r): Expresion => ({
        clase: 'unaria',
        id: 0,
        operador: r.operador,
        tramoOperador: TRAMO_CERO,
        operando: r.operando,
        tramo: TRAMO_CERO,
      })),
    fc
      .record({ operador: fc.constantFrom(...OPERADORES), izquierdo: sub, derecho: sub })
      .map((r): Expresion => ({
        clase: 'binaria',
        id: 0,
        operador: r.operador,
        tramoOperador: TRAMO_CERO,
        izquierdo: r.izquierdo,
        derecho: r.derecho,
        tramo: TRAMO_CERO,
      })),
    fc
      .record({ funcion: sub, argumentos: fc.array(sub, { maxLength: 2 }) })
      .map((r): Expresion => ({ clase: 'llamada', id: 0, ...r, tramo: TRAMO_CERO })),
    fc
      .record({ objeto: sub, campo: arbNombre })
      .map((r): Expresion => ({ clase: 'campo', id: 0, ...r, tramoCampo: TRAMO_CERO, tramo: TRAMO_CERO })),
    fc
      .record({
        nombre: fc.constant('Punto'),
        campos: fc.array(
          fc.record({ nombre: arbNombre, valor: sub }).map((c) => ({ ...c, tramo: TRAMO_CERO })),
          { maxLength: 2 },
        ),
      })
      .map((r): Expresion => ({ clase: 'literal-estructura', id: 0, ...r, tramo: TRAMO_CERO })),
    fc
      .record({
        base: sub,
        campos: fc.array(
          fc.record({ nombre: arbNombre, valor: sub }).map((c) => ({ ...c, tramo: TRAMO_CERO })),
          { maxLength: 2 },
        ),
      })
      .map((r): Expresion => ({ clase: 'con', id: 0, ...r, tramo: TRAMO_CERO })),
    fc
      .record({
        parametros: fc.array(
          fc.record({ nombre: arbNombre, tipo: arbTipoSeguro }).map((p) => ({ ...p, tramo: TRAMO_CERO })),
          { maxLength: 2 },
        ),
        retorno: fc.option(arbTipoSeguro, { nil: null }),
        valor: sub,
      })
      .map((r): Expresion => ({
        clase: 'funcion-anonima',
        id: 0,
        parametros: r.parametros,
        retorno: r.retorno,
        cuerpo: {
          clase: 'bloque',
          id: 0,
          sentencias: [{ clase: 'devuelve', id: 0, valor: r.valor, tramo: TRAMO_CERO }],
          tramo: TRAMO_CERO,
        },
        tramo: TRAMO_CERO,
      })),
  );
});

const arbSentencia: (prof: number) => fc.Arbitrary<Sentencia> = fc.memo((prof) => {
  const expr = arbExpresion(2);
  const simples: fc.Arbitrary<Sentencia> = fc.oneof(
    fc
      .record({
        mutable: fc.boolean(),
        nombre: arbNombre,
        tipo: fc.option(arbTipoSeguro, { nil: null }),
        valor: expr,
      })
      .map((r): Sentencia => ({
        clase: 'ligadura',
        id: 0,
        ...r,
        tramoNombre: TRAMO_CERO,
        tramo: TRAMO_CERO,
      })),
    fc.record({ nombre: arbNombre, valor: expr }).map((r): Sentencia => ({
      clase: 'asignacion',
      id: 0,
      ...r,
      tramoNombre: TRAMO_CERO,
      tramo: TRAMO_CERO,
    })),
    fc
      .option(expr, { nil: null })
      .map((valor): Sentencia => ({ clase: 'devuelve', id: 0, valor, tramo: TRAMO_CERO })),
    expr.map((expresion): Sentencia => ({ clase: 'expresion', id: 0, expresion, tramo: TRAMO_CERO })),
  );
  if (prof <= 1) return simples;
  const subBloque: fc.Arbitrary<Bloque> = fc
    .array(arbSentencia(prof - 1), { maxLength: 2 })
    .map((sentencias): Bloque => ({ clase: 'bloque', id: 0, sentencias, tramo: TRAMO_CERO }));
  return fc.oneof(
    simples,
    fc
      .record({
        condicion: expr,
        entonces: subBloque,
        sino: fc.option(subBloque, { nil: null }),
      })
      .map((r): Sentencia => ({ clase: 'si', id: 0, ...r, tramo: TRAMO_CERO })),
    fc
      .record({ variable: arbNombre, desde: expr, hasta: expr, cuerpo: subBloque })
      .map((r): Sentencia => ({ clase: 'para', id: 0, ...r, tramoVariable: TRAMO_CERO, tramo: TRAMO_CERO })),
  );
});

const arbDeclaracion: fc.Arbitrary<Declaracion> = fc.oneof(
  fc
    .record({
      nombre: arbNombre,
      campos: fc.array(
        fc.record({ nombre: arbNombre, tipo: arbTipoSeguro }).map((c) => ({ ...c, tramo: TRAMO_CERO })),
        { maxLength: 3 },
      ),
    })
    .map((r): Declaracion => ({ clase: 'estructura', id: 0, ...r, tramo: TRAMO_CERO })),
  fc
    .record({
      clase: fc.constantFrom('funcion' as const, 'regla' as const),
      nombre: arbNombre,
      parametros: fc.array(
        fc.record({ nombre: arbNombre, tipo: arbTipoSeguro }).map((p) => ({ ...p, tramo: TRAMO_CERO })),
        { maxLength: 2 },
      ),
      retorno: fc.option(arbTipoSeguro, { nil: null }),
      cuerpo: fc
        .array(arbSentencia(2), { maxLength: 3 })
        .map((sentencias): Bloque => ({ clase: 'bloque', id: 0, sentencias, tramo: TRAMO_CERO })),
    })
    .map((r): Declaracion => ({ ...r, id: 0, tramo: TRAMO_CERO })),
  fc
    .record({
      nombre: arbNombre,
      tipo: fc.option(arbTipoSeguro, { nil: null }),
      valor: arbExpresion(3),
    })
    .map((r): Declaracion => ({
      clase: 'ligadura',
      id: 0,
      mutable: false,
      ...r,
      tramoNombre: TRAMO_CERO,
      tramo: TRAMO_CERO,
    })),
);

const arbPrograma: fc.Arbitrary<Programa> = fc
  .array(arbDeclaracion, { maxLength: 4 })
  .map((declaraciones) => ({ declaraciones, tramo: TRAMO_CERO }));

describe('propiedades del analizador sintáctico y del impresor', () => {
  test.prop([arbPrograma], { numRuns: 150 })(
    'escribir un AST y volver a leerlo produce el mismo árbol',
    (programa) => {
      const texto = imprimirPrograma(programa);
      const res = analizarCodigo(texto);
      expect(res.errores).toEqual([]);
      expect(compararAstSinTramos(programa, res.programa)).toBe(true);
    },
  );

  test.prop([fc.string({ maxLength: 200 })], { numRuns: 200 })(
    'cualquier texto acaba en un árbol o en errores sin excepciones ni bucles',
    (fuente) => {
      const res = analizarCodigo(fuente);
      expect(res.programa).toBeDefined();
      expect(Array.isArray(res.errores)).toBe(true);
    },
  );
});
