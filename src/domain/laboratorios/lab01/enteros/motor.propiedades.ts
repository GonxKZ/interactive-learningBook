import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector, probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { leerConSigno, patronDe, type Signo } from '../comun/bits.ts';
import { OPERACIONES_DE_ENTEROS } from './cuenta.ts';
import type { AccionDeEnteros } from './estado.ts';
import { conversionHabitual, convertir, evaluarBinaria, tipoC, type AnchuraC } from './lenguaje.ts';
import { ejecutar, type Banderas } from './maquina.ts';
import { mesaDeEnteros } from './mesa.ts';

// Cada paso repasa todas las piezas. Con cien historias, en una máquina ocupada se acerca al tope de tiempo.
probarMesa(mesaDeEnteros, { historias: 60 });

const operandoArb = fc.constantFrom<'a' | 'b'>('a', 'b');
const signoArb = fc.constantFrom<Signo>('con-signo', 'sin-signo');
const anchuraArb = fc.constantFrom<AnchuraC>(8, 16, 32, 64);

const accionDeEnterosArb: fc.Arbitrary<AccionDeEnteros> = fc.oneof(
  fc.constant<AccionDeEnteros>({ tipo: 'paso' }),
  fc.constant<AccionDeEnteros>({ tipo: 'completar' }),
  fc.constant<AccionDeEnteros>({ tipo: 'reiniciar' }),
  fc.record({
    tipo: fc.constant<'alternar-bit'>('alternar-bit'),
    operando: operandoArb,
    posicion: fc.integer({ min: -2, max: 66 }),
  }),
  fc.record({
    tipo: fc.constant<'escribir'>('escribir'),
    operando: operandoArb,
    texto: fc.oneof(
      fc.bigInt({ min: -(1n << 65n), max: 1n << 65n }).map((n) => n.toString()),
      fc.constantFrom('0x7F', '0b1010', '-1', '−128', 'no-es-numero', ''),
    ),
  }),
  fc.record({
    tipo: fc.constant<'cambiar-operacion'>('cambiar-operacion'),
    operacion: fc.constantFrom(...OPERACIONES_DE_ENTEROS),
    hasta: fc.option(anchuraArb, { nil: undefined }),
  }),
  fc.record({
    tipo: fc.constant<'cambiar-signo'>('cambiar-signo'),
    operando: operandoArb,
    signo: signoArb,
  }),
);

probarAccionesDelLector(mesaDeEnteros, accionDeEnterosArb, { historias: 60 });

const APAGADAS: Banderas = { cf: 0, of: 0, sf: 0, zf: 0 };

describe('propiedades algebraicas de la máquina y de C23', () => {
  test.prop([
    anchuraArb,
    fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }),
    fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }),
  ])('en x86-64, A − B coincide en resultado con A + (~B + 1)', (anchura, brutoA, brutoB) => {
    const a = patronDe(brutoA, anchura);
    const b = patronDe(brutoB, anchura);
    const resta = ejecutar('sub', anchura, a, b, APAGADAS);
    const negB = ejecutar('neg', anchura, b, 0n, APAGADAS);
    const suma = ejecutar('add', anchura, a, negB.resultado ?? 0n, APAGADAS);
    expect(resta.resultado).toBe(suma.resultado);
  });

  test.prop([anchuraArb, fc.bigInt({ min: 0n, max: (1n << 64n) - 1n })])(
    'rotar a la izquierda y luego a la derecha la misma cuenta devuelve el patrón original',
    (anchura, bruto) => {
      const a = patronDe(bruto, anchura);
      for (const cuenta of [1n, 3n, 7n, BigInt(anchura - 1)]) {
        const izq = ejecutar('rol', anchura, a, cuenta, APAGADAS);
        const vuelta = ejecutar('ror', anchura, izq.resultado ?? 0n, cuenta, APAGADAS);
        expect(vuelta.resultado).toBe(a);
      }
    },
  );

  test.prop([
    anchuraArb,
    fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }),
    fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }),
  ])(
    'en x86-64, los bits bajos de MUL e IMUL coinciden siempre para los mismos patrones',
    (anchura, brutoA, brutoB) => {
      const a = patronDe(brutoA, anchura);
      const b = patronDe(brutoB, anchura);
      expect(ejecutar('mul', anchura, a, b, APAGADAS).resultado).toBe(
        ejecutar('imul', anchura, a, b, APAGADAS).resultado,
      );
    },
  );

  test.prop([anchuraArb, signoArb, anchuraArb, signoArb])(
    'las conversiones aritméticas habituales de C23 son simétricas',
    (w1, s1, w2, s2) => {
      const t1 = tipoC(w1, s1);
      const t2 = tipoC(w2, s2);
      expect(conversionHabitual(t1, t2)).toEqual(conversionHabitual(t2, t1));
    },
  );

  test.prop([fc.bigInt({ min: -128n, max: 127n }), fc.bigInt({ min: -128n, max: 127n })])(
    'sumar, restar o multiplicar dos signed char en C23 nunca desborda por promoción a int',
    (x, y) => {
      const sc = tipoC(8, 'con-signo');
      for (const op of ['+', '-', '*'] as const) {
        const ev = evaluarBinaria(op, { tipo: sc, valor: x }, { tipo: sc, valor: y });
        expect(ev.veredicto).toBe('definida');
        expect(ev.tipo.nombre).toBe('int');
      }
    },
  );

  test.prop([anchuraArb, fc.bigInt({ min: -(1n << 65n), max: 1n << 65n })])(
    'convertir a un tipo sin signo nunca produce comportamiento indefinido y cae en su rango',
    (anchura, valor) => {
      const tipo = tipoC(anchura, 'sin-signo');
      const conv = convertir(valor, tipo);
      expect(conv.veredicto).toBe('definida');
      expect(patronDe(conv.valor, anchura)).toBe(conv.valor);
      expect(leerConSigno(patronDe(conv.valor, anchura), anchura)).toBe(
        convertir(valor, tipoC(anchura, 'con-signo')).valor,
      );
    },
  );
});
