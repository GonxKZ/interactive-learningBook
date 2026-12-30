import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { cruces, desenredar } from './hilos.ts';

/** Unas pocas capas de palabras, y de cada una, cuáles necesita de las de abajo. */
const dibujo = fc.array(fc.integer({ min: 1, max: 6 }), { minLength: 1, maxLength: 5 }).chain((tamanos) => {
  const capas = tamanos.map((cuantas, altura) => Array.from({ length: cuantas }, (_, i) => `${altura}-${i}`));
  const todas = capas.flat();
  return fc
    .array(fc.array(fc.nat(todas.length - 1), { maxLength: 3 }), {
      minLength: todas.length,
      maxLength: todas.length,
    })
    .map((elegidas) => ({
      capas,
      apoyos: new Map(
        todas.map((id, i) => [id, (elegidas[i] ?? []).flatMap((j) => (j < i ? [todas[j] ?? ''] : []))]),
      ),
    }));
});

describe('desenredar cualquier dibujo', () => {
  test.prop([dibujo])('no pierde ni cambia de capa ninguna palabra', ({ capas, apoyos }) => {
    const mejor = desenredar(capas, (id) => apoyos.get(id) ?? []);
    expect(mejor.map((capa) => capa.toSorted())).toEqual(capas.map((capa) => capa.toSorted()));
  });

  test.prop([dibujo])('nunca lo deja más enredado de como estaba', ({ capas, apoyos }) => {
    const necesita = (id: string) => apoyos.get(id) ?? [];
    expect(cruces(desenredar(capas, necesita), necesita)).toBeLessThanOrEqual(cruces(capas, necesita));
  });
});
