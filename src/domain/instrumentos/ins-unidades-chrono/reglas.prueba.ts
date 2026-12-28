import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { UNIDADES } from './estado.ts';
import type { Unidad } from './estado.ts';
import { loQueSale, sePasaSola } from './reglas.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(
    JSON.parse(
      readFileSync('ejemplos/tipos-con-significado/conversiones-del-instrumento/resultados.json', 'utf8'),
    ),
  );
const renglones = (paso: string): readonly string[] =>
  pasos
    .find(({ id }) => id === paso)
    ?.salida.trimEnd()
    .split('\n') ?? [];
const unidad = (texto: string | undefined): Unidad => {
  const cual = UNIDADES.find((una) => una === texto);
  if (cual === undefined) throw new Error(`No hay ninguna unidad que se llame «${texto ?? ''}»`);
  return cual;
};

describe.each(['gcc', 'clang'])('con %s', (paso) => {
  it('se pasan solas las mismas', () => {
    const vistas = renglones(paso).flatMap((renglon) => {
      const [, de, clase, a, como] = /^entera<(\w+)> a (entera|decimal)<(\w+)>: (.*)$/u.exec(renglon) ?? [];
      return de === undefined ? [] : [{ de: unidad(de), a: unidad(a), entera: clase === 'entera', como }];
    });
    expect(vistas).toHaveLength(32);
    for (const { de, a, entera, como } of vistas) {
      expect([de, a, entera && !sePasaSola({ de, a }) ? 'no compila' : 'sola']).toEqual([de, a, como]);
    }
  });

  it('cada función va a la misma raya', () => {
    const vistas = renglones(paso).flatMap((renglon) => {
      const [, cuenta, de, a, salen] = /^(-?\d+) (\w+) a (\w+): (.*)$/u.exec(renglon) ?? [];
      return cuenta === undefined ? [] : [{ cuenta: Number(cuenta), de: unidad(de), a: unidad(a), salen }];
    });
    expect(vistas).toHaveLength(20);
    for (const { salen, ...tiempo } of vistas) {
      const nuestras = (['cast', 'floor', 'round', 'ceil'] as const).map((manera) =>
        loQueSale(manera, tiempo),
      );
      expect([tiempo, nuestras.join(' ')]).toEqual([tiempo, salen]);
    }
  });
});
