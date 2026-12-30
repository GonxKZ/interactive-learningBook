/**
 * Lo que Clang y GCC dijeron de una muestra de líneas, comprobado aquí sin los compiladores. La muestra y las
 * cifras las escribe `contrastar.ts`, y solo si no encuentra ninguna diferencia.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { contestar } from './contestar.ts';
import { LINEAS } from './lineas.ts';

const contraste = z
  .object({
    casos: z.number(),
    aceptados: z.number(),
    rechazados: z.number(),
    leidos: z.number(),
    escogidas: z.number(),
    diferencias: z.literal(0),
    /** Las escogidas que la mesa no sabe contestar. */
    sinSaber: z.array(z.object({ cabecera: z.string(), linea: z.string() })),
    muestra: z.array(z.object({ cabecera: z.string(), linea: z.string(), tipo: z.string().nullable() })),
  })
  .parse(JSON.parse(readFileSync(new URL('./contraste.json', import.meta.url), 'utf8')));

describe('el contraste con Clang y GCC', () => {
  const tandas = Array.from({ length: Math.ceil(contraste.muestra.length / 50) }, (_, cual) => cual);
  it.each(tandas)('cada línea de la muestra se deduce como la dedujeron (%i)', (tanda) => {
    const suyas = contraste.muestra.slice(tanda * 50, (tanda + 1) * 50);
    const distintas = suyas.flatMap(({ cabecera, linea, tipo }) => {
      const mesa = contestar({ cabecera: cabecera.split('\n'), linea }).tipo;
      return mesa === tipo ? [] : [{ cabecera, linea, mesa, tipo }];
    });
    expect(distintas).toEqual([]);
  });

  it('de lo que no sabe, dice que no lo sabe', () => {
    const contestadas = contraste.sinSaber.filter(
      ({ cabecera, linea }) => contestar({ cabecera: cabecera.split('\n'), linea }, false).clase !== 'limite',
    );
    expect(contestadas).toEqual([]);
    expect(contraste.sinSaber.length).toBeGreaterThan(100);
  });

  it('se compararon bastantes de cada clase, y todas las escogidas a mano', () => {
    expect(contraste.casos).toBeGreaterThanOrEqual(2000);
    expect(contraste.aceptados).toBeGreaterThan(1000);
    expect(contraste.rechazados).toBeGreaterThan(400);
    expect(contraste.leidos).toBeGreaterThan(1500);
    expect(contraste.escogidas).toBe(LINEAS.length);
    expect(contraste.muestra.length).toBeGreaterThan(200);
  });
});
