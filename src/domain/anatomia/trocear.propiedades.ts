/** Con cualquier texto y cualquier reparto en piezas, no se pierde ni se repite un carácter. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Tramo } from '../evidencia/evidencia.ts';
import { pieza } from './_pruebas/nucleo.ts';
import type { Pieza } from './anatomia.ts';
import { trocear } from './trocear.ts';
import type { Trozo } from './trocear.ts';

const texto = fc.stringMatching(/^[a-z ;\n]{1,60}$/u);
const cortes = fc.array(fc.tuple(fc.nat(80), fc.nat(80)), { minLength: 1, maxLength: 12 });

function lugar(fuente: string, posicion: number): readonly [number, number] {
  const antes = fuente.slice(0, posicion).split('\n');
  return [antes.length, (antes.at(-1) ?? '').length + 1];
}

/** Piezas en sitios al azar, cada una hija de la más pequeña de las anteriores que la contiene. */
function repartir(fuente: string, pares: readonly (readonly [number, number])[]) {
  const piezas: Pieza[] = [];
  const tramos: Record<string, readonly [Tramo]> = {};
  const sitios: { readonly id: string; readonly desde: number; readonly hasta: number }[] = [];
  for (const [uno, otro] of pares) {
    const desde = Math.min(uno, otro) % fuente.length;
    const hasta = Math.min(fuente.length, desde + 1 + (Math.max(uno, otro) % fuente.length));
    const chocan = sitios.some(
      (s) => s.desde < hasta && desde < s.hasta && !(s.desde <= desde && hasta <= s.hasta),
    );
    if (chocan) continue;
    const madre = sitios
      .filter((s) => s.desde <= desde && hasta <= s.hasta)
      .toSorted((a, b) => a.hasta - a.desde - (b.hasta - b.desde) || b.id.length - a.id.length)[0];
    const id = madre === undefined ? `p${piezas.length}` : `${madre.id}/p${piezas.length}`;
    const [linea, columna] = lugar(fuente, desde);
    const [lineaFinal, columnaFinal] = lugar(fuente, hasta);
    piezas.push(pieza(id, madre?.id ?? null));
    tramos[id] = [{ linea, columna, lineaFinal, columnaFinal }];
    sitios.push({ id, desde, hasta });
  }
  return { piezas, tramos, sitios };
}

const hojas = (trozos: readonly Trozo[]): readonly (readonly [number, number])[] =>
  trozos.flatMap((trozo) =>
    trozo.clase === 'texto' ? [[trozo.desde, trozo.hasta] as const] : hojas(trozo.dentro),
  );

const piezasDe = (
  trozos: readonly Trozo[],
): readonly { readonly id: string; readonly desde: number; readonly hasta: number }[] =>
  trozos.flatMap((trozo) =>
    trozo.clase === 'texto'
      ? []
      : [{ id: trozo.id, desde: trozo.desde, hasta: trozo.hasta }, ...piezasDe(trozo.dentro)],
  );

describe('trocear, con textos y piezas al azar', () => {
  test.prop([texto, cortes])('las hojas, en orden, son el texto entero', (fuente, pares) => {
    const { piezas, tramos } = repartir(fuente, pares);
    const { trozos, defectos } = trocear({ texto: fuente, piezas, tramos });
    expect(defectos).toEqual([]);
    expect(
      hojas(trozos)
        .map(([desde, hasta]) => fuente.slice(desde, hasta))
        .join(''),
    ).toBe(fuente);
  });

  test.prop([texto, cortes])('cada pieza queda justo donde se dijo', (fuente, pares) => {
    const { piezas, tramos, sitios } = repartir(fuente, pares);
    const porId = (a: { readonly id: string }, b: { readonly id: string }) => (a.id < b.id ? -1 : 1);
    const { trozos } = trocear({ texto: fuente, piezas, tramos });
    expect(piezasDe(trozos).toSorted(porId)).toEqual(sitios.toSorted(porId));
  });
});
