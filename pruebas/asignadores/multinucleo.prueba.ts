/**
 * Los datos que enseña el capítulo sobre asignadores para muchos núcleos: que las láminas no tengan cabos sueltos, que
 * los montajes dibujen todas las piezas y que las cuentas de la ecuación y de la reserva salgan.
 */
import { fc, it } from '@fast-check/vitest';
import { describe, expect, test } from 'vitest';
import umbral from '#contenido/ecuaciones/ec-umbral-de-hoard.ts';
import mesh from '#contenido/laminas/lam-mesh-dos-paginas-en-una/lamina.ts';
import {
  CASILLAS,
  OBJETOS,
  PASOS,
  kibDeVerdad,
  marcoDe,
  montaje as montajeDeMesh,
} from '#contenido/laminas/lam-mesh-dos-paginas-en-una/montaje.ts';
import capas from '#contenido/laminas/lam-tres-capas-de-un-asignador-moderno/lamina.ts';
import {
  REPOSO,
  montaje as montajeDeLasCapas,
} from '#contenido/laminas/lam-tres-capas-de-un-asignador-moderno/montaje.ts';
import {
  BLOQUES_POR_GRUPO,
  LOTE,
  PAGINAS_POR_GRUPO,
  PARTES,
  hastaDonde,
  pedir,
} from '#contenido/laminas/lam-tres-capas-de-un-asignador-moderno/reserva.ts';
import type { Reserva } from '#contenido/laminas/lam-tres-capas-de-un-asignador-moderno/reserva.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { defectosDeLaminas } from '#dominio/anatomia/lamina.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';

const dibujadas = ({ solidos }: Montaje): ReadonlySet<string | undefined> =>
  new Set(solidos.map(({ pieza }) => pieza));

