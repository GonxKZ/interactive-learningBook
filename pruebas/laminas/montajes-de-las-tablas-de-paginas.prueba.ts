import { describe, expect, it } from 'vitest';
import arbol from '#contenido/laminas/lam-arbol-de-tablas-de-paginas/lamina.ts';
import { AL_EMPEZAR, bajada } from '#contenido/laminas/lam-arbol-de-tablas-de-paginas/montaje.ts';
import entrada from '#contenido/laminas/lam-entrada-de-tabla-de-paginas/lamina.ts';
import { entradas } from '#contenido/laminas/lam-entrada-de-tabla-de-paginas/montaje.ts';
import { lucesDe } from '#contenido/laminas/lam-entrada-de-tabla-de-paginas/bits.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';

/** Piezas de la lámina sin sólido y sólidos que dicen ser una pieza que no existe. */
function desparejadas({ piezas }: Lamina, { solidos }: Montaje): readonly string[] {
  const dibujadas = new Set(solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
  const descritas = new Set(piezas.map(({ id }) => id));
  return [
    ...[...dibujadas].filter((id) => !descritas.has(id)),
    ...[...descritas].filter((id) => !dibujadas.has(id)),
  ];
}

const PASOS = [0, 1, 2, 3, 4, 5] as const;
const USOS = ['ninguno', 'leida', 'escrita'] as const;

describe('los montajes de las tablas de páginas', () => {
  const estados = PASOS.flatMap((paso) => USOS.map((uso) => bajada({ paso, uso })));

  it.each([
    ['la bajada', arbol, estados],
    ['las dos entradas', entrada, [entradas]],
  ] as const)('en %s se dibujan todas las piezas y ninguna otra', (_, lamina, montajes) => {
    for (const montaje of montajes) expect(desparejadas(lamina, montaje)).toEqual([]);
  });

  it('ningún sólido repite nombre', () => {
    for (const { solidos } of [...estados, entradas]) {
      expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
    }
  });

  it('cada tabla enseña sus 512 líneas y los 64 bits de la que toca', () => {
    const { solidos } = bajada(AL_EMPEZAR);
    for (const tabla of ['pml4', 'pdpt', 'pd', 'pt']) {
      const otras = solidos.find(({ id }) => id === `${tabla}/otras`)?.copias;
      expect(otras?.cuantas.reduce((a, b) => a * b)).toBe(512);
      expect(otras?.menos).toBeDefined();
      const bits = solidos.filter(({ id }) => id.startsWith(`${tabla}/`) && id.endsWith('/bits'));
      expect(bits.reduce((suma, { copias }) => suma + (copias?.cuantas[0] ?? 0), 0)).toBe(64);
    }
  });

  it('al leer se enciende un bit en cada línea, y al escribir, otro en la última', () => {
    const encendidos = (uso: (typeof USOS)[number]): number =>
      bajada({ paso: 5, uso }).solidos.reduce(
        (suma, { copias }) => suma + (copias?.luces?.filter((luz) => luz > 0).length ?? 0),
        0,
      );
    expect([encendidos('ninguno'), encendidos('leida'), encendidos('escrita')]).toEqual([22, 26, 27]);
  });

  it('los bits se leen de izquierda a derecha, del de más peso al de menos', () => {
    expect([...lucesDe(0b1010n, { pieza: 'x', alto: 3, bajo: 0 })]).toEqual([255, 0, 255, 0]);
  });
});
