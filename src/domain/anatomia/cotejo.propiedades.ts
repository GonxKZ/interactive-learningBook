import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { defectosDeDibujo, numerarPiezas } from './cotejo.ts';

/** Árboles de piezas: cada una cuelga de una anterior o de nadie, en un orden cualquiera. */
const arboles = fc
  .array(fc.option(fc.nat()), { minLength: 1, maxLength: 20 })
  .map((padres) =>
    padres.map((padre, indice) => ({
      id: `p${indice}`,
      padre: indice === 0 || padre === null ? null : `p${padre % indice}`,
    })),
  )
  .chain((piezas) => fc.shuffledSubarray(piezas, { minLength: piezas.length, maxLength: piezas.length }));

describe('leyes del cotejo', () => {
  test.prop([arboles])('cada pieza recibe un número distinto, del 1 al total', (piezas) => {
    const numeros = numerarPiezas(piezas);
    expect([...numeros.values()].sort((a, b) => a - b)).toEqual(piezas.map((_, i) => i + 1));
  });

  test.prop([arboles])('un contenedor va siempre antes que sus partes', (piezas) => {
    const numeros = numerarPiezas(piezas);
    for (const { id, padre } of piezas) {
      if (padre !== null) expect(numeros.get(padre) ?? Infinity).toBeLessThan(numeros.get(id) ?? 0);
    }
  });

  test.prop([arboles])('un dibujo fiel a su anatomía no tiene defectos', (piezas) => {
    expect(
      defectosDeDibujo(
        piezas,
        piezas.map(({ id, padre }) => ({ id, dentroDe: padre })),
      ),
    ).toEqual([]);
  });

  test.prop([arboles, fc.nat()])(
    'olvidar una pieza en el dibujo da exactamente un defecto',
    (piezas, cual) => {
      const olvidada = piezas[cual % piezas.length]?.id;
      const dibujadas = piezas
        .filter(({ id }) => id !== olvidada)
        .map(({ id, padre }) => ({ id, dentroDe: padre }));
      expect(defectosDeDibujo(piezas, dibujadas)).toEqual([
        `«${olvidada ?? ''}» está declarada pero no dibujada`,
      ]);
    },
  );
});