describe('las láminas', () => {
  test.each([
    ['las tres capas', capas],
    ['Mesh', mesh],
  ])('%s no deja cabos sueltos', (_, lamina) => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  test('no remiten a ninguna que no exista', () => {
    expect(defectosDeLaminas([capas, mesh])).toEqual([]);
  });

  test('ningún sólido repite nombre', () => {
    for (const { solidos } of [montajeDeLasCapas(REPOSO), ...PASOS.map((paso) => montajeDeMesh({ paso }))])
      expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });
});

describe('las tres capas', () => {
  const VACIA: Reserva = { delante: 0, traslado: 0, central: 0, paginas: 0 };
  /** Los bloques de 64 bytes que podrían salir sin ir al sistema. */
  const bloques = ({ delante, traslado, central, paginas }: Reserva): number =>
    delante + traslado + central + Math.floor(paginas / PAGINAS_POR_GRUPO) * BLOQUES_POR_GRUPO;

  test('todas las piezas se dibujan, y todo lo dibujado es una pieza', () => {
    expect(dibujadas(montajeDeLasCapas(REPOSO))).toEqual(new Set(capas.piezas.map(({ id }) => id)));
  });

  test('de cada ocho peticiones, siete no pasan de la primera parte', () => {
    const llega = Array.from({ length: 128 }).reduce<{ reserva: Reserva; partes: readonly string[] }>(
      ({ reserva, partes }) => ({ reserva: pedir(reserva), partes: [...partes, hastaDonde(reserva)] }),
      { reserva: VACIA, partes: [] },
    ).partes;
    expect(PARTES.map((parte) => llega.filter((otra) => otra === parte).length)).toEqual([112, 0, 12, 3, 1]);
  });

  test('un lote que ha dejado otra CPU se aprovecha antes que nada', () => {
    const conLote = { ...VACIA, traslado: LOTE, central: BLOQUES_POR_GRUPO };
    expect(hastaDonde(conLote)).toBe('traslado');
    expect(pedir(conLote)).toEqual({
      delante: LOTE - 1,
      traslado: 0,
      central: BLOQUES_POR_GRUPO,
      paginas: 0,
    });
  });

  it.prop([
    fc.record({
      delante: fc.integer({ min: 0, max: LOTE }),
      traslado: fc.constantFrom(0, LOTE),
      central: fc.integer({ min: 0, max: 4 }).map((lotes) => lotes * LOTE),
      paginas: fc.integer({ min: 0, max: 8 }),
    }),
  ])('una petición se lleva un bloque y no pierde ninguno por el camino', (reserva) => {
    const despues = pedir(reserva);
    const traidos = hastaDonde(reserva) === 'sistema' ? 4 * BLOQUES_POR_GRUPO : 0;
    expect(bloques(despues)).toBe(bloques(reserva) + traidos - 1);
    expect(despues.delante).toBeGreaterThanOrEqual(0);
  });

  test('el hilo llega a la parte de la que saldrá el próximo bloque', () => {
    const hasta = (reserva: Reserva): number => {
      const camino = montajeDeLasCapas(reserva).solidos.find(({ id }) => id === 'camino');
      return camino?.forma === 'hilo' ? camino.hasta[2] : NaN;
    };
    const lejos = [
      REPOSO,
      { ...VACIA, traslado: 8 },
      { ...VACIA, central: 8 },
      { ...VACIA, paginas: 2 },
      VACIA,
    ].map(hasta);
    expect(lejos).toEqual(lejos.toSorted((uno, otro) => otro - uno));
    expect(new Set(lejos).size).toBe(5);
  });
});

describe('Mesh', () => {
  test('los objetos no coinciden en ninguna casilla, que es lo que permite juntar', () => {
    expect(new Set(OBJETOS.map(({ casilla }) => casilla)).size).toBe(OBJETOS.length);
    expect(Math.max(...OBJETOS.map(({ casilla }) => casilla))).toBeLessThan(CASILLAS);
  });

  test('la segunda página cambia de marco y la primera no', () => {
    expect(PASOS.map((paso) => [marcoDe(1, { paso }), marcoDe(2, { paso })])).toEqual([
      [1, 2],
      [1, 2],
      [1, 2],
      [1, 1],
      [1, 1],
    ]);
    expect(PASOS.map((paso) => kibDeVerdad({ paso }))).toEqual([8, 8, 8, 8, 4]);
  });

  test('entre todos los pasos se dibujan todas las piezas', () => {
    const vistas = new Set(PASOS.flatMap((paso) => [...dibujadas(montajeDeMesh({ paso }))]));
    expect(vistas).toEqual(new Set(mesh.piezas.map(({ id }) => id)));
  });

  test('la copia de Leo está en su marco justo donde estaba en el otro', () => {
    const { solidos } = montajeDeMesh({ paso: 'copiadas' });
    const x = (id: string): number => solidos.find((solido) => solido.id === id)?.en[0] ?? NaN;
    expect(x('copia-de-leo') - x('marco-1')).toBeCloseTo(x('leo') - x('marco-2'));
    expect(x('copia-de-leo')).not.toBeCloseTo(x('ana'));
  });

  test('al final solo queda un marco con objetos, y los cuatro están encendidos', () => {
    const { solidos } = montajeDeMesh({ paso: 'devuelto' });
    const objetos = solidos.filter(({ material }) => material === 'dato');
    expect(objetos.map(({ pieza, luz }) => [pieza, luz])).toEqual([
      ['marco-1/ana', 1],
      ['marco-1/eva', 1],
      ['marco-1/copia-de-leo', 1],
      ['marco-1/copia-de-sol', 1],
    ]);
  });
});

describe('el umbral de Hoard', () => {
  test.each([
    [64, 32],
    [128, 96],
    [256, 192],
    [16, 0],
  ])('con %i KiB en el montón, hacen falta %i en uso', (a, minimo) => {
    expect(umbral.calcular({ a, k: 4, s: 8, f: 0.25 })).toBe(minimo);
  });

  test('el ejemplo resuelto sale', () => {
    expect(umbral.calcular(umbral.ejemplo.valores)).toBe(32);
  });
});
