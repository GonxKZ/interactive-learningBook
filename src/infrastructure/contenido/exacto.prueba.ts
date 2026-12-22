import { describe, expect, expectTypeOf, test } from 'vitest';
import { z } from 'zod';
import { exacto } from './exacto.ts';
import type { MismosCampos } from './exacto.ts';

interface Caja {
  readonly nombre: string;
  readonly partes?: readonly { readonly id: string; readonly nota?: string }[];
}

interface SinPartes {
  nombre: string;
}

interface SinNota {
  nombre: string;
  partes?: { id: string }[];
}

// Lo que comprueba `expectTypeOf` lo mira el compilador (`pnpm tipos`), no la ejecución.
describe('MismosCampos', () => {
  test('da igual que sean opcionales o de solo lectura', () => {
    expectTypeOf<
      MismosCampos<Caja, { nombre: string; partes?: { id: string; nota?: string }[] }>
    >().toEqualTypeOf<true>();
  });

  test('ve el campo que falta en cualquiera de los dos, aunque sea opcional y esté dentro', () => {
    expectTypeOf<MismosCampos<Caja, SinPartes>>().toEqualTypeOf<false>();
    expectTypeOf<MismosCampos<SinPartes, Caja>>().toEqualTypeOf<false>();
    expectTypeOf<MismosCampos<Caja, SinNota>>().toEqualTypeOf<false>();
    expectTypeOf<MismosCampos<SinNota, Caja>>().toEqualTypeOf<false>();
  });

  test('compara el tipo de cada campo, las listas con un mínimo y las funciones', () => {
    expectTypeOf<MismosCampos<{ a?: number }, { a?: string }>>().toEqualTypeOf<false>();
    expectTypeOf<MismosCampos<{ a: [number, ...number[]] }, { a: number[] }>>().toEqualTypeOf<false>();
    expectTypeOf<MismosCampos<{ a: () => number }, { a: () => string }>>().toEqualTypeOf<false>();
    expectTypeOf<MismosCampos<{ a: () => number }, { a: () => number }>>().toEqualTypeOf<true>();
  });
});

describe('exacto', () => {
  const soloConNombre = z.strictObject({ nombre: z.string() });

  test('devuelve el esquema que recibe', () => {
    expect(exacto<{ readonly nombre: string }>()(soloConNombre)).toBe(soloConNombre);
  });

  test('no admite un esquema al que le falta un campo opcional', () => {
    expectTypeOf(exacto<Caja>()<typeof soloConNombre>)
      .parameter(0)
      .toEqualTypeOf<'al esquema o al tipo le falta un campo del otro'>();
  });
});
